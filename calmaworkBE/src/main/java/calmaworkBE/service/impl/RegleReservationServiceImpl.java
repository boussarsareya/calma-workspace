package calmaworkBE.service.impl;

import calmaworkBE.dao.RegleReservationRepository;
import calmaworkBE.dto.ApiError.FieldError;
import calmaworkBE.dto.ConformiteReservation;
import calmaworkBE.dto.RegleReservationRequest;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.entities.RegleReservation;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.service.interfaces.RegleReservationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class RegleReservationServiceImpl implements RegleReservationService {

    /** Valeurs appliquées tant que le gérant n'a pas paramétré un type de salle. */
    public static final LocalTime DEFAUT_OUVERTURE = LocalTime.of(8, 0);
    public static final LocalTime DEFAUT_FERMETURE = LocalTime.of(20, 0);
    public static final int DEFAUT_DUREE_MAX_MINUTES = 240;
    public static final int DEFAUT_BATTEMENT_MINUTES = 15;

    private static final DateTimeFormatter HH_MM = DateTimeFormatter.ofPattern("HH:mm");

    private final RegleReservationRepository repository;

    @Override
    @Transactional(readOnly = true)
    public List<RegleReservationResponse> listRegles() {
        Map<TypeSalle, RegleReservation> configured = new EnumMap<>(TypeSalle.class);
        repository.findAll().forEach(r -> configured.put(r.getTypeSalle(), r));
        return Arrays.stream(TypeSalle.values())
                .map(type -> configured.containsKey(type) ? toResponse(configured.get(type)) : defaultResponse(type))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RegleReservationResponse getRegle(TypeSalle typeSalle) {
        return repository.findByTypeSalle(typeSalle).map(this::toResponse).orElseGet(() -> defaultResponse(typeSalle));
    }

    @Override
    @Transactional
    public RegleReservationResponse upsertRegle(TypeSalle typeSalle, RegleReservationRequest request) {
        LocalTime ouverture = LocalTime.parse(request.heureOuverture(), HH_MM);
        LocalTime fermeture = LocalTime.parse(request.heureFermeture(), HH_MM);
        valider(ouverture, fermeture, request.dureeMaxMinutes(), request.tempsBattementMinutes());

        RegleReservation regle = repository.findByTypeSalle(typeSalle)
                .orElseGet(() -> RegleReservation.builder().typeSalle(typeSalle).build());
        regle.setHeureOuverture(ouverture);
        regle.setHeureFermeture(fermeture);
        regle.setDureeMaxMinutes(request.dureeMaxMinutes());
        regle.setTempsBattementMinutes(request.tempsBattementMinutes());
        return toResponse(repository.saveAndFlush(regle));
    }

    @Override
    @Transactional(readOnly = true)
    public ConformiteReservation verifierConformiteRegles(TypeSalle typeSalle, LocalTime heureDebut, LocalTime heureFin) {
        Objects.requireNonNull(typeSalle, "typeSalle");
        if (heureDebut == null || heureFin == null) {
            return new ConformiteReservation(List.of("Le créneau doit avoir une heure de début et une heure de fin"));
        }
        if (!heureFin.isAfter(heureDebut)) {
            return new ConformiteReservation(List.of("L'heure de fin doit être postérieure à l'heure de début"));
        }

        Regle regle = regleEffective(typeSalle);
        List<String> violations = new ArrayList<>();
        if (heureDebut.isBefore(regle.ouverture())) {
            violations.add("Le créneau commence avant l'heure d'ouverture (%s)".formatted(regle.ouverture().format(HH_MM)));
        }
        if (heureFin.isAfter(regle.fermeture())) {
            violations.add("Le créneau se termine après l'heure de fermeture (%s)".formatted(regle.fermeture().format(HH_MM)));
        }
        long duree = Duration.between(heureDebut, heureFin).toMinutes();
        if (duree > regle.dureeMaxMinutes()) {
            violations.add("La durée du créneau (%s) dépasse la durée maximale autorisée (%s)"
                    .formatted(formatDuree(duree), formatDuree(regle.dureeMaxMinutes())));
        }
        return new ConformiteReservation(violations);
    }

    @Override
    @Transactional(readOnly = true)
    public ConformiteReservation verifierConformiteRegles(TypeSalle typeSalle, LocalDateTime debut, LocalDateTime fin) {
        if (debut != null && fin != null && fin.isAfter(debut) && !debut.toLocalDate().equals(fin.toLocalDate())) {
            return new ConformiteReservation(List.of("Une réservation doit commencer et se terminer le même jour"));
        }
        return verifierConformiteRegles(typeSalle,
                debut == null ? null : debut.toLocalTime(),
                fin == null ? null : fin.toLocalTime());
    }

    @Override
    @Transactional(readOnly = true)
    public boolean respecteTempsBattement(TypeSalle typeSalle, LocalDateTime finPrecedente, LocalDateTime debutSuivante) {
        long ecart = Math.abs(Duration.between(finPrecedente, debutSuivante).toMinutes());
        return ecart >= regleEffective(typeSalle).tempsBattementMinutes();
    }

    /** Règles croisées, signalées sur le champ à corriger. */
    private static void valider(LocalTime ouverture, LocalTime fermeture, int dureeMax, int battement) {
        List<FieldError> errors = new ArrayList<>();
        if (!ouverture.isBefore(fermeture)) {
            errors.add(new FieldError("heureFermeture", "L'heure de fermeture doit être postérieure à l'heure d'ouverture"));
        } else {
            long amplitude = Duration.between(ouverture, fermeture).toMinutes();
            if (dureeMax > amplitude) {
                errors.add(new FieldError("dureeMaxMinutes",
                        "La durée maximale (%s) ne peut pas dépasser l'amplitude d'ouverture (%s)"
                                .formatted(formatDuree(dureeMax), formatDuree(amplitude))));
            }
        }
        if (battement < 0) { // déjà couvert par @Min, garde-fou pour les appels internes
            errors.add(new FieldError("tempsBattementMinutes", "Le temps de battement ne peut pas être négatif"));
        }
        if (!errors.isEmpty()) {
            throw new BusinessValidationException(errors);
        }
    }

    private Regle regleEffective(TypeSalle typeSalle) {
        return repository.findByTypeSalle(typeSalle)
                .map(r -> new Regle(r.getHeureOuverture(), r.getHeureFermeture(), r.getDureeMaxMinutes(), r.getTempsBattementMinutes()))
                .orElse(new Regle(DEFAUT_OUVERTURE, DEFAUT_FERMETURE, DEFAUT_DUREE_MAX_MINUTES, DEFAUT_BATTEMENT_MINUTES));
    }

    private RegleReservationResponse toResponse(RegleReservation r) {
        return new RegleReservationResponse(r.getTypeSalle(), r.getTypeSalle().getLibelle(),
                r.getHeureOuverture().format(HH_MM), r.getHeureFermeture().format(HH_MM),
                r.getDureeMaxMinutes(), r.getTempsBattementMinutes(), false, r.getUpdatedAt());
    }

    private static RegleReservationResponse defaultResponse(TypeSalle type) {
        return new RegleReservationResponse(type, type.getLibelle(),
                DEFAUT_OUVERTURE.format(HH_MM), DEFAUT_FERMETURE.format(HH_MM),
                DEFAUT_DUREE_MAX_MINUTES, DEFAUT_BATTEMENT_MINUTES, true, null);
    }

    /** 90 -> « 1 h 30 », 240 -> « 4 h », 45 -> « 45 min ». */
    static String formatDuree(long minutes) {
        long h = minutes / 60;
        long m = minutes % 60;
        if (h == 0) {
            return m + " min";
        }
        return m == 0 ? h + " h" : "%d h %02d".formatted(h, m);
    }

    private record Regle(LocalTime ouverture, LocalTime fermeture, int dureeMaxMinutes, int tempsBattementMinutes) {
    }
}
