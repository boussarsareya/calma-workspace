package calmaworkBE.service;

import calmaworkBE.dao.RegleReservationRepository;
import calmaworkBE.dto.ConformiteReservation;
import calmaworkBE.dto.RegleReservationRequest;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.entities.RegleReservation;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.service.impl.RegleReservationServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** US06 : règles de réservation par type de salle et helper de conformité réutilisé par US08 / US13. */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class RegleReservationServiceImplTest {

    @Mock
    private RegleReservationRepository repository;

    private RegleReservationServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new RegleReservationServiceImpl(repository);
        when(repository.saveAndFlush(any(RegleReservation.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    /** Réunion : 08:00-20:00, 4 h max, 15 min de battement. */
    private void stubRegleReunion() {
        when(repository.findByTypeSalle(TypeSalle.SALLE_REUNION)).thenReturn(Optional.of(RegleReservation.builder()
                .id(1L).typeSalle(TypeSalle.SALLE_REUNION)
                .heureOuverture(LocalTime.of(8, 0)).heureFermeture(LocalTime.of(20, 0))
                .dureeMaxMinutes(240).tempsBattementMinutes(15).build()));
    }

    // ------------------------------------------------------------------ Test 1 : enregistrement valide

    @Test
    @DisplayName("Test 1 - enregistrement valide pour un type non paramétré : création de la règle")
    void upsert_createsRule() {
        when(repository.findByTypeSalle(TypeSalle.SALLE_FORMATION_GROUPE)).thenReturn(Optional.empty());

        RegleReservationResponse response = service.upsertRegle(TypeSalle.SALLE_FORMATION_GROUPE,
                new RegleReservationRequest("09:00", "18:30", 480, 30));

        ArgumentCaptor<RegleReservation> saved = ArgumentCaptor.forClass(RegleReservation.class);
        verify(repository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getTypeSalle()).isEqualTo(TypeSalle.SALLE_FORMATION_GROUPE);
        assertThat(saved.getValue().getHeureOuverture()).isEqualTo(LocalTime.of(9, 0));
        assertThat(saved.getValue().getHeureFermeture()).isEqualTo(LocalTime.of(18, 30));
        assertThat(response.heureOuverture()).isEqualTo("09:00");
        assertThat(response.heureFermeture()).isEqualTo("18:30");
        assertThat(response.dureeMaxMinutes()).isEqualTo(480);
        assertThat(response.tempsBattementMinutes()).isEqualTo(30);
        assertThat(response.parDefaut()).isFalse();
    }

    @Test
    @DisplayName("Test 1 - enregistrement valide pour un type déjà paramétré : mise à jour (pas de doublon)")
    void upsert_updatesExistingRule() {
        stubRegleReunion();

        service.upsertRegle(TypeSalle.SALLE_REUNION, new RegleReservationRequest("07:30", "22:00", 120, 0));

        ArgumentCaptor<RegleReservation> saved = ArgumentCaptor.forClass(RegleReservation.class);
        verify(repository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getId()).isEqualTo(1L);
        assertThat(saved.getValue().getDureeMaxMinutes()).isEqualTo(120);
        assertThat(saved.getValue().getTempsBattementMinutes()).isZero();
    }

    // ------------------------------------------------------------------ Test 2 : rejets

    @ParameterizedTest(name = "ouverture {0} / fermeture {1} -> refus")
    @CsvSource({"20:00, 08:00", "10:00, 10:00"})
    @DisplayName("Test 2 - refus si heureOuverture >= heureFermeture")
    void upsert_rejectsOpeningNotBeforeClosing(String ouverture, String fermeture) {
        assertThatThrownBy(() -> service.upsertRegle(TypeSalle.SALLE_REUNION,
                new RegleReservationRequest(ouverture, fermeture, 60, 15)))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(ex -> assertThat(((BusinessValidationException) ex).getFieldErrors())
                        .extracting("field").containsExactly("heureFermeture"));
        verify(repository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Test 2 - refus si temps de battement négatif (garde-fou du service)")
    void upsert_rejectsNegativeBuffer() {
        assertThatThrownBy(() -> service.upsertRegle(TypeSalle.SALLE_REUNION,
                new RegleReservationRequest("08:00", "20:00", 60, -5)))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(ex -> assertThat(((BusinessValidationException) ex).getFieldErrors())
                        .extracting("field").containsExactly("tempsBattementMinutes"));
    }

    @Test
    @DisplayName("Refus si la durée maximale dépasse l'amplitude d'ouverture")
    void upsert_rejectsMaxDurationAboveOpeningSpan() {
        assertThatThrownBy(() -> service.upsertRegle(TypeSalle.SALLE_REUNION,
                new RegleReservationRequest("08:00", "12:00", 241, 15)))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(ex -> assertThat(((BusinessValidationException) ex).getFieldErrors())
                        .extracting("field").containsExactly("dureeMaxMinutes"));
    }

    // ------------------------------------------------------------------ lecture

    @Test
    @DisplayName("listRegles : un résultat par type, valeurs par défaut pour les types non paramétrés")
    void list_returnsAllTypesWithDefaults() {
        when(repository.findAll()).thenReturn(List.of(RegleReservation.builder().typeSalle(TypeSalle.SALLE_REUNION)
                .heureOuverture(LocalTime.of(9, 0)).heureFermeture(LocalTime.of(17, 0))
                .dureeMaxMinutes(120).tempsBattementMinutes(30).build()));

        List<RegleReservationResponse> regles = service.listRegles();

        assertThat(regles).extracting(RegleReservationResponse::typeSalle).containsExactly(TypeSalle.values());
        RegleReservationResponse reunion = regles.get(TypeSalle.SALLE_REUNION.ordinal());
        assertThat(reunion.parDefaut()).isFalse();
        assertThat(reunion.heureOuverture()).isEqualTo("09:00");
        RegleReservationResponse individuelle = regles.get(TypeSalle.SALLE_INDIVIDUELLE.ordinal());
        assertThat(individuelle.parDefaut()).isTrue();
        assertThat(individuelle.heureOuverture()).isEqualTo("08:00");
        assertThat(individuelle.heureFermeture()).isEqualTo("20:00");
    }

    // ------------------------------------------------------------------ Test 3 : verifierConformiteRegles

    @Nested
    @DisplayName("Test 3 - verifierConformiteRegles (réunion : 08:00-20:00, 4 h max)")
    class Conformite {

        @BeforeEach
        void stub() {
            stubRegleReunion();
        }

        @Test
        @DisplayName("créneau valide : 09:00-13:00 (exactement la durée max)")
        void validSlot() {
            ConformiteReservation result = service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(9, 0), LocalTime.of(13, 0));
            assertThat(result.conforme()).isTrue();
            assertThat(result.violations()).isEmpty();
        }

        @Test
        @DisplayName("créneau aux bornes exactes de l'ouverture : 08:00-12:00 et 16:00-20:00")
        void slotAtOpeningBounds() {
            assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(8, 0), LocalTime.of(12, 0)).conforme()).isTrue();
            assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(16, 0), LocalTime.of(20, 0)).conforme()).isTrue();
        }

        @Test
        @DisplayName("créneau dépassant la durée max : 09:00-13:30")
        void slotExceedingMaxDuration() {
            ConformiteReservation result = service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(9, 0), LocalTime.of(13, 30));
            assertThat(result.conforme()).isFalse();
            assertThat(result.violations()).singleElement().asString()
                    .contains("4 h 30").contains("durée maximale").contains("4 h)");
        }

        @Test
        @DisplayName("créneau avant l'ouverture (07:30) ou après la fermeture (20:30)")
        void slotOutsideOpeningHours() {
            ConformiteReservation tot = service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(7, 30), LocalTime.of(9, 0));
            assertThat(tot.conforme()).isFalse();
            assertThat(tot.violations()).singleElement().asString().contains("avant l'heure d'ouverture (08:00)");

            ConformiteReservation tard = service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(19, 0), LocalTime.of(20, 30));
            assertThat(tard.conforme()).isFalse();
            assertThat(tard.violations()).singleElement().asString().contains("après l'heure de fermeture (20:00)");
        }

        @Test
        @DisplayName("plusieurs violations cumulées : 06:00-21:00")
        void multipleViolations() {
            assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(6, 0), LocalTime.of(21, 0)).violations()).hasSize(3);
        }

        @Test
        @DisplayName("fin avant ou égale au début : non conforme")
        void endNotAfterStart() {
            assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REUNION,
                    LocalTime.of(10, 0), LocalTime.of(10, 0)).conforme()).isFalse();
        }

        @Test
        @DisplayName("variante datée : un créneau sur deux jours est refusé")
        void datedSlotOverTwoDays() {
            LocalDateTime debut = LocalDateTime.of(2026, 12, 1, 19, 0);
            assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REUNION, debut, debut.plusHours(6))
                    .violations()).singleElement().asString().contains("même jour");
            assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REUNION, debut.minusHours(8), debut.minusHours(5))
                    .conforme()).isTrue();
        }

        @Test
        @DisplayName("temps de battement : 15 min requises entre deux réservations")
        void tempsBattement() {
            LocalDateTime fin = LocalDateTime.of(2026, 12, 1, 10, 0);
            assertThat(service.respecteTempsBattement(TypeSalle.SALLE_REUNION, fin, fin.plusMinutes(15))).isTrue();
            assertThat(service.respecteTempsBattement(TypeSalle.SALLE_REUNION, fin, fin.plusMinutes(10))).isFalse();
        }
    }

    @Test
    @DisplayName("Type non paramétré : la vérification applique les valeurs par défaut (08:00-20:00, 4 h)")
    void conformiteUsesDefaultsWhenNotConfigured() {
        when(repository.findByTypeSalle(TypeSalle.SALLE_REVISION)).thenReturn(Optional.empty());

        assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REVISION,
                LocalTime.of(8, 0), LocalTime.of(12, 0)).conforme()).isTrue();
        assertThat(service.verifierConformiteRegles(TypeSalle.SALLE_REVISION,
                LocalTime.of(8, 0), LocalTime.of(12, 1)).conforme()).isFalse();
    }
}
