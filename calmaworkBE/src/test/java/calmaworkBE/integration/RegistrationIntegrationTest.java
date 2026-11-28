package calmaworkBE.integration;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Test de bout en bout : contrôleur -> service -> JPA (H2 en mémoire). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RegistrationIntegrationTest {

    private static final String URL = "/api/auth/register";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;

    @BeforeEach
    void clean() {
        userRepository.deleteAll();
    }

    private static String body(String email, String profil) {
        return """
                {"nom":"Ben Salah","prenom":"Amine","email":"%s","motDePasse":"motdepasse123","profil":"%s"}
                """.formatted(email, profil);
    }

    @Test
    @DisplayName("CA1 + CA4 - inscription : compte persisté avec le profil choisi, le rôle INSCRIT et un mot de passe haché")
    void register_persistsUser() throws Exception {
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("Amine@Example.com", "ENTREPRENEUR")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.profil").value("ENTREPRENEUR"))
                .andExpect(jsonPath("$.role").value("INSCRIT"))
                .andExpect(jsonPath("$.dateCreation").exists())
                .andExpect(jsonPath("$.motDePasse").doesNotExist());

        User saved = userRepository.findByEmail("amine@example.com").orElseThrow();
        assertThat(saved.getProfil()).isEqualTo(Profil.ENTREPRENEUR);
        assertThat(saved.getRole()).isEqualTo(Role.INSCRIT);
        assertThat(saved.getDateCreation()).isNotNull();
        assertThat(saved.getMotDePasse()).isNotEqualTo("motdepasse123");
        assertThat(passwordEncoder.matches("motdepasse123", saved.getMotDePasse())).isTrue();
    }

    @Test
    @DisplayName("CA3 - un second compte avec le même email (même casse différente) est refusé en 409")
    void register_sameEmailTwice_returns409() throws Exception {
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("amine@example.com", "ETUDIANT")))
                .andExpect(status().isCreated());

        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content(body("AMINE@example.com", "DEVELOPPEUR")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("email"));

        assertThat(userRepository.count()).isEqualTo(1);
    }

    @Test
    @DisplayName("CA2 - une requête invalide ne crée aucun compte")
    void register_invalid_createsNothing() throws Exception {
        mockMvc.perform(post(URL).contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"x\"}"))
                .andExpect(status().isBadRequest());

        assertThat(userRepository.count()).isZero();
    }
}
