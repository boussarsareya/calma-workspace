package calmaworkBE.service;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.RegisterRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.service.impl.UserServiceImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceImplTest {

    @Mock
    private UserRepository userRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private UserServiceImpl userService;

    @BeforeEach
    void setUp() {
        userService = new UserServiceImpl(userRepository, new UserMapper(), passwordEncoder,
                org.mockito.Mockito.mock(calmaworkBE.service.impl.ParentLiaisonService.class));
    }

    private RegisterRequest request(Profil profil) {
        return new RegisterRequest("Ben Salah", "Amine", "Amine@Example.com", "motdepasse123", profil, "parent@example.com", null);
    }

    /** Simule la sauvegarde JPA : renvoie l'entité avec un id. */
    private void stubSave() {
        when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(1L);
            return u;
        });
    }

    @ParameterizedTest
    @EnumSource(Profil.class)
    @DisplayName("CA1 - le compte est créé avec le profil choisi (4 profils)")
    void register_keepsChosenProfile(Profil profil) {
        stubSave();

        UserResponse response = userService.register(request(profil));

        assertThat(response.profil()).isEqualTo(profil);
        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getProfil()).isEqualTo(profil);
    }

    @Test
    @DisplayName("CA3 - un email déjà utilisé est refusé et rien n'est enregistré")
    void register_rejectsDuplicateEmail() {
        when(userRepository.existsByEmail("amine@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.register(request(Profil.ETUDIANT)))
                .isInstanceOf(EmailAlreadyUsedException.class);

        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("CA3 - une violation de la contrainte unique (inscriptions concurrentes) donne aussi un refus")
    void register_translatesUniqueConstraintViolation() {
        when(userRepository.saveAndFlush(any(User.class))).thenThrow(new DataIntegrityViolationException("uk_users_email"));

        assertThatThrownBy(() -> userService.register(request(Profil.DEVELOPPEUR)))
                .isInstanceOf(EmailAlreadyUsedException.class);
    }

    @Test
    @DisplayName("CA4 - le compte est créé avec le rôle INSCRIT et l'email normalisé")
    void register_assignsDefaultRoleAndNormalizesEmail() {
        stubSave();

        UserResponse response = userService.register(request(Profil.ENTREPRENEUR));

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.role()).isEqualTo(Role.INSCRIT);
        assertThat(response.email()).isEqualTo("amine@example.com");
    }

    @Test
    @DisplayName("Le mot de passe est haché avec BCrypt avant d'être enregistré")
    void register_hashesPassword() {
        stubSave();

        userService.register(request(Profil.ETUDIANT));

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).saveAndFlush(saved.capture());
        String stored = saved.getValue().getMotDePasse();
        assertThat(stored).isNotEqualTo("motdepasse123").startsWith("$2");
        assertThat(passwordEncoder.matches("motdepasse123", stored)).isTrue();
    }
}
