package calmaworkBE.service;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.ConformiteReservation;
import calmaworkBE.dto.CalculTarif;
import calmaworkBE.dto.CreateReservationRequest;
import calmaworkBE.dto.MesReservationsResponse;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.dto.ReservationCreatedResponse;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.User;
import calmaworkBE.entities.UserSubscription;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeReservation;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.ReservationConflictException;
import calmaworkBE.service.impl.ReservationServiceImpl;
import calmaworkBE.service.impl.ReservationNotificationService;
import calmaworkBE.service.impl.CheckInQrTokenService;
import calmaworkBE.service.impl.SubscriptionService;
import calmaworkBE.service.impl.SubscriptionService.ReservationAvantage;
import calmaworkBE.service.interfaces.AutorisationParentaleService;
import calmaworkBE.service.interfaces.RegleReservationService;
import calmaworkBE.service.interfaces.TarifService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** US09 : règles métier de la création d'une réservation (participants, capacité, chevauchement, battement). */
@ExtendWith(MockitoExtension.class)
class ReservationServiceImplTest {

    private static final LocalDate JOUR = LocalDate.of(2030, 3, 15);

    @Mock
    private ReservationRepository reservationRepository;
    @Mock
    private SalleRepository salleRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RegleReservationService regleService;
    @Mock
    private TarifService tarifService;
    @Mock
    private AutorisationParentaleService autorisationParentaleService;
    @Mock
    private CheckInQrTokenService qrTokenService;
    @Mock
    private SubscriptionService subscriptionService;
    @Mock
    private ReservationNotificationService reservationNotificationService;

    private ReservationServiceImpl service;
    private Salle salle;
    private User inscrit;

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(LocalDate.of(2030, 1, 1).atStartOfDay(ZoneId.systemDefault()).toInstant(),
                ZoneId.systemDefault());
        service = new ReservationServiceImpl(reservationRepository, salleRepository, userRepository, regleService,
                tarifService, autorisationParentaleService, clock, qrTokenService, subscriptionService,
                reservationNotificationService, org.mockito.Mockito.mock(calmaworkBE.service.impl.ParentLiaisonService.class));
        salle = Salle.builder().id(10L).nom("Salle Atlas").capacite(6).type(TypeSalle.SALLE_REUNION).actif(true).build();
        inscrit = User.builder().id(1L).email("inscrit@calma.tn").role(Role.INSCRIT).profil(Profil.DEVELOPPEUR)
                .actif(true).build();

        lenient().when(userRepository.findByEmail("inscrit@calma.tn")).thenReturn(Optional.of(inscrit));
        lenient().when(salleRepository.findByIdForUpdate(10L)).thenReturn(Optional.of(salle));
        lenient().when(salleRepository.findById(10L)).thenReturn(Optional.of(salle));
        lenient().when(regleService.verifierConformiteRegles(eq(TypeSalle.SALLE_REUNION), any(LocalTime.class), any(LocalTime.class)))
                .thenReturn(new ConformiteReservation(List.of()));
        lenient().when(regleService.getRegle(TypeSalle.SALLE_REUNION)).thenReturn(new RegleReservationResponse(
                TypeSalle.SALLE_REUNION, "Salle de réunion", "08:00", "20:00", 240, 15, false, null));
        lenient().when(reservationRepository.save(any(Reservation.class))).thenAnswer(inv -> {
            Reservation r = inv.getArgument(0);
            r.setId(100L);
            r.setDateCreation(LocalDateTime.now());
            return r;
        });
        // US15 : aucun tarif configuré dans ces tests unitaires → montantTotal reste null
        lenient().when(tarifService.calculerMeilleurTarif(any(), anyLong()))
                .thenThrow(new BusinessValidationException("typeSalle", "Aucun tarif"));
        lenient().when(subscriptionService.calculerAvantage(anyLong(), any(), any(), any(), nullable(Long.class)))
                .thenReturn(new ReservationAvantage(null, BigDecimal.ZERO, BigDecimal.ZERO, false));
        lenient().when(subscriptionService.calculerAvantagePourReservation(
                anyLong(), any(), any(), any(), nullable(Long.class)))
                .thenReturn(new ReservationAvantage(null, BigDecimal.ZERO, BigDecimal.ZERO, false));
    }

    private static CreateReservationRequest requete(String debut, String fin, TypeReservation type, Integer participants) {
        return new CreateReservationRequest(10L, JOUR.toString(), debut, fin, type, participants, null);
    }

    @Test
    @DisplayName("Individuelle : nombreParticipants forcé à 1 même si une autre valeur est envoyée")
    void individuelleForceUn() {
        ReservationCreatedResponse res = service.creerReservation("inscrit@calma.tn",
                requete("10:00", "12:00", TypeReservation.INDIVIDUELLE, 5));

        assertThat(res.reservation().nombreParticipants()).isEqualTo(1);
        assertThat(res.reservation().userId()).isEqualTo(1L);
        assertThat(res.reservation().statut()).isEqualTo(StatutReservation.CONFIRMEE);
        assertThat(res.message()).contains("Salle Atlas", "15/03/2030", "10:00", "12:00", "individuelle");
    }

    @Test
    @DisplayName("Groupe : participants manquants, < 2 ou > capacité -> 400, rien n'est enregistré")
    void groupeInvalide() {
        for (Integer n : new Integer[]{null, 1, 0, 7}) {
            assertThatThrownBy(() -> service.creerReservation("inscrit@calma.tn",
                    requete("10:00", "12:00", TypeReservation.GROUPE, n)))
                    .isInstanceOf(BusinessValidationException.class)
                    .satisfies(e -> assertThat(((BusinessValidationException) e).getFieldErrors().getFirst().field())
                            .isEqualTo("nombreParticipants"));
        }
        verify(reservationRepository, never()).save(any());
    }

    @Test
    @DisplayName("Anti-chevauchement : la recherche couvre [début - battement, fin + battement] et exclut les annulées")
    void rechercheElargieDuBattement() {
        service.creerReservation("inscrit@calma.tn", requete("10:00", "12:00", TypeReservation.GROUPE, 6));

        verify(reservationRepository).findChevauchements(10L, JOUR.atTime(9, 45), JOUR.atTime(12, 15),
                StatutReservation.ANNULEE);
    }

    @Test
    @DisplayName("Le preview applique les heures incluses puis la réduction de l'abonnement")
    void previewAppliqueAvantagesAbonnement() {
        doReturn(new CalculTarif(TypeSalle.SALLE_REUNION, 120, new BigDecimal("10.000"),
                        new BigDecimal("50.000"), new BigDecimal("20.000"), new BigDecimal("20.000"),
                        CalculTarif.Mode.HORAIRE, "TND"))
                .when(tarifService).calculerMeilleurTarif(eq(TypeSalle.SALLE_REUNION), anyLong());
        when(subscriptionService.calculerAvantage(eq(1L), eq(TypeSalle.SALLE_REUNION), any(), any(), eq(null)))
                .thenReturn(new ReservationAvantage(55L, new BigDecimal("1.00"), new BigDecimal("30.00"), true));

        var preview = service.previewReservation("inscrit@calma.tn",
                requete("10:00", "12:00", TypeReservation.INDIVIDUELLE, null));

        assertThat(preview.abonnementId()).isEqualTo(55L);
        assertThat(preview.heuresInclusesAppliquees()).isEqualByComparingTo("1.00");
        assertThat(preview.montantAvantReduction()).isEqualByComparingTo("20.000");
        assertThat(preview.montantReduction()).isEqualByComparingTo("13.000");
        assertThat(preview.montantTotal()).isEqualByComparingTo("7.000");
    }

    @Test
    @DisplayName("La création persiste l'avantage appliqué et rattache la réservation à l'abonnement")
    void creationRattacheAbonnementEtPersisteMontantNet() {
        doReturn(new CalculTarif(TypeSalle.SALLE_REUNION, 120, new BigDecimal("10.000"),
                        new BigDecimal("50.000"), new BigDecimal("20.000"), new BigDecimal("20.000"),
                        CalculTarif.Mode.HORAIRE, "TND"))
                .when(tarifService).calculerMeilleurTarif(eq(TypeSalle.SALLE_REUNION), anyLong());
        when(subscriptionService.calculerAvantagePourReservation(eq(1L), eq(TypeSalle.SALLE_REUNION), any(), any(), eq(null)))
                .thenReturn(new ReservationAvantage(55L, new BigDecimal("1.00"), new BigDecimal("30.00"), true));
        UserSubscription abonnement = new UserSubscription();
        abonnement.setId(55L);
        when(subscriptionService.reference(55L)).thenReturn(abonnement);

        ReservationCreatedResponse response = service.creerReservation("inscrit@calma.tn",
                requete("10:00", "12:00", TypeReservation.INDIVIDUELLE, null));

        assertThat(response.reservation().montantTotal()).isEqualByComparingTo("7.000");
        verify(reservationRepository).save(org.mockito.ArgumentMatchers.argThat(reservation ->
                reservation.getSubscription() == abonnement
                        && reservation.getMontantReduction().compareTo(new BigDecimal("13.000")) == 0
                        && reservation.getHeuresInclusesAppliquees().compareTo(new BigDecimal("1.00")) == 0));
    }

    @Test
    @DisplayName("Conflit -> 409 avec un message distinguant chevauchement direct et temps de battement")
    void conflit() {
        Reservation existante = Reservation.builder().salle(salle)
                .dateDebut(JOUR.atTime(10, 0)).dateFin(JOUR.atTime(12, 0)).build();
        when(reservationRepository.findChevauchements(anyLong(), any(), any(), any())).thenReturn(List.of(existante));

        assertThatThrownBy(() -> service.creerReservation("inscrit@calma.tn",
                requete("11:00", "13:00", TypeReservation.INDIVIDUELLE, null)))
                .isInstanceOf(ReservationConflictException.class)
                .hasMessageContaining("n'est pas disponible");
        assertThatThrownBy(() -> service.creerReservation("inscrit@calma.tn",
                requete("12:05", "13:00", TypeReservation.INDIVIDUELLE, null)))
                .isInstanceOf(ReservationConflictException.class)
                .hasMessageContaining("temps de battement de 15 min")
                .hasMessageContaining("12:15 au plus tôt")
                .hasMessageContaining("09:45 au plus tard");
        verify(reservationRepository, never()).save(any());
    }

    @Test
    @DisplayName("Salle désactivée ou inexistante -> 400 sur salleId")
    void salleIndisponible() {
        salle.setActif(false);
        assertThatThrownBy(() -> service.creerReservation("inscrit@calma.tn",
                requete("10:00", "12:00", TypeReservation.INDIVIDUELLE, null)))
                .isInstanceOf(BusinessValidationException.class);

        when(salleRepository.findByIdForUpdate(10L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.creerReservation("inscrit@calma.tn",
                requete("10:00", "12:00", TypeReservation.INDIVIDUELLE, null)))
                .isInstanceOf(BusinessValidationException.class);
    }

    @Test
    @DisplayName("Date invalide (30 février) -> 400 sur date")
    void dateInvalide() {
        assertThatThrownBy(() -> service.creerReservation("inscrit@calma.tn", new CreateReservationRequest(
                10L, "2030-02-30", "10:00", "12:00", TypeReservation.INDIVIDUELLE, null, null)))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(e -> assertThat(((BusinessValidationException) e).getFieldErrors().getFirst().field())
                        .isEqualTo("date"));
    }

    @Test
    @DisplayName("US12 : répartition à venir / passées selon l'heure de fin, tri et statut TERMINEE calculé")
    void mesReservations() {
        // Horloge fixée au 01/01/2030 00:00
        LocalDate demain = LocalDate.of(2030, 1, 2);
        LocalDate hier = LocalDate.of(2029, 12, 31);
        Reservation futureLoin = Reservation.builder().id(1L).user(inscrit).salle(salle)
                .dateDebut(demain.plusDays(5).atTime(10, 0)).dateFin(demain.plusDays(5).atTime(11, 0)).build();
        Reservation futureProche = Reservation.builder().id(2L).user(inscrit).salle(salle)
                .dateDebut(demain.atTime(10, 0)).dateFin(demain.atTime(11, 0)).build();
        Reservation finieHier = Reservation.builder().id(3L).user(inscrit).salle(salle)
                .dateDebut(hier.atTime(10, 0)).dateFin(hier.atTime(11, 0)).build();
        Reservation annuleeFuture = Reservation.builder().id(4L).user(inscrit).salle(salle).statut(StatutReservation.ANNULEE)
                .dateDebut(demain.atTime(15, 0)).dateFin(demain.atTime(16, 0)).build();
        when(reservationRepository.findByUserIdWithSalle(1L))
                .thenReturn(List.of(finieHier, futureProche, annuleeFuture, futureLoin)); // triées par début

        MesReservationsResponse res = service.mesReservations("inscrit@calma.tn");

        assertThat(res.aVenir()).extracting(r -> r.id()).containsExactly(2L, 1L);
        assertThat(res.passees()).extracting(r -> r.id()).containsExactly(4L, 3L);
        assertThat(res.passees()).extracting(r -> r.statut())
                .containsExactly(StatutReservation.ANNULEE, StatutReservation.TERMINEE);
        // Le statut calculé n'est pas écrit en base
        assertThat(finieHier.getStatut()).isEqualTo(StatutReservation.CONFIRMEE);
    }

    private User eleveSecondaire() {
        User eleve = User.builder().id(2L).email("eleve@calma.tn").prenom("Ahmed").nom("Ben Ali")
                .role(Role.INSCRIT).profil(Profil.ELEVE_SECONDAIRE).actif(true).build();
        when(userRepository.findByEmail("eleve@calma.tn")).thenReturn(Optional.of(eleve));
        return eleve;
    }

    private static CreateReservationRequest requeteMineur(String emailParent) {
        return new CreateReservationRequest(10L, JOUR.toString(), "10:00", "12:00",
                TypeReservation.INDIVIDUELLE, null, emailParent);
    }

    @Test
    @DisplayName("US2 : élève du secondaire sans e-mail parent, e-mail invalide ou identique au sien -> 400, rien n'est enregistré")
    void mineurSansEmailParentValide() {
        eleveSecondaire();
        for (String email : new String[]{null, "  ", "pas-un-email", "ELEVE@calma.tn"}) {
            assertThatThrownBy(() -> service.creerReservation("eleve@calma.tn", requeteMineur(email)))
                    .isInstanceOf(BusinessValidationException.class)
                    .satisfies(e -> assertThat(((BusinessValidationException) e).getFieldErrors().getFirst().field())
                            .isEqualTo("emailParent"));
        }
        verify(reservationRepository, never()).save(any());
        verify(autorisationParentaleService, never()).creerAutorisation(any(), any());
    }

    @Test
    @DisplayName("US2 : réservation d'un mineur créée EN_ATTENTE_AUTORISATION et demande envoyée au parent, jamais confirmée")
    void mineurEnAttenteAutorisation() {
        eleveSecondaire();
        ReservationCreatedResponse res = service.creerReservation("eleve@calma.tn", requeteMineur(" parent@exemple.tn "));

        assertThat(res.reservation().statut()).isEqualTo(StatutReservation.EN_ATTENTE_AUTORISATION);
        assertThat(res.message()).contains("en attente d'autorisation parentale", "Salle Atlas", "10:00", "12:00")
                .doesNotContain("%s");
        verify(autorisationParentaleService).creerAutorisation(any(Reservation.class), eq(" parent@exemple.tn "));
    }

    @Test
    @DisplayName("US2 : un majeur réserve sans autorisation, l'e-mail parent éventuel est ignoré")
    void majeurInchange() {
        ReservationCreatedResponse res = service.creerReservation("inscrit@calma.tn", new CreateReservationRequest(
                10L, JOUR.toString(), "10:00", "12:00", TypeReservation.INDIVIDUELLE, null, "parent@exemple.tn"));

        assertThat(res.reservation().statut()).isEqualTo(StatutReservation.CONFIRMEE);
        verify(autorisationParentaleService, never()).creerAutorisation(any(), any());
    }

    @Test
    @DisplayName("US2 : un élève du secondaire ne peut pas modifier une réservation autorisée -> 400")
    void mineurNePeutPasModifier() {
        User eleve = eleveSecondaire();
        Reservation r = Reservation.builder().id(5L).user(eleve).salle(salle).statut(StatutReservation.CONFIRMEE)
                .dateDebut(JOUR.atTime(10, 0)).dateFin(JOUR.atTime(12, 0)).build();
        when(reservationRepository.findById(5L)).thenReturn(Optional.of(r));

        assertThatThrownBy(() -> service.modifier("eleve@calma.tn", 5L, requeteMineur(null)))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(e -> assertThat(((BusinessValidationException) e).getFieldErrors().getFirst().message())
                        .contains("autorisation parentale"));
        assertThat(r.getDateDebut()).isEqualTo(JOUR.atTime(10, 0));
    }

    @Test
    @DisplayName("US2 : annuler une demande en attente clôt aussi la demande d'autorisation (lien parent désactivé)")
    void annulationClotLaDemande() {
        User eleve = eleveSecondaire();
        Reservation r = Reservation.builder().id(6L).user(eleve).salle(salle)
                .statut(StatutReservation.EN_ATTENTE_AUTORISATION)
                .dateDebut(JOUR.atTime(10, 0)).dateFin(JOUR.atTime(12, 0)).build();
        when(reservationRepository.findById(6L)).thenReturn(Optional.of(r));

        service.annuler("eleve@calma.tn", 6L);

        assertThat(r.getStatut()).isEqualTo(StatutReservation.ANNULEE);
        verify(autorisationParentaleService).cloreSiEnAttente(r);
    }
}
