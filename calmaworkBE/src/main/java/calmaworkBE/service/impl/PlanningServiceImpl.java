package calmaworkBE.service.impl;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.PlanningCreneauResponse;
import calmaworkBE.dto.SallePlanningResponse;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.User;
import calmaworkBE.service.interfaces.PlanningService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** US18 : planning du jour par salle. */
@Service
@RequiredArgsConstructor
public class PlanningServiceImpl implements PlanningService {

    private final ReservationRepository reservationRepository;
    private final SalleRepository salleRepository;

    @Override
    @Transactional(readOnly = true)
    public List<SallePlanningResponse> planningDuJour(LocalDate date) {
        LocalDateTime debut = date.atStartOfDay();
        LocalDateTime fin   = debut.plusDays(1);

        // Toutes les salles actives, ordre alphabétique
        List<Salle> salles = salleRepository.findAllByActifTrue(Sort.by("nom"));

        // Réservations CONFIRMEE du jour avec salle + user (une seule requête)
        List<Reservation> reservations = reservationRepository.findConfirmeesDuJour(debut, fin);

        // Groupement par salleId (en conservant l'ordre de la liste des salles)
        Map<Long, List<Reservation>> parSalle = new LinkedHashMap<>();
        salles.forEach(s -> parSalle.put(s.getId(), new ArrayList<>()));
        reservations.forEach(r -> {
            List<Reservation> bucket = parSalle.get(r.getSalle().getId());
            if (bucket != null) bucket.add(r);
        });

        return salles.stream()
                .map(s -> new SallePlanningResponse(
                        s.getId(),
                        s.getNom(),
                        s.getType(),
                        s.getType().getLibelle(),
                        s.getCapacite(),
                        parSalle.getOrDefault(s.getId(), List.of()).stream()
                                .map(PlanningServiceImpl::toCreneau)
                                .toList()
                ))
                .toList();
    }

    private static PlanningCreneauResponse toCreneau(Reservation r) {
        User u = r.getUser();
        String nom    = u != null ? u.getPrenom() + " " + u.getNom() : "—";
        String email  = u != null ? u.getEmail()   : "—";
        String profil = u != null && u.getProfil() != null ? u.getProfil().name() : null;
        return new PlanningCreneauResponse(
                r.getId(),
                r.getDateDebut().toLocalTime().toString(),
                r.getDateFin().toLocalTime().toString(),
                r.getTypeReservation(),
                r.getNombreParticipants(),
                nom,
                email,
                profil,
                r.getStatutPaiement()
        );
    }
}
