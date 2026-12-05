package calmaworkBE.service.impl;

import calmaworkBE.dao.EquipementRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.EquipementResponse;
import calmaworkBE.dto.SalleOccupationResponse;
import calmaworkBE.dto.SalleRequest;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.enums.OccupationStatut;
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

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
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
    private final RoomPhotoService roomPhotoService;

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
            roomPhotoService.scheduleSallePhotoCleanup(salle);
            salleRepository.delete(salle);
            salleRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            // Réservation créée entre la vérification et la suppression : la clé étrangère protège la salle
            throw new SalleHasReservationsException(salle.getNom(), 0);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<SalleOccupationResponse> occupationActuelle() {
        LocalDateTime maintenant = LocalDateTime.now();
        LocalDate today = maintenant.toLocalDate();
        LocalDateTime debutJour = today.atStartOfDay();
        LocalDateTime finJour = today.plusDays(1).atStartOfDay();

        List<Salle> salles = salleRepository.findAllByActifTrue(Sort.by("nom", "id"));
        List<Reservation> reservationsDuJour = reservationRepository.findConfirmeesDuJour(debutJour, finJour);

        Map<Long, List<Reservation>> parSalle = new LinkedHashMap<>();
        for (Salle s : salles) {
            parSalle.put(s.getId(), new ArrayList<>());
        }
        for (Reservation r : reservationsDuJour) {
            parSalle.computeIfPresent(r.getSalle().getId(), (k, list) -> { list.add(r); return list; });
        }

        DateTimeFormatter hf = DateTimeFormatter.ofPattern("HH:mm");
        List<SalleOccupationResponse> result = new ArrayList<>();
        for (Salle salle : salles) {
            List<Reservation> resa = parSalle.get(salle.getId());
            Reservation enCours = resa.stream()
                    .filter(r -> !r.getDateDebut().isAfter(maintenant) && r.getDateFin().isAfter(maintenant))
                    .findFirst().orElse(null);
            Reservation prochaine = resa.stream()
                    .filter(r -> r.getDateDebut().isAfter(maintenant))
                    .findFirst().orElse(null);

            OccupationStatut statut;
            if (enCours != null) statut = OccupationStatut.OCCUPEE;
            else if (prochaine != null) statut = OccupationStatut.RESERVATION_A_VENIR;
            else statut = OccupationStatut.LIBRE;

            String libelle = salle.getType().getLibelle();
            result.add(new SalleOccupationResponse(
                    salle.getId(), salle.getNom(), salle.getType(), libelle, salle.getCapacite(), statut,
                    enCours != null ? enCours.getId() : null,
                    enCours != null ? nomInscrit(enCours) : null,
                    enCours != null ? enCours.getDateDebut().format(hf) : null,
                    enCours != null ? enCours.getDateFin().format(hf) : null,
                    prochaine != null ? prochaine.getId() : null,
                    prochaine != null ? nomInscrit(prochaine) : null,
                    prochaine != null ? prochaine.getDateDebut().format(hf) : null,
                    prochaine != null ? prochaine.getDateFin().format(hf) : null
            ));
        }
        return result;
    }

    private static String nomInscrit(Reservation r) {
        if (r.getUser() == null) return "—";
        String prenom = r.getUser().getPrenom() != null ? r.getUser().getPrenom() : "";
        String nom = r.getUser().getNom() != null ? r.getUser().getNom() : "";
        return (prenom + " " + nom).trim();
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
