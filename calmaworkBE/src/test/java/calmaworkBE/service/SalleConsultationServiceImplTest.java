package calmaworkBE.service;

import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dto.RegleReservationResponse;
import calmaworkBE.dto.SalleDetailResponse;
import calmaworkBE.dto.SalleResponse;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.enums.TypeSalle;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.mapper.SalleMapper;
import calmaworkBE.service.impl.SalleConsultationServiceImpl;
import calmaworkBE.service.interfaces.RegleReservationService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Sort;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/** US07 (CW123-14) : logique de consultation des salles actives. */
@ExtendWith(MockitoExtension.class)
class SalleConsultationServiceImplTest {

    @Mock
    private SalleRepository salleRepository;
    @Mock
    private ReservationRepository reservationRepository;
    @Mock
    private RegleReservationService regleReservationService;

    private SalleConsultationServiceImpl service;
    private Salle atlas;

    @BeforeEach
    void setUp() {
        service = new SalleConsultationServiceImpl(salleRepository, reservationRepository, regleReservationService,
                new SalleMapper(), Clock.systemUTC());
        atlas = Salle.builder().id(10L).nom("Salle Atlas").capacite(12).type(TypeSalle.SALLE_REUNION)
                .equipements(new HashSet<>(Set.of(Equipement.builder().id(1L).nom("Projecteur").build())))
                .actif(true).dateCreation(LocalDateTime.now()).build();
    }

    @Test
    @DisplayName("Test 1 - liste : interroge uniquement les salles actives, triées par nom")
    void listSallesActives() {
        when(salleRepository.findAllByActifTrue(any(Sort.class))).thenReturn(List.of(atlas));

        List<SalleResponse> result = service.listSallesActives();

        assertThat(result).extracting(SalleResponse::nom).containsExactly("Salle Atlas");
        verify(salleRepository).findAllByActifTrue(Sort.by("nom", "id"));
    }

    @Test
    @DisplayName("Test 2 - détail : caractéristiques et règles du type de la salle")
    void getSalleActive() {
        RegleReservationResponse regle = new RegleReservationResponse(TypeSalle.SALLE_REUNION, "Salle de réunion",
                "08:00", "20:00", 240, 15, true, null);
        when(salleRepository.findWithEquipementsByIdAndActifTrue(10L)).thenReturn(Optional.of(atlas));
        when(regleReservationService.getRegle(TypeSalle.SALLE_REUNION)).thenReturn(regle);

        SalleDetailResponse detail = service.getSalleActive(10L);

        assertThat(detail.nom()).isEqualTo("Salle Atlas");
        assertThat(detail.capacite()).isEqualTo(12);
        assertThat(detail.typeLibelle()).isEqualTo("Salle de réunion");
        assertThat(detail.equipements()).extracting("nom").containsExactly("Projecteur");
        assertThat(detail.regleReservation()).isEqualTo(regle);
    }

    @Test
    @DisplayName("Test 3 - détail : salle inexistante ou désactivée -> ResourceNotFoundException")
    void getSalleActive_notFound() {
        when(salleRepository.findWithEquipementsByIdAndActifTrue(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getSalleActive(99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Salle introuvable");
        verifyNoInteractions(regleReservationService);
    }
}
