package calmaworkBE.config;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GerantInitializerTest {

    @Mock
    private UserRepository userRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private GerantInitializer initializer(String email, String password) {
        return new GerantInitializer(userRepository, passwordEncoder, email, password, "Gérant", "Calma");
    }

    @Test
    @DisplayName("Aucun gérant : le gérant initial est créé, actif, sans profil, mot de passe haché")
    void createsGerantWhenNoneExists() {
        when(userRepository.existsByRole(Role.GERANT)).thenReturn(false);
        when(userRepository.existsByEmail("gerant@calma.local")).thenReturn(false);

        initializer("Gerant@Calma.local", "motdepasse-gerant").run();

        ArgumentCaptor<User> saved = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(saved.capture());
        User gerant = saved.getValue();
        assertThat(gerant.getRole()).isEqualTo(Role.GERANT);
        assertThat(gerant.getEmail()).isEqualTo("gerant@calma.local");
        assertThat(gerant.getProfil()).isNull();
        assertThat(gerant.isActif()).isTrue();
        assertThat(passwordEncoder.matches("motdepasse-gerant", gerant.getMotDePasse())).isTrue();
    }

    @Test
    @DisplayName("Un gérant existe déjà : rien n'est créé ni modifié")
    void doesNothingWhenGerantExists() {
        when(userRepository.existsByRole(Role.GERANT)).thenReturn(true);

        initializer("gerant@calma.local", "motdepasse-gerant").run();

        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Mot de passe non configuré : aucun compte créé (pas de mot de passe par défaut)")
    void doesNothingWhenPasswordNotConfigured() {
        when(userRepository.existsByRole(Role.GERANT)).thenReturn(false);

        initializer("gerant@calma.local", "").run();

        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("Mot de passe trop court : le démarrage échoue avec un message clair")
    void failsWhenPasswordTooShort() {
        when(userRepository.existsByRole(Role.GERANT)).thenReturn(false);

        assertThatThrownBy(() -> initializer("gerant@calma.local", "court").run())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("GERANT_PASSWORD");
        verify(userRepository, never()).save(any());
    }

    @Test
    @DisplayName("L'email configuré appartient déjà à un autre compte : le démarrage échoue, rien n'est écrasé")
    void failsWhenEmailBelongsToAnotherAccount() {
        when(userRepository.existsByRole(Role.GERANT)).thenReturn(false);
        when(userRepository.existsByEmail("gerant@calma.local")).thenReturn(true);

        assertThatThrownBy(() -> initializer("gerant@calma.local", "motdepasse-gerant").run())
                .isInstanceOf(IllegalStateException.class);
        verify(userRepository, never()).save(any());
    }
}
