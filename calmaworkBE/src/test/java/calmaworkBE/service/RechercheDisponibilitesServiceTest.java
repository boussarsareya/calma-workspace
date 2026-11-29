package calmaworkBE.service;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.ApiError.FieldError;
import calmaworkBE.dto.ConformiteReservation;
import calmaworkBE.dto.CreneauOccupe;
import calmaworkBE.dto.RechercheDisponibiliteRequest;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.mapper.SalleMapper;
import calmaworkBE.service.impl.SalleConsultationServiceImpl;
import calmaworkBE.service.interfaces.RegleReservationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * US08 (CW123-15) : logique de disponibilité (CW123-47, CW123-48), validation des critères et nombre de requêtes
 * (CW123-51). Horloge figée au 01/12/2026 à 10:00 (heure locale du serveur).
 */
@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class RechercheDisponibilitesServiceTest {

    private static final LocalDateTime MAINTENANT = LocalDateTime.of(2026, 12, 1, 10, 0);

    @Mock
    private SalleRepository salleRepository;
    @Mock
    private ReservationRepository reservationRepository;
    @Mock
    private RegleReservationService regleService;

    private SalleConsultationServiceImpl service;
    private final Salle atlas = salle(1L, "Salle Atlas", 12, TypeSalle.SALLE_REUNION);
    private final Salle boreal = salle(2L, "Salle Boréal", 6, TypeSalle.SALLE_REUNION);
    private final Salle orion = salle(3L, "Salle Orion", 20, TypeSalle.SALLE_FORMATION_GROUPE);

    @BeforeEach
    void setUp() {
        Clock clock = Clock.fixed(MAINTENANT.atZone(ZoneId.systemDefault()).toInstant(), ZoneOffset.UTC);
        service = new SalleConsultationServiceImpl(salleRepository, reservationRepository, regleService, new SalleMapper(), clock);
        when(salleRepository.findAllByActifTrue(any())).thenReturn(List.of(atlas, boreal, orion));
        when(regleService.verifierConformiteRegles(any(TypeSalle.class), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(new ConformiteReservation(List.of()));
        when(regleService.listRegles()).thenReturn(List.of(regle(TypeSalle.SALLE_REUNION, 15), regle(TypeSalle.SALLE_FORMATION_GROUPE, 30)));
        when(reservationRepository.findCreneauxOccupes(anyCollection(), any(), any())).thenReturn(List.of());
    }

    private static Salle salle(Long id, String nom, int capacite, TypeSalle type) {
        return Salle.builder().id(id).nom(nom).capacite(capacite).type(type).actif(true).dateCreation(MAINTENANT).build();
    }

    private static RegleReservationResponse regle(TypeSalle type, int battement) {
        return new RegleReservationResponse(type, type.getLibelle(), "08:00", "20:00", 240, battement, false, null);
    }

    private static RechercheDisponibiliteRequest criteres(String date, String debut, String fin, String nombre) {
        return new RechercheDisponibiliteRequest(date, debut, fin, nombre);
    }

    private List<String> noms(List<SalleResponse> salles) {
        return salles.stream().map(SalleResponse::nom).toList();
    }

    private static List<FieldError> erreurs(Runnable action) {
        try {
            action.run();
        } catch (BusinessValidationException ex) {
            return ex.getFieldErrors();
        }
        throw new AssertionError("BusinessValidationException attendue");
    }

    @Test
    @DisplayName("Test 1 - capacité : une salle trop petite est exclue, capacité égale acceptée")
    void capacite() {
        assertThat(noms(service.rechercherDisponibles(criteres("2026-12-02", "10:00", "12:00", "12"))))
                .containsExactly("Salle Atlas", "Salle Orion");
    }

    @Test
    @DisplayName("Test 2 - règles du type : vérifiées une fois par type, salle exclue si non conforme")
    void reglesParType() {
        when(regleService.verifierConformiteRegles(eq(TypeSalle.SALLE_FORMATION_GROUPE), any(LocalDateTime.class), any(LocalDateTime.class)))
                .thenReturn(new ConformiteReservation(List.of("Le créneau commence avant l'heure d'ouverture (09:00)")));

        List<SalleResponse> result = service.rechercherDisponibles(criteres("2026-12-02", "08:30", "10:00", "2"));

        assertThat(noms(result)).containsExactly("Salle Atlas", "Salle Boréal");
        LocalDateTime debut = LocalDateTime.of(2026, 12, 2, 8, 30);
        LocalDateTime fin = LocalDateTime.of(2026, 12, 2, 10, 0);
        verify(regleService, times(1)).verifierConformiteRegles(TypeSalle.SALLE_REUNION, debut, fin);
        verify(regleService, times(1)).verifierConformiteRegles(TypeSalle.SALLE_FORMATION_GROUPE, debut, fin);
    }

    @Test
    @DisplayName("Test 3 - une seule requête de réservations, plage élargie du battement maximal (30 min)")
    void uneSeuleRequete() {
        when(reservationRepository.findCreneauxOccupes(anyCollection(), any(), any())).thenReturn(List.of(
                new CreneauOccupe(1L, LocalDateTime.of(2026, 12, 2, 11, 0), LocalDateTime.of(2026, 12, 2, 13, 0))));

        List<SalleResponse> result = service.rechercherDisponibles(criteres("2026-12-02", "10:00", "12:00", "2"));

        assertThat(noms(result)).containsExactly("Salle Boréal", "Salle Orion");
        verify(reservationRepository, times(1)).findCreneauxOccupes(List.of(1L, 2L, 3L),
                LocalDateTime.of(2026, 12, 2, 9, 30), LocalDateTime.of(2026, 12, 2, 12, 30));
    }

    @Test
    @DisplayName("Test 4 - battement propre au type : même réservation voisine, réunion (15 min) libre, formation (30 min) bloquée")
    void battementParType() {
        LocalDateTime finVoisine = LocalDateTime.of(2026, 12, 2, 9, 40);
        when(reservationRepository.findCreneauxOccupes(anyCollection(), any(), any())).thenReturn(List.of(
                new CreneauOccupe(1L, finVoisine.minusHours(1), finVoisine),
                new CreneauOccupe(3L, finVoisine.minusHours(1), finVoisine)));

        assertThat(noms(service.rechercherDisponibles(criteres("2026-12-02", "10:00", "12:00", "2"))))
                .containsExactly("Salle Atlas", "Salle Boréal");
    }

    @Test
    @DisplayName("Test 5 - aucune salle candidate : liste vide, sans requête de réservations")
    void aucuneCandidate() {
        assertThat(service.rechercherDisponibles(criteres("2026-12-02", "10:00", "12:00", "50"))).isEmpty();
        verifyNoInteractions(reservationRepository);
    }

    @Test
    @DisplayName("Test 6 - date passée : 400 sur le champ date")
    void datePassee() {
        assertThat(erreurs(() -> service.rechercherDisponibles(criteres("2026-11-30", "10:00", "12:00", "2"))))
                .containsExactly(new FieldError("date", "La date ne peut pas être dans le passé"));
    }

    @Test
    @DisplayName("Test 7 - aujourd'hui : créneau déjà commencé refusé, créneau à venir accepté")
    void aujourdhui() {
        assertThat(erreurs(() -> service.rechercherDisponibles(criteres("2026-12-01", "10:00", "12:00", "2"))))
                .extracting(FieldError::field).containsExactly("heureDebut");
        assertThat(service.rechercherDisponibles(criteres("2026-12-01", "10:30", "12:00", "2"))).hasSize(3);
    }

    @Test
    @DisplayName("Test 8 - incohérences : date inexistante, fin avant ou égale au début (toutes les erreurs)")
    void incoherences() {
        assertThat(erreurs(() -> service.rechercherDisponibles(criteres("2026-02-30", "12:00", "12:00", "2"))))
                .extracting(FieldError::field).containsExactlyInAnyOrder("date", "heureFin");
        assertThat(erreurs(() -> service.rechercherDisponibles(criteres("2026-12-02", "12:00", "11:00", "2"))))
                .containsExactly(new FieldError("heureFin", "L'heure de fin doit être postérieure à l'heure de début"));
        verifyNoInteractions(salleRepository, reservationRepository);
    }

    @Test
    @DisplayName("Test 9 - formule de chevauchement : bornes strictes autour du battement")
    void formuleChevauchement() {
        // Demande 10:00-12:00, battement 15 min : bloque toute réservation entre 09:45 et 12:15 (bornes exclues)
        List<String> libres = Arrays.asList("08:00-09:45", "12:15-13:00");
        List<String> occupees = Arrays.asList("08:00-09:46", "12:14-13:00", "10:00-12:00", "11:00-13:00",
                "10:30-11:30", "09:00-13:00");
        for (String plage : libres) {
            assertThat(conflit(plage)).as(plage).isFalse();
        }
        for (String plage : occupees) {
            assertThat(conflit(plage)).as(plage).isTrue();
        }
    }

    private boolean conflit(String plage) {
        String[] bornes = plage.split("-");
        LocalDateTime jour = LocalDateTime.of(2026, 12, 2, 0, 0);
        CreneauOccupe occupe = new CreneauOccupe(1L,
                jour.with(java.time.LocalTime.parse(bornes[0])), jour.with(java.time.LocalTime.parse(bornes[1])));
        when(reservationRepository.findCreneauxOccupes(anyCollection(), any(), any())).thenReturn(List.of(occupe));
        return !noms(service.rechercherDisponibles(criteres("2026-12-02", "10:00", "12:00", "10"))).contains("Salle Atlas");
    }
}
