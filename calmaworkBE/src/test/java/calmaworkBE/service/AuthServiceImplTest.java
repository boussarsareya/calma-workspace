package calmaworkBE.service;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.LoginRequest;
import calmaworkBE.dto.LoginResponse;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.InvalidCredentialsException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.security.JwtService;
import calmaworkBE.service.impl.AuthServiceImpl;
import calmaworkBE.service.interfaces.TokenBlacklistService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private TokenBlacklistService blacklist;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final JwtService jwtService =
            new JwtService("un-secret-de-test-assez-long-pour-hs256-0123456789", 3_600_000, Clock.systemUTC());
    private AuthServiceImpl authService;
    private User user;

    @BeforeEach
    void setUp() {
        authService = new AuthServiceImpl(userRepository, new UserMapper(), passwordEncoder, jwtService, blacklist);
        user = User.builder().id(7L).nom("Ben Salah").prenom("Amine").email("amine@example.com")
                .motDePasse(passwordEncoder.encode("motdepasse123"))
                .profil(Profil.DEVELOPPEUR).role(Role.INSCRIT).build();
    }

    @Test
    @DisplayName("CA1 - des identifiants valides donnent un JWT et les infos minimales de l'utilisateur")
    void login_withValidCredentials_returnsTokenAndUserSummary() {
        when(userRepository.findByEmail("amine@example.com")).thenReturn(Optional.of(user));

        LoginResponse response = authService.login(new LoginRequest(" Amine@Example.com ", "motdepasse123"));

        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresIn()).isEqualTo(3600);
        assertThat(response.user().id()).isEqualTo(7L);
        assertThat(response.user().nom()).isEqualTo("Ben Salah");
        assertThat(response.user().profil()).isEqualTo(Profil.DEVELOPPEUR);
        assertThat(response.user().role()).isEqualTo(Role.INSCRIT);
        assertThat(jwtService.parse(response.token()).subject()).isEqualTo("amine@example.com");
    }

    @Test
    @DisplayName("CA2 - un mot de passe incorrect est refusé avec le message générique")
    void login_withWrongPassword_throwsGenericError() {
        when(userRepository.findByEmail("amine@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.login(new LoginRequest("amine@example.com", "mauvais-mot-de-passe")))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Email ou mot de passe incorrect");
    }

    @Test
    @DisplayName("CA1/CA2 - un email inconnu produit exactement la même erreur (pas d'énumération de comptes)")
    void login_withUnknownEmail_throwsSameErrorAsWrongPassword() {
        when(userRepository.findByEmail("inconnu@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("inconnu@example.com", "motdepasse123")))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Email ou mot de passe incorrect");
    }

    @Test
    @DisplayName("US03 - un compte désactivé ne peut pas se connecter, avec le même message générique")
    void login_withDeactivatedAccount_throwsGenericError() {
        user.setActif(false);
        when(userRepository.findByEmail("amine@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.login(new LoginRequest("amine@example.com", "motdepasse123")))
                .isInstanceOf(InvalidCredentialsException.class)
                .hasMessage("Email ou mot de passe incorrect");
    }

    @Test
    @DisplayName("CA3 - la déconnexion place le jti du token dans la liste noire jusqu'à son expiration")
    void logout_blacklistsTokenId() {
        Instant expiresAt = Instant.parse("2026-01-15T11:00:00Z");

        authService.logout(new AuthenticatedUser("amine@example.com", Role.INSCRIT, "jti-123", expiresAt));

        verify(blacklist).blacklist("jti-123", expiresAt);
    }
}
