package calmaworkBE.service.impl;

import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.SalleDetailResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Salle;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.mapper.SalleMapper;
import calmaworkBE.service.interfaces.RegleReservationService;
import calmaworkBE.service.interfaces.SalleConsultationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class SalleConsultationServiceImpl implements SalleConsultationService {

    private static final Sort PAR_NOM = Sort.by("nom", "id");

    private final SalleRepository salleRepository;
    private final RegleReservationService regleReservationService;
    private final SalleMapper salleMapper;

    @Override
    @Transactional(readOnly = true)
    public List<SalleResponse> listSallesActives() {
        return salleRepository.findAllByActifTrue(PAR_NOM).stream()
                .map(salleMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public SalleDetailResponse getSalleActive(Long id) {
        // Même message qu'une salle inexistante : on ne révèle pas l'existence d'une salle désactivée
        Salle salle = salleRepository.findWithEquipementsByIdAndActifTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Salle introuvable"));
        SalleResponse s = salleMapper.toResponse(salle);
        return new SalleDetailResponse(s.id(), s.nom(), s.capacite(), s.type(), s.typeLibelle(), s.equipements(),
                regleReservationService.getRegle(salle.getType()));
    }
}
