package calmaworkBE.service;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.ChangePasswordRequest;
import calmaworkBE.dto.ProfilUpdateResponse;
import calmaworkBE.dto.UpdateProfilRequest;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.security.JwtService;
import calmaworkBE.service.impl.ProfilServiceImpl;
import calmaworkBE.service.interfaces.TokenBlacklistService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/** Extension 10 : règles métier de la modification du profil et du mot de passe. */
@ExtendWith(MockitoExtension.class)
class ProfilServiceImplTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private JwtService jwtService;
    @Mock
    private TokenBlacklistService blacklist;

    private final PasswordEncoder encoder = new BCryptPasswordEncoder(4);
    private ProfilServiceImpl service;
    private User user;
    private final AuthenticatedUser principal =
            new AuthenticatedUser("inscrit@calma.tn", Role.INSCRIT, "jti-1", Instant.parse("2030-01-01T00:00:00Z"));

    @BeforeEach
    void setUp() {
        service = new ProfilServiceImpl(userRepository, new UserMapper(), encoder, jwtService, blacklist);
        user = User.builder().id(1L).nom("Ben Ali").prenom("Sami").email("inscrit@calma.tn")
                .motDePasse(encoder.encode("motdepasse123")).role(Role.INSCRIT).profil(Profil.ETUDIANT).actif(true).build();
        lenient().when(userRepository.findByEmail("inscrit@calma.tn")).thenReturn(Optional.of(user));
        lenient().when(userRepository.saveAndFlush(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    @DisplayName("Même email : champs mis à jour (trim, email normalisé), aucun token émis ni révoqué")
    void miseAJourSimple() {
        ProfilUpdateResponse res = service.updateMonProfil(principal,
                new UpdateProfilRequest(" Trabelsi ", "Sami", " INSCRIT@calma.tn ", Profil.DEVELOPPEUR, null));

        assertThat(res.user().nom()).isEqualTo("Trabelsi");
        assertThat(res.user().profil()).isEqualTo(Profil.DEVELOPPEUR);
        assertThat(res.session()).isNull();
        verify(blacklist, never()).blacklist(anyString(), any());
        verify(jwtService, never()).generate(any());
    }

    @Test
    @DisplayName("Nouvel email : ancien token révoqué, nouveau token émis")
    void changementEmail() {
        when(userRepository.existsByEmailAndIdNot("nouveau@calma.tn", 1L)).thenReturn(false);
        when(jwtService.generate(user)).thenReturn(new JwtService.IssuedToken("jwt", "jti-2", Instant.now()));

        ProfilUpdateResponse res = service.updateMonProfil(principal,
                new UpdateProfilRequest("Ben Ali", "Sami", "nouveau@calma.tn", Profil.ETUDIANT, null));

        assertThat(res.session().token()).isEqualTo("jwt");
        verify(blacklist).blacklist("jti-1", principal.expiresAt());
    }

    @Test
    @DisplayName("Email d'un autre compte -> EmailAlreadyUsedException (409), rien n'est enregistré")
    void emailPris() {
        when(userRepository.existsByEmailAndIdNot("autre@calma.tn", 1L)).thenReturn(true);
        assertThatThrownBy(() -> service.updateMonProfil(principal,
                new UpdateProfilRequest("X", "Y", "autre@calma.tn", Profil.ETUDIANT, null)))
                .isInstanceOf(EmailAlreadyUsedException.class);
        verify(userRepository, never()).saveAndFlush(any());
    }

    @Test
    @DisplayName("Inscrit sans profil -> 400 ; agent avec profil -> 400")
    void reglesProfil() {
        assertThatThrownBy(() -> service.updateMonProfil(principal,
                new UpdateProfilRequest("X", "Y", "inscrit@calma.tn", null, null)))
                .isInstanceOf(BusinessValidationException.class);

        user.setRole(Role.AGENT_PAIEMENT);
        assertThatThrownBy(() -> service.updateMonProfil(principal,
                new UpdateProfilRequest("X", "Y", "inscrit@calma.tn", Profil.ETUDIANT, null)))
                .isInstanceOf(BusinessValidationException.class);
    }

    @Test
    @DisplayName("Mot de passe : actuel faux -> 400 ; identique -> 400 ; sinon nouveau hash enregistré")
    void motDePasse() {
        assertThatThrownBy(() -> service.changerMotDePasse(principal, new ChangePasswordRequest("faux", "nouveau-mdp")))
                .isInstanceOf(BusinessValidationException.class);
        assertThatThrownBy(() -> service.changerMotDePasse(principal, new ChangePasswordRequest("motdepasse123", "motdepasse123")))
                .isInstanceOf(BusinessValidationException.class);

        service.changerMotDePasse(principal, new ChangePasswordRequest("motdepasse123", "nouveau-mdp"));
        assertThat(encoder.matches("nouveau-mdp", user.getMotDePasse())).isTrue();
        verify(userRepository).save(user);
    }
}
