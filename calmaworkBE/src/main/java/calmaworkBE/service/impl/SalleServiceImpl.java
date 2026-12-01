package calmaworkBE.service.impl;

import calmaworkBE.dao.EquipementRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.EquipementResponse;
import calmaworkBE.dto.SalleRequest;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.Salle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.exception.SalleHasReservationsException;
import calmaworkBE.exception.SalleNomAlreadyUsedException;
import calmaworkBE.mapper.SalleMapper;
import calmaworkBE.service.interfaces.SalleService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class SalleServiceImpl implements SalleService {

    private static final String SALLE_INTROUVABLE = "Salle introuvable";

    private final SalleRepository salleRepository;
    private final EquipementRepository equipementRepository;
    private final ReservationRepository reservationRepository;
    private final SalleMapper salleMapper;

    @Override
    @Transactional(readOnly = true)
    public List<SalleResponse> listSalles() {
        return salleRepository.findAllBy(Sort.by(Sort.Direction.DESC, "dateCreation", "id")).stream()
                .map(salleMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<SalleResponse> listSallesActives() {
        return salleRepository.findAllByActifTrue(Sort.by("nom", "id")).stream()
                .map(salleMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public SalleResponse createSalle(SalleRequest request) {
        String nom = SalleMapper.normalizeNom(request.nom());
        if (salleRepository.existsByNomIgnoreCase(nom)) {
            throw new SalleNomAlreadyUsedException(nom);
        }
        Salle salle = Salle.builder()
                .nom(nom)
                .capacite(request.capacite())
                .type(request.type())
                .equipements(resolveEquipements(request))
                .actif(true)
                .build();
        return save(salle, nom);
    }

    @Override
    @Transactional
    public SalleResponse updateSalle(Long id, SalleRequest request) {
        Salle salle = findSalle(id);
        String nom = SalleMapper.normalizeNom(request.nom());
        if (salleRepository.existsByNomIgnoreCaseAndIdNot(nom, id)) {
            throw new SalleNomAlreadyUsedException(nom);
        }
        salle.setNom(nom);
        salle.setCapacite(request.capacite());
        salle.setType(request.type());
        salle.getEquipements().clear();
        salle.getEquipements().addAll(resolveEquipements(request));
        return save(salle, nom);
    }

    @Override
    @Transactional
    public SalleResponse setActif(Long id, boolean actif) {
        Salle salle = findSalle(id);
        salle.setActif(actif);
        return salleMapper.toResponse(salleRepository.save(salle));
    }

    @Override
    @Transactional
    public void deleteSalle(Long id) {
        Salle salle = findSalle(id);
        long nbReservations = reservationRepository.countBySalleId(id);
        if (nbReservations > 0) {
            throw new SalleHasReservationsException(salle.getNom(), nbReservations);
        }
        try {
            salleRepository.delete(salle);
            salleRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            // Réservation créée entre la vérification et la suppression : la clé étrangère protège la salle
            throw new SalleHasReservationsException(salle.getNom(), 0);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<EquipementResponse> listEquipements() {
        return equipementRepository.findAll(Sort.by("nom")).stream()
                .map(salleMapper::toResponse)
                .toList();
    }

    private Salle findSalle(Long id) {
        return salleRepository.findWithEquipementsById(id)
                .orElseThrow(() -> new ResourceNotFoundException(SALLE_INTROUVABLE));
    }

    private SalleResponse save(Salle salle, String nom) {
        try {
            return salleMapper.toResponse(salleRepository.saveAndFlush(salle));
        } catch (DataIntegrityViolationException ex) {
            throw new SalleNomAlreadyUsedException(nom); // création / renommage concurrents
        }
    }

    /** Équipements cochés (doivent tous exister) + nouveaux noms, réutilisés s'ils existent déjà (casse ignorée). */
    private Set<Equipement> resolveEquipements(SalleRequest request) {
        Set<Equipement> result = new HashSet<>();

        List<Long> ids = request.equipementIds() == null ? List.of()
                : request.equipementIds().stream().filter(Objects::nonNull).distinct().toList();
        if (!ids.isEmpty()) {
            List<Equipement> found = equipementRepository.findAllById(ids);
            if (found.size() != ids.size()) {
                throw new BusinessValidationException("equipementIds", "Un équipement sélectionné n'existe pas");
            }
            result.addAll(found);
        }

        Map<String, String> nouveaux = new LinkedHashMap<>(); // clé en minuscules -> nom normalisé (dédoublonnage)
        if (request.nouveauxEquipements() != null) {
            for (String raw : request.nouveauxEquipements()) {
                String nom = SalleMapper.normalizeNom(raw);
                if (nom != null && !nom.isEmpty()) {
                    nouveaux.putIfAbsent(nom.toLowerCase(), nom);
                }
            }
        }
        for (String nom : nouveaux.values()) {
            result.add(equipementRepository.findByNomIgnoreCase(nom)
                    .orElseGet(() -> equipementRepository.save(Equipement.builder().nom(nom).build())));
        }
        return result;
    }
}
