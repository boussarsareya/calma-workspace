package calmaworkBE.service;

import calmaworkBE.dao.EquipementRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.SalleRequest;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.exception.SalleHasReservationsException;
import calmaworkBE.exception.SalleNomAlreadyUsedException;
import calmaworkBE.mapper.SalleMapper;
import calmaworkBE.service.impl.SalleServiceImpl;
import calmaworkBE.service.impl.RoomPhotoService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** US05 : logique métier de modification, d'activation et de suppression d'une salle. */
@ExtendWith(MockitoExtension.class)
class SalleServiceImplTest {

    @Mock
    private SalleRepository salleRepository;
    @Mock
    private EquipementRepository equipementRepository;
    @Mock
    private ReservationRepository reservationRepository;
    @Mock
    private RoomPhotoService roomPhotoService;

    private SalleServiceImpl service;
    private Salle salle;
    private final Equipement projecteur = Equipement.builder().id(1L).nom("Projecteur").build();
    private final Equipement wifi = Equipement.builder().id(2L).nom("Wi-Fi").build();

    @BeforeEach
    void setUp() {
        service = new SalleServiceImpl(salleRepository, equipementRepository, reservationRepository, new SalleMapper(),
                roomPhotoService);
        salle = Salle.builder().id(10L).nom("Salle Atlas").capacite(12).type(TypeSalle.SALLE_REUNION)
                .equipements(new HashSet<>(Set.of(projecteur))).actif(true).dateCreation(LocalDateTime.now()).build();
    }

    private void stubFound() {
        when(salleRepository.findWithEquipementsById(10L)).thenReturn(Optional.of(salle));
    }

    private void stubSaveAndFlush() {
        when(salleRepository.saveAndFlush(any(Salle.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    // ------------------------------------------------------------------ Test 1 : modification

    @Test
    @DisplayName("Test 1 - modification réussie : nom normalisé, capacité, type et équipements remplacés")
    void updateSalle_success() {
        stubFound();
        stubSaveAndFlush();
        when(salleRepository.existsByNomIgnoreCaseAndIdNot("Salle Orion", 10L)).thenReturn(false);
        when(equipementRepository.findAllById(List.of(2L))).thenReturn(List.of(wifi));
        when(equipementRepository.findByNomIgnoreCase("Visioconférence")).thenReturn(Optional.empty());
        when(equipementRepository.save(any(Equipement.class))).thenAnswer(inv -> {
            Equipement e = inv.getArgument(0);
            e.setId(7L);
            return e;
        });

        SalleResponse response = service.updateSalle(10L, new SalleRequest("  Salle   Orion ", 20,
                TypeSalle.SALLE_FORMATION_GROUPE, List.of(2L), List.of(" Visioconférence ", "visioconférence")));

        assertThat(response.nom()).isEqualTo("Salle Orion");
        assertThat(response.capacite()).isEqualTo(20);
        assertThat(response.type()).isEqualTo(TypeSalle.SALLE_FORMATION_GROUPE);
        assertThat(response.typeLibelle()).isEqualTo("Salle de formation de groupe");
        assertThat(response.equipements()).extracting("nom").containsExactly("Visioconférence", "Wi-Fi");
        assertThat(salle.getEquipements()).doesNotContain(projecteur); // la liste est remplacée
        assertThat(response.actif()).isTrue(); // le statut n'est pas touché par la modification
    }

    @Test
    @DisplayName("Modification d'une salle inexistante : 404")
    void updateSalle_notFound() {
        when(salleRepository.findWithEquipementsById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.updateSalle(99L,
                new SalleRequest("X", 2, TypeSalle.SALLE_INDIVIDUELLE, null, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(salleRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Modification avec le nom d'une autre salle : 409")
    void updateSalle_duplicateName() {
        stubFound();
        when(salleRepository.existsByNomIgnoreCaseAndIdNot("Salle Brume", 10L)).thenReturn(true);

        assertThatThrownBy(() -> service.updateSalle(10L,
                new SalleRequest("Salle Brume", 4, TypeSalle.SALLE_INDIVIDUELLE, null, null)))
                .isInstanceOf(SalleNomAlreadyUsedException.class);
        verify(salleRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Modification avec un équipement inexistant : 400 sur equipementIds")
    void updateSalle_unknownEquipement() {
        stubFound();
        when(salleRepository.existsByNomIgnoreCaseAndIdNot(anyString(), anyLong())).thenReturn(false);
        when(equipementRepository.findAllById(List.of(1L, 404L))).thenReturn(List.of(projecteur));

        assertThatThrownBy(() -> service.updateSalle(10L,
                new SalleRequest("Salle Atlas", 12, TypeSalle.SALLE_REUNION, List.of(1L, 404L), null)))
                .isInstanceOf(BusinessValidationException.class)
                .satisfies(ex -> assertThat(((BusinessValidationException) ex).getFieldErrors())
                        .extracting("field").containsExactly("equipementIds"));
    }

    // ------------------------------------------------------------------ Test 2 : désactivation

    @Test
    @DisplayName("Test 2 - désactivation : actif passe à false, la salle reste en base")
    void setActif_false() {
        stubFound();
        when(salleRepository.save(salle)).thenReturn(salle);

        SalleResponse response = service.setActif(10L, false);

        assertThat(response.actif()).isFalse();
        assertThat(salle.isActif()).isFalse();
        verify(salleRepository, never()).delete(any());
    }

    @Test
    @DisplayName("Réactivation : actif repasse à true")
    void setActif_true() {
        salle.setActif(false);
        stubFound();
        when(salleRepository.save(salle)).thenReturn(salle);

        assertThat(service.setActif(10L, true).actif()).isTrue();
    }

    // ------------------------------------------------------------------ Test 3 : suppression

    @Test
    @DisplayName("Test 3a - suppression d'une salle sans réservation")
    void deleteSalle_withoutReservations() {
        stubFound();
        when(reservationRepository.countBySalleId(10L)).thenReturn(0L);

        service.deleteSalle(10L);

        verify(salleRepository).delete(salle);
        verify(salleRepository).flush();
    }

    @Test
    @DisplayName("Test 3b - suppression refusée si des réservations sont liées ; le message suggère la désactivation")
    void deleteSalle_withReservations() {
        stubFound();
        when(reservationRepository.countBySalleId(10L)).thenReturn(3L);

        assertThatThrownBy(() -> service.deleteSalle(10L))
                .isInstanceOf(SalleHasReservationsException.class)
                .hasMessageContaining("3 réservation(s)")
                .hasMessageContaining("Désactivez-la");
        verify(salleRepository, never()).delete(any());
    }

    @Test
    @DisplayName("Suppression d'une salle inexistante : 404")
    void deleteSalle_notFound() {
        when(salleRepository.findWithEquipementsById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.deleteSalle(99L)).isInstanceOf(ResourceNotFoundException.class);
        verify(salleRepository, never()).delete(any());
    }
}
