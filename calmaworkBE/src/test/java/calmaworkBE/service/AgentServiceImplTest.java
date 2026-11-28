package calmaworkBE.service;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.AgentResponse;
import calmaworkBE.dto.CreateAgentRequest;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.exception.InvalidAgentRoleException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.service.impl.AgentServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AgentServiceImplTest {

    @Mock
    private UserRepository userRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private AgentServiceImpl agentService;

    @BeforeEach
    void setUp() {
        agentService = new AgentServiceImpl(userRepository, new UserMapper(), passwordEncoder);
    }

    private CreateAgentRequest request(Role role) {
        return new CreateAgentRequest("Trabelsi", "Sami", "Sami@Calma.tn", "temporaire123", role);
    }

    private void stubSave() {
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(5L);
            return u;
        });
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"AGENT_SUIVI", "AGENT_PAIEMENT"})
    @DisplayName("CA1 - le gérant crée un agent de suivi ou de paiement : actif, sans profil, mot de passe haché")
    void createAgent_createsActiveAgentWithoutProfile(Role role) {
        stubSave();

        AgentResponse response = agentService.createAgent(request(role));

        assertThat(response.role()).isEqualTo(role);
        assertThat(response.actif()).isTrue();
        assertThat(response.email()).isEqualTo("sami@calma.tn");
        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getProfil()).isNull();
        assertThat(saved.getValue().getMotDePasse()).isNotEqualTo("temporaire123").startsWith("$2");
        assertThat(passwordEncoder.matches("temporaire123", saved.getValue().getMotDePasse())).isTrue();
    }

    @ParameterizedTest
    @EnumSource(value = Role.class, names = {"GERANT", "INSCRIT"})
    @DisplayName("CA3 - le gérant ne peut pas créer un gérant ni un inscrit par cette API")
    void createAgent_rejectsNonAgentRoles(Role role) {
        assertThatThrownBy(() -> agentService.createAgent(request(role)))
                .isInstanceOf(InvalidAgentRoleException.class);

        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Un email déjà utilisé est refusé")
    void createAgent_rejectsDuplicateEmail() {
        when(userRepository.existsByEmail("sami@calma.tn")).thenReturn(true);

        assertThatThrownBy(() -> agentService.createAgent(request(Role.AGENT_SUIVI)))
                .isInstanceOf(EmailAlreadyUsedException.class);

        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("La liste ne contient que des agents, sans mot de passe")
    void listAgents_mapsAgents() {
        User agent = User.builder().id(1L).nom("A").prenom("B").email("a@b.c").motDePasse("hash")
                .role(Role.AGENT_PAIEMENT).actif(false).build();
        when(userRepository.findByRoleIn(any(), any())).thenReturn(List.of(agent));

        List<AgentResponse> agents = agentService.listAgents();

        assertThat(agents).hasSize(1);
        assertThat(agents.get(0).role()).isEqualTo(Role.AGENT_PAIEMENT);
        assertThat(agents.get(0).actif()).isFalse();
    }

    @Test
    @DisplayName("Désactiver puis réactiver un agent")
    void setActif_togglesAgent() {
        User agent = User.builder().id(1L).email("a@b.c").role(Role.AGENT_SUIVI).actif(true).build();
        when(userRepository.findById(1L)).thenReturn(Optional.of(agent));
        when(userRepository.save(agent)).thenReturn(agent);

        assertThat(agentService.setActif(1L, false).actif()).isFalse();
        assertThat(agentService.setActif(1L, true).actif()).isTrue();
    }

    @Test
    @DisplayName("Le gérant ne peut désactiver ni un gérant ni un inscrit : introuvable")
    void setActif_ignoresNonAgents() {
        User inscrit = User.builder().id(2L).role(Role.INSCRIT).profil(Profil.ETUDIANT).build();
        User gerant = User.builder().id(3L).role(Role.GERANT).build();
        when(userRepository.findById(2L)).thenReturn(Optional.of(inscrit));
        when(userRepository.findById(3L)).thenReturn(Optional.of(gerant));
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> agentService.setActif(2L, false)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> agentService.setActif(3L, false)).isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> agentService.setActif(99L, false)).isInstanceOf(ResourceNotFoundException.class);
        assertThat(gerant.isActif()).isTrue();
    }
}
