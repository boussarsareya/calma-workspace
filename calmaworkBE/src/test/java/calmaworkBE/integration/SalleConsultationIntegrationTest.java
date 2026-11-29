package calmaworkBE.integration;

import calmaworkBE.dao.EquipementRepository;
import calmaworkBE.dao.RegleReservationRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.entities.Equipement;
import calmaworkBE.entities.RegleReservation;
import calmaworkBE.entities.Salle;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.entities.enums.TypeSalle;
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
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalTime;
import java.util.HashSet;
import java.util.Set;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US07 (CW123-14) : consultation de la liste des salles et de leur détail (base H2, migrations réelles). */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SalleConsultationIntegrationTest {

    private static final String SALLES = "/api/salles";
    private static final String PASSWORD = "motdepasse123";

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private SalleRepository salleRepository;
    @Autowired
    private EquipementRepository equipementRepository;
    @Autowired
    private ReservationRepository reservationRepository;
    @Autowired
    private RegleReservationRepository regleRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JsonMapper jsonMapper;

    private String inscritToken;
    private Salle atlas;
    private Salle zephyr;

    @BeforeEach
    void setUp() throws Exception {
        reservationRepository.deleteAll();
        salleRepository.deleteAll();
        regleRepository.deleteAll();
        userRepository.deleteAll();
        createUser("inscrit@calma.tn", Role.INSCRIT, Profil.ETUDIANT);
        createUser("gerant@calma.tn", Role.GERANT, null);
        createUser("suivi@calma.tn", Role.AGENT_SUIVI, null);
        createUser("paiement@calma.tn", Role.AGENT_PAIEMENT, null);
        inscritToken = login("inscrit@calma.tn");

        Equipement projecteur = equipementRepository.findByNomIgnoreCase("Projecteur").orElseThrow();
        Equipement wifi = equipementRepository.findByNomIgnoreCase("Wi-Fi").orElseThrow();
        zephyr = salleRepository.save(Salle.builder().nom("Salle Zéphyr").capacite(20).type(TypeSalle.SALLE_FORMATION_GROUPE)
                .equipements(new HashSet<>(Set.of(projecteur, wifi))).build());
        atlas = salleRepository.save(Salle.builder().nom("Salle Atlas").capacite(12).type(TypeSalle.SALLE_REUNION)
                .equipements(new HashSet<>(Set.of(projecteur))).build());
        salleRepository.save(Salle.builder().nom("Salle Brume").capacite(4).type(TypeSalle.SALLE_INDIVIDUELLE)
                .actif(false).build());
    }

    private void createUser(String email, Role role, Profil profil) {
        userRepository.save(User.builder().nom("Nom").prenom("Prenom").email(email)
                .motDePasse(passwordEncoder.encode(PASSWORD)).role(role).profil(profil).actif(true).build());
    }

    private String login(String email) throws Exception {
        String body = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"%s\",\"motDePasse\":\"%s\"}".formatted(email, PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + jsonMapper.readTree(body).get("token").asString();
    }

    @Test
    @DisplayName("Test 1 - liste : seules les salles actives, triées par nom, avec capacité, type et équipements")
    void listShowsActiveSallesOnly() throws Exception {
        mockMvc.perform(get(SALLES).header("Authorization", inscritToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)))
                .andExpect(jsonPath("$[*].nom", contains("Salle Atlas", "Salle Zéphyr")))
                .andExpect(jsonPath("$[0].capacite").value(12))
                .andExpect(jsonPath("$[0].type").value("SALLE_REUNION"))
                .andExpect(jsonPath("$[0].typeLibelle").value("Salle de réunion"))
                .andExpect(jsonPath("$[0].equipements[*].nom", contains("Projecteur")))
                .andExpect(jsonPath("$[1].equipements[*].nom", containsInAnyOrder("Projecteur", "Wi-Fi")));
    }

    @Test
    @DisplayName("Test 2 - détail : 200 avec les règles du type (valeurs par défaut si non paramétré)")
    void detailWithDefaultRules() throws Exception {
        mockMvc.perform(get(SALLES + "/" + atlas.getId()).header("Authorization", inscritToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(atlas.getId()))
                .andExpect(jsonPath("$.nom").value("Salle Atlas"))
                .andExpect(jsonPath("$.capacite").value(12))
                .andExpect(jsonPath("$.typeLibelle").value("Salle de réunion"))
                .andExpect(jsonPath("$.equipements[0].nom").value("Projecteur"))
                .andExpect(jsonPath("$.regleReservation.heureOuverture").value("08:00"))
                .andExpect(jsonPath("$.regleReservation.heureFermeture").value("20:00"))
                .andExpect(jsonPath("$.regleReservation.dureeMaxMinutes").value(240))
                .andExpect(jsonPath("$.regleReservation.tempsBattementMinutes").value(15))
                .andExpect(jsonPath("$.regleReservation.parDefaut").value(true));
    }

    @Test
    @DisplayName("Test 3 - détail : règles paramétrées par le gérant pour le type de la salle")
    void detailWithConfiguredRules() throws Exception {
        regleRepository.save(RegleReservation.builder().typeSalle(TypeSalle.SALLE_FORMATION_GROUPE)
                .heureOuverture(LocalTime.of(9, 0)).heureFermeture(LocalTime.of(18, 0))
                .dureeMaxMinutes(480).tempsBattementMinutes(30).build());

        mockMvc.perform(get(SALLES + "/" + zephyr.getId()).header("Authorization", inscritToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.regleReservation.heureOuverture").value("09:00"))
                .andExpect(jsonPath("$.regleReservation.heureFermeture").value("18:00"))
                .andExpect(jsonPath("$.regleReservation.dureeMaxMinutes").value(480))
                .andExpect(jsonPath("$.regleReservation.tempsBattementMinutes").value(30))
                .andExpect(jsonPath("$.regleReservation.parDefaut").value(false));
    }

    @Test
    @DisplayName("Test 4 - détail : 404 au format ApiError pour une salle inexistante ou désactivée")
    void detailNotFound() throws Exception {
        Long brumeId = salleRepository.findAll().stream().filter(s -> !s.isActif()).findFirst().orElseThrow().getId();
        for (Long id : new Long[]{brumeId, 999_999L}) {
            mockMvc.perform(get(SALLES + "/" + id).header("Authorization", inscritToken))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.status").value(404))
                    .andExpect(jsonPath("$.message").value("Salle introuvable"));
        }
    }

    @Test
    @DisplayName("Test 5 - sans token : 401 sur la liste et le détail")
    void unauthenticatedIs401() throws Exception {
        mockMvc.perform(get(SALLES)).andExpect(status().isUnauthorized());
        mockMvc.perform(get(SALLES + "/" + atlas.getId())).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Test 6 - tout rôle connecté (gérant, agents) peut consulter : 200")
    void anyAuthenticatedRoleCanRead() throws Exception {
        for (String email : new String[]{"gerant@calma.tn", "suivi@calma.tn", "paiement@calma.tn"}) {
            String token = login(email);
            mockMvc.perform(get(SALLES).header("Authorization", token)).andExpect(status().isOk());
            mockMvc.perform(get(SALLES + "/" + atlas.getId()).header("Authorization", token)).andExpect(status().isOk());
        }
    }
}
