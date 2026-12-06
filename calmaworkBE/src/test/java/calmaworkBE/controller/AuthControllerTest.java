package calmaworkBE.controller;

import calmaworkBE.config.AppConfig;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.LoginResponse;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.dto.UserSummary;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.exception.InvalidCredentialsException;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.security.JwtService;
import calmaworkBE.security.RestAccessDeniedHandler;
import calmaworkBE.security.RestAuthenticationEntryPoint;
import calmaworkBE.security.SecurityConfig;
import calmaworkBE.service.impl.InMemoryTokenBlacklistService;
import calmaworkBE.service.interfaces.AuthService;
import calmaworkBE.service.interfaces.TokenBlacklistService;
import calmaworkBE.service.interfaces.UserService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, AppConfig.class, JwtService.class, InMemoryTokenBlacklistService.class,
        RestAuthenticationEntryPoint.class, RestAccessDeniedHandler.class})
@ActiveProfiles("test")
class AuthControllerTest {

    private static final String REGISTER = "/api/auth/register";
    private static final String LOGIN = "/api/auth/login";
    private static final String LOGOUT = "/api/auth/logout";
    private static final String ME = "/api/auth/me";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JwtService jwtService;
    @Autowired
    private TokenBlacklistService blacklist;

    @MockitoBean
    private UserService userService;
    @MockitoBean
    private AuthService authService;
    @MockitoBean
    private calmaworkBE.service.impl.ParentLiaisonService parentLiaison;
    /** Le filtre JWT recharge l'utilisateur en base : on simule ce chargement. */
    @MockitoBean
    private UserRepository userRepository;

    private static String json(String nom, String prenom, String email, String motDePasse, String profil) {
        return """
                {"nom": %s, "prenom": %s, "email": %s, "motDePasse": %s, "profil": %s}
                """.formatted(q(nom), q(prenom), q(email), q(motDePasse), q(profil));
    }

    private static String q(String value) {
        return value == null ? "null" : "\"" + value + "\"";
    }

    private static UserResponse created(Profil profil) {
        return new UserResponse(1L, "Ben Salah", "Amine", "amine@example.com", profil, Role.INSCRIT,
                LocalDateTime.of(2026, 1, 15, 10, 0));
    }

    private String bearer(Role role) {
        return bearer(role, true);
    }

    private String bearer(Role role, boolean actif) {
        User user = User.builder().email("amine@example.com").role(role).actif(actif).build();
        when(userRepository.findByEmail("amine@example.com")).thenReturn(Optional.of(user));
        return "Bearer " + jwtService.generate(user).value();
    }

    // ---------------------------------------------------------------- US01 : inscription

    @Test
    @DisplayName("US01 CA1 - le visiteur choisit son profil : 201 avec le profil demandé, sans token")
    void register_withChosenProfile_returns201() throws Exception {
        when(userService.register(any())).thenReturn(created(Profil.ELEVE_SECONDAIRE));

        mockMvc.perform(post(REGISTER).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ben Salah", "Amine", "amine@example.com", "motdepasse123", "ELEVE_SECONDAIRE")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.profil").value("ELEVE_SECONDAIRE"));
    }

    @Test
    @DisplayName("US01 CA1 - un profil inconnu est refusé (400)")
    void register_withUnknownProfile_returns400() throws Exception {
        mockMvc.perform(post(REGISTER).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ben Salah", "Amine", "amine@example.com", "motdepasse123", "ASTRONAUTE")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        verify(userService, never()).register(any());
    }

    @Test
    @DisplayName("US01 CA2 - champs obligatoires manquants : 400 avec la liste des erreurs par champ")
    void register_withMissingFields_returns400WithFieldErrors() throws Exception {
        mockMvc.perform(post(REGISTER).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(content().contentType(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors", hasSize(4)))
                .andExpect(jsonPath("$.fieldErrors[*].field",
                        containsInAnyOrder("nom", "prenom", "email", "motDePasse")));

        verify(userService, never()).register(any());
    }

    @Test
    @DisplayName("US01 CA2 - email invalide et mot de passe de moins de 8 caractères : 400")
    void register_withInvalidEmailAndShortPassword_returns400() throws Exception {
        mockMvc.perform(post(REGISTER).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ben Salah", "Amine", "pas-un-email", "court", "ETUDIANT")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors", hasSize(2)))
                .andExpect(jsonPath("$.fieldErrors[*].field", containsInAnyOrder("email", "motDePasse")));
    }

    @Test
    @DisplayName("US01 CA3 - email déjà utilisé : 409 au format d'erreur commun")
    void register_withExistingEmail_returns409() throws Exception {
        when(userService.register(any())).thenThrow(new EmailAlreadyUsedException("amine@example.com"));

        mockMvc.perform(post(REGISTER).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ben Salah", "Amine", "amine@example.com", "motdepasse123", "ETUDIANT")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.path").value(REGISTER))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("email"));
    }

    @Test
    @DisplayName("US01 CA4 - le compte est créé avec le rôle INSCRIT")
    void register_returnsCreatedUserWithRoleInscrit() throws Exception {
        when(userService.register(any())).thenReturn(created(Profil.DEVELOPPEUR));

        mockMvc.perform(post(REGISTER).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ben Salah", "Amine", "amine@example.com", "motdepasse123", "DEVELOPPEUR")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.role").value("INSCRIT"))
                .andExpect(jsonPath("$.email").value("amine@example.com"));
    }

    @Test
    @DisplayName("US01 - le mot de passe (clair ou haché) n'est jamais renvoyé")
    void register_neverExposesPassword() throws Exception {
        when(userService.register(any())).thenReturn(created(Profil.ETUDIANT));

        mockMvc.perform(post(REGISTER).contentType(MediaType.APPLICATION_JSON)
                        .content(json("Ben Salah", "Amine", "amine@example.com", "motdepasse123", "ETUDIANT")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.motDePasse").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist())
                .andExpect(content().string(not(containsString("motdepasse123"))));
    }

    // ---------------------------------------------------------------- US02 : connexion

    @Test
    @DisplayName("US02 CA1 - identifiants valides : 200 avec JWT et infos minimales, sans mot de passe")
    void login_withValidCredentials_returns200WithToken() throws Exception {
        when(authService.login(any())).thenReturn(new LoginResponse("jwt-xyz", "Bearer", 3600,
                new UserSummary(7L, "Ben Salah", "Sami", Profil.DEVELOPPEUR, Role.INSCRIT)));

        mockMvc.perform(post(LOGIN).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"amine@example.com\",\"motDePasse\":\"motdepasse123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-xyz"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.user.id").value(7))
                .andExpect(jsonPath("$.user.nom").value("Ben Salah"))
                .andExpect(jsonPath("$.user.profil").value("DEVELOPPEUR"))
                .andExpect(jsonPath("$.user.role").value("INSCRIT"))
                .andExpect(jsonPath("$.user.motDePasse").doesNotExist())
                .andExpect(content().string(not(containsString("motdepasse123"))));
    }

    @Test
    @DisplayName("US02 CA2 - identifiants invalides : 401 avec le message d'erreur générique")
    void login_withInvalidCredentials_returns401() throws Exception {
        when(authService.login(any())).thenThrow(new InvalidCredentialsException());

        mockMvc.perform(post(LOGIN).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"amine@example.com\",\"motDePasse\":\"faux\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Email ou mot de passe incorrect"));
    }

    @Test
    @DisplayName("US02 CA1 - identifiants absents : 400 avec les erreurs par champ, sans appeler le service")
    void login_withMissingFields_returns400() throws Exception {
        mockMvc.perform(post(LOGIN).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[*].field", containsInAnyOrder("email", "motDePasse")));

        verify(authService, never()).login(any());
    }

    // ---------------------------------------------------------------- US02 : déconnexion

    @Test
    @DisplayName("US02 CA3 - déconnexion avec un token valide : 204 et le token est transmis au service pour révocation")
    void logout_withValidToken_returns204() throws Exception {
        mockMvc.perform(post(LOGOUT).header("Authorization", bearer(Role.INSCRIT)))
                .andExpect(status().isNoContent());

        ArgumentCaptor<AuthenticatedUser> captor = ArgumentCaptor.forClass(AuthenticatedUser.class);
        verify(authService).logout(captor.capture());
        assertThat(captor.getValue().email()).isEqualTo("amine@example.com");
    }

    @Test
    @DisplayName("US02 CA3 - un token révoqué (liste noire) est refusé")
    void protectedEndpoint_withBlacklistedToken_returns401() throws Exception {
        String header = bearer(Role.INSCRIT);
        JwtService.TokenClaims claims = jwtService.parse(header.substring("Bearer ".length()));
        blacklist.blacklist(claims.jti(), claims.expiresAt());

        mockMvc.perform(get(ME).header("Authorization", header))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("US03 - le token d'un compte désactivé est refusé immédiatement (401)")
    void protectedEndpoint_withTokenOfDeactivatedAccount_returns401() throws Exception {
        mockMvc.perform(get(ME).header("Authorization", bearer(Role.AGENT_SUIVI, false)))
                .andExpect(status().isUnauthorized());
    }

    // ---------------------------------------------------------------- US02 : protection des routes

    @Test
    @DisplayName("US02 CA4 - sans token, les endpoints protégés répondent 401 au format JSON commun")
    void protectedEndpoints_withoutToken_return401() throws Exception {
        mockMvc.perform(get(ME))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.path").value(ME));
        mockMvc.perform(post(LOGOUT)).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/users")).andExpect(status().isUnauthorized());

        verify(authService, never()).logout(any());
    }

    @Test
    @DisplayName("US02 CA4 - un token invalide ou mal signé donne 401")
    void protectedEndpoints_withInvalidToken_return401() throws Exception {
        mockMvc.perform(get(ME).header("Authorization", "Bearer n-importe-quoi"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get(ME).header("Authorization", "Basic YWRtaW46YWRtaW4="))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("US02 CA4 - avec un token valide, un endpoint protégé est accessible")
    void protectedEndpoint_withValidToken_returns200() throws Exception {
        when(authService.currentUser(any())).thenReturn(new UserSummary(7L, "Ben Salah", "Sami", Profil.ETUDIANT, Role.INSCRIT));

        mockMvc.perform(get(ME).header("Authorization", bearer(Role.INSCRIT)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7));
    }
}
