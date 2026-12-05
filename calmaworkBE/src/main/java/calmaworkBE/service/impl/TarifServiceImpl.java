package calmaworkBE.service.impl;

import calmaworkBE.dao.TarifRepository;
import calmaworkBE.dto.CalculTarif;
import calmaworkBE.dto.TarifRequest;
import calmaworkBE.dto.TarifResponse;
import calmaworkBE.entities.Tarif;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.service.interfaces.TarifService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class TarifServiceImpl implements TarifService {

    /** Millimes : 3 décimales. */
    static final int ECHELLE = 3;
    private static final BigDecimal SOIXANTE = BigDecimal.valueOf(60);

    private final TarifRepository repository;

    @Override
    @Transactional(readOnly = true)
    public List<TarifResponse> listTarifs() {
        Map<TypeSalle, Tarif> configures = new EnumMap<>(TypeSalle.class);
        repository.findAll().forEach(t -> configures.put(t.getTypeSalle(), t));
        return Arrays.stream(TypeSalle.values())
                .map(type -> configures.containsKey(type) ? toResponse(configures.get(type)) : nonConfigure(type))
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TarifResponse getTarif(TypeSalle typeSalle) {
        return repository.findByTypeSalle(typeSalle).map(TarifServiceImpl::toResponse).orElseGet(() -> nonConfigure(typeSalle));
    }

    @Override
    @Transactional
    public TarifEnregistre upsertTarif(TypeSalle typeSalle, TarifRequest request) {
        BigDecimal horaire = request.tarifHoraire().setScale(ECHELLE, RoundingMode.HALF_UP); // @Digits : 3 décimales max
        BigDecimal journalier = request.tarifJournalier().setScale(ECHELLE, RoundingMode.HALF_UP);
        if (journalier.compareTo(horaire) < 0) {
            throw new BusinessValidationException("tarifJournalier",
                    "Le tarif journalier doit être au moins égal au tarif horaire");
        }

        Tarif existant = repository.findByTypeSalle(typeSalle).orElse(null);
        Tarif tarif = existant != null ? existant : Tarif.builder().typeSalle(typeSalle).build();
        tarif.setTarifHoraire(horaire);
        tarif.setTarifJournalier(journalier);
        // Seule la table des tarifs change : les montants des réservations existantes restent tels quels.
        return new TarifEnregistre(toResponse(repository.saveAndFlush(tarif)), existant == null);
    }

    @Override
    @Transactional(readOnly = true, noRollbackFor = BusinessValidationException.class)
    public CalculTarif calculerMeilleurTarif(TypeSalle typeSalle, long dureeMinutes) {
        Objects.requireNonNull(typeSalle, "typeSalle");
        Tarif tarif = repository.findByTypeSalle(typeSalle)
                .orElseThrow(() -> new BusinessValidationException("typeSalle",
                        "Aucun tarif n'est défini pour « %s »".formatted(typeSalle.getLibelle())));
        return calculer(tarif, dureeMinutes);
    }

    /** Calcul pur, sans accès à la base. */
    public static CalculTarif calculer(Tarif tarif, long dureeMinutes) {
        if (dureeMinutes <= 0) {
            throw new BusinessValidationException("dureeMinutes", "La durée doit être strictement positive");
        }
        BigDecimal montantHoraire = tarif.getTarifHoraire()
                .multiply(BigDecimal.valueOf(dureeMinutes))
                .divide(SOIXANTE, ECHELLE, RoundingMode.HALF_UP);
        BigDecimal journalier = tarif.getTarifJournalier().setScale(ECHELLE, RoundingMode.HALF_UP);
        boolean journalierPlusAvantageux = journalier.compareTo(montantHoraire) < 0;
        return new CalculTarif(tarif.getTypeSalle(), dureeMinutes, tarif.getTarifHoraire(), journalier, montantHoraire,
                journalierPlusAvantageux ? journalier : montantHoraire,
                journalierPlusAvantageux ? CalculTarif.Mode.JOURNALIER : CalculTarif.Mode.HORAIRE,
                tarif.getDevise());
    }

    private static TarifResponse toResponse(Tarif t) {
        return new TarifResponse(t.getTypeSalle(), t.getTypeSalle().getLibelle(), t.getTarifHoraire(),
                t.getTarifJournalier(), t.getDevise(), true, t.getUpdatedAt());
    }

    private static TarifResponse nonConfigure(TypeSalle type) {
        return new TarifResponse(type, type.getLibelle(), null, null, Tarif.DEVISE_PAR_DEFAUT, false, null);
    }
}
