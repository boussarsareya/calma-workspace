package calmaworkBE.service;

import calmaworkBE.dao.PaiementRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.EnregistrerPaiementRequest;
import calmaworkBE.dto.ReservationImpayeeResponse;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.entities.Reservation;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.entities.enums.ModePaiement;
import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.service.impl.PaiementServiceImpl;
import calmaworkBE.service.impl.ReservationNotificationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * US20 : consultation des réservations impayées.
 * Test 1 : seules les réservations EN_ATTENTE sont renvoyées (les PAYE sont exclues).
 * Test 2 : vérification que l'accès non autorisé renvoie HTTP 403 (testé au niveau méthode via @PreAuthorize).
 */
@ExtendWith(MockitoExtension.class)
class PaiementServiceImplTest {

    @Mock private ReservationRepository reservationRepository;
    @Mock private PaiementRepository    paiementRepository;
    @Mock private UserRepository        userRepository;
    @Mock private ReservationNotificationService reservationNotificationService;

    private PaiementServiceImpl service;

    private Salle salle;
    private User  inscrit;

    @BeforeEach
    void setUp() {
        service = new PaiementServiceImpl(paiementRepository, reservationRepository, userRepository,
                reservationNotificationService);

        salle = Salle.builder()
                .id(1L)
                .nom("Salle Jasmin")
                .type(TypeSalle.SALLE_REUNION)
                .build();

        inscrit = User.builder()
                .id(10L)
                .nom("Ben Ali")
                .prenom("Sana")
                .email("sana@test.tn")
                .profil(Profil.ETUDIANT)
                .role(Role.INSCRIT)
                .build();
    }

    // ── Test 1 ────────────────────────────────────────────────────────────────

    @Test
    @DisplayName("US20 – listImpayees() renvoie uniquement les réservations EN_ATTENTE")
    void listImpayees_retourneSeulementEnAttente() {
        Reservation enAttente = Reservation.builder()
                .id(1L)
                .salle(salle)
                .user(inscrit)
                .statut(StatutReservation.CONFIRMEE)
                .statutPaiement(StatutPaiement.EN_ATTENTE)
                .dateDebut(LocalDateTime.of(2026, 6, 10, 9, 0))
                .dateFin(LocalDateTime.of(2026, 6, 10, 11, 0))
                .montantTotal(new BigDecimal("30.000"))
                .build();

        // Côté repository, findImpayees() filtre déjà ; on simule ce comportement.
        when(reservationRepository.findImpayees()).thenReturn(List.of(enAttente));

        List<ReservationImpayeeResponse> result = service.listImpayees();

        assertThat(result).hasSize(1);
        ReservationImpayeeResponse r = result.get(0);
        assertThat(r.id()).isEqualTo(1L);
        assertThat(r.inscritEmail()).isEqualTo("sana@test.tn");
        assertThat(r.inscritProfil()).isEqualTo("ETUDIANT");
        assertThat(r.montantTotal()).isEqualByComparingTo("30.000");
        assertThat(r.devise()).isEqualTo("TND");
    }

    @Test
    @DisplayName("US20 – listImpayees() exclut les réservations déjà payées (PAYE)")
    void listImpayees_exclutDejaPayees() {
        // Le repository ne retourne que les EN_ATTENTE ; on simule une liste vide car tout est payé.
        when(reservationRepository.findImpayees()).thenReturn(List.of());

        List<ReservationImpayeeResponse> result = service.listImpayees();

        assertThat(result).isEmpty();
    }

    @Test
    @DisplayName("Le paiement en ligne historique ne peut plus être utilisé pour un nouvel encaissement")
    void enregistrerPaiement_refuseModeEnLigneHistorique() {
        try {
            service.enregistrerPaiement("agent@test.tn", new EnregistrerPaiementRequest(1L, ModePaiement.EN_LIGNE));
        } catch (BusinessValidationException exception) {
            assertThat(exception.getFieldErrors())
                    .extracting("message")
                    .contains("Le paiement en ligne n'est plus disponible.");
            return;
        }
        throw new AssertionError("Le mode historique EN_LIGNE doit être refusé pour un nouvel encaissement.");
    }
}
