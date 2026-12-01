package calmaworkBE.service;

import calmaworkBE.dao.TarifRepository;
import calmaworkBE.dto.CalculTarif;
import calmaworkBE.dto.TarifRequest;
import calmaworkBE.entities.Tarif;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.service.impl.TarifServiceImpl;
import calmaworkBE.service.interfaces.TarifService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** US14 : tarifs et calcul du montant le plus avantageux. */
@ExtendWith(MockitoExtension.class)
class TarifServiceImplTest {

    @Mock
    private TarifRepository repository;

    private TarifServiceImpl service;
    /** 10 DT/h, 50 DT/jour : le journalier devient plus avantageux au-delà de 5 h. */
    private final Tarif reunion = Tarif.builder().id(1L).typeSalle(TypeSalle.SALLE_REUNION)
            .tarifHoraire(new BigDecimal("10.000")).tarifJournalier(new BigDecimal("50.000")).devise("TND").build();

    @BeforeEach
    void setUp() {
        service = new TarifServiceImpl(repository);
        lenient().when(repository.findByTypeSalle(TypeSalle.SALLE_REUNION)).thenReturn(Optional.of(reunion));
        lenient().when(repository.saveAndFlush(any(Tarif.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    private static BigDecimal dt(String value) {
        return new BigDecimal(value);
    }

    @Test
    @DisplayName("calculerMeilleurTarif : coût horaire proportionnel tant qu'il est inférieur au journalier")
    void tarifHoraire() {
        CalculTarif c = service.calculerMeilleurTarif(TypeSalle.SALLE_REUNION, 90);
        assertThat(c.montantHoraire()).isEqualByComparingTo("15");
        assertThat(c.montant()).isEqualByComparingTo("15");
        assertThat(c.mode()).isEqualTo(CalculTarif.Mode.HORAIRE);
        assertThat(c.devise()).isEqualTo("TND");
    }

    @Test
    @DisplayName("calculerMeilleurTarif : plafonné au tarif journalier au-delà ; égalité -> horaire")
    void tarifJournalierPlusAvantageux() {
        CalculTarif sixHeures = service.calculerMeilleurTarif(TypeSalle.SALLE_REUNION, 360);
        assertThat(sixHeures.montantHoraire()).isEqualByComparingTo("60");
        assertThat(sixHeures.montant()).isEqualByComparingTo("50");
        assertThat(sixHeures.mode()).isEqualTo(CalculTarif.Mode.JOURNALIER);

        CalculTarif cinqHeures = service.calculerMeilleurTarif(TypeSalle.SALLE_REUNION, 300);
        assertThat(cinqHeures.montant()).isEqualByComparingTo("50");
        assertThat(cinqHeures.mode()).isEqualTo(CalculTarif.Mode.HORAIRE);
    }

    @Test
    @DisplayName("calculerMeilleurTarif : arrondi au millime ; durée <= 0 ou type sans tarif -> erreur")
    void arrondiEtErreurs() {
        Tarif t = Tarif.builder().typeSalle(TypeSalle.SALLE_REVISION).tarifHoraire(dt("7.500"))
                .tarifJournalier(dt("40")).devise("TND").build();
        assertThat(TarifServiceImpl.calculer(t, 25).montant()).isEqualTo(dt("3.125"));
        assertThat(TarifServiceImpl.calculer(t, 7).montant()).isEqualTo(dt("0.875"));

        assertThatThrownBy(() -> service.calculerMeilleurTarif(TypeSalle.SALLE_REUNION, 0))
                .isInstanceOf(BusinessValidationException.class);
        when(repository.findByTypeSalle(TypeSalle.SALLE_FORMATION_GROUPE)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.calculerMeilleurTarif(TypeSalle.SALLE_FORMATION_GROUPE, 60))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(e -> assertThat(((BusinessValidationException) e).getFieldErrors().getFirst().message())
                        .contains("Aucun tarif"));
    }

    @Test
    @DisplayName("upsert : création (cree = true) puis mise à jour (cree = false), montants à 3 décimales")
    void upsert() {
        when(repository.findByTypeSalle(TypeSalle.SALLE_REVISION)).thenReturn(Optional.empty());
        TarifService.TarifEnregistre cree = service.upsertTarif(TypeSalle.SALLE_REVISION, new TarifRequest(dt("8"), dt("35.5")));
        assertThat(cree.cree()).isTrue();
        assertThat(cree.tarif().tarifHoraire()).isEqualTo(dt("8.000"));
        assertThat(cree.tarif().devise()).isEqualTo("TND");

        TarifService.TarifEnregistre maj = service.upsertTarif(TypeSalle.SALLE_REUNION, new TarifRequest(dt("12"), dt("60")));
        assertThat(maj.cree()).isFalse();
        assertThat(reunion.getTarifHoraire()).isEqualTo(dt("12.000"));
    }

    @Test
    @DisplayName("upsert : 400 si le tarif journalier est inférieur au tarif horaire")
    void journalierInferieur() {
        assertThatThrownBy(() -> service.upsertTarif(TypeSalle.SALLE_REUNION, new TarifRequest(dt("20"), dt("15"))))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(e -> assertThat(((BusinessValidationException) e).getFieldErrors().getFirst().field())
                        .isEqualTo("tarifJournalier"));
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("listTarifs : les 4 types, non configurés compris")
    void liste() {
        when(repository.findAll()).thenReturn(List.of(reunion));
        assertThat(service.listTarifs()).hasSize(TypeSalle.values().length)
                .filteredOn(t -> t.typeSalle() == TypeSalle.SALLE_REUNION)
                .singleElement().satisfies(t -> assertThat(t.configure()).isTrue());
        assertThat(service.listTarifs()).filteredOn(t -> !t.configure()).hasSize(TypeSalle.values().length - 1)
                .allSatisfy(t -> assertThat(t.tarifHoraire()).isNull());
    }
}
