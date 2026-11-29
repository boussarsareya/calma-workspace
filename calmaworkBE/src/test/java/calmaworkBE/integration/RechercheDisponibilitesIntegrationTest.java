package calmaworkBE.integration;

import calmaworkBE.dao.RegleReservationRepository;
import calmaworkBE.dao.ReservationRepository;
import calmaworkBE.dao.SalleRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.entities.RegleReservation;
import calmaworkBE.entities.Reservation;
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
import org.springframework.test.web.servlet.ResultActions;
import tools.jackson.databind.json.JsonMapper;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsInAnyOrder;
import static org.hamcrest.Matchers.empty;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * US08 (CW123-15) : recherche des salles disponibles (base H2, migrations réelles dont l'index V7).
 * <p>
 * Jeu de données, le jour J = aujourd'hui + 7 :
 * Atlas (réunion, 12 pers., règles par défaut 08:00-20:00, 4 h max, battement 15 min),
 * Orion (formation, 20 pers., règles 09:00-18:00, 8 h max, battement 30 min),
 * Brume (individuelle, 1 pers.), Vega (réunion, 30 pers., désactivée).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RechercheDisponibilitesIntegrationTest {

    private static final String URL = "/api/salles/disponibles";
    private static final String PASSWORD = "motdepasse123";
    private static final LocalDate JOUR = LocalDate.now().plusDays(7);

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private UserRepository userRepository;
    @Autowired
    private SalleRepository salleRepository;
    @Autowired
    private ReservationRepository reservationRepository;
    @Autowired
    private RegleReservationRepository regleRepository;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private JsonMapper jsonMapper;

    private String token;
    private Salle atlas;
    private Salle orion;

    @BeforeEach
    void setUp() throws Exception {
        reservationRepository.deleteAll();
        salleRepository.deleteAll();
        regleRepository.deleteAll();
        userRepository.deleteAll();
        userRepository.save(User.builder().nom("Nom").prenom("Prenom").email("inscrit@calma.tn")
                .motDePasse(passwordEncoder.encode(PASSWORD)).role(Role.INSCRIT).profil(Profil.ETUDIANT).actif(true).build());
        token = login();

        atlas = salleRepository.save(Salle.builder().nom("Salle Atlas").capacite(12).type(TypeSalle.SALLE_REUNION).build());
        orion = salleRepository.save(Salle.builder().nom("Salle Orion").capacite(20).type(TypeSalle.SALLE_FORMATION_GROUPE).build());
        salleRepository.save(Salle.builder().nom("Salle Brume").capacite(1).type(TypeSalle.SALLE_INDIVIDUELLE).build());
        salleRepository.save(Salle.builder().nom("Salle Vega").capacite(30).type(TypeSalle.SALLE_REUNION).actif(false).build());
        regleRepository.save(RegleReservation.builder().typeSalle(TypeSalle.SALLE_FORMATION_GROUPE)
                .heureOuverture(LocalTime.of(9, 0)).heureFermeture(LocalTime.of(18, 0))
                .dureeMaxMinutes(480).tempsBattementMinutes(30).build());
    }

    private String login() throws Exception {
        String body = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"inscrit@calma.tn\",\"motDePasse\":\"%s\"}".formatted(PASSWORD)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return "Bearer " + jsonMapper.readTree(body).get("token").asString();
    }

    private ResultActions rechercher(LocalDate date, String debut, String fin, String nombre) throws Exception {
        return mockMvc.perform(get(URL).header("Authorization", token)
                .param("date", date.toString()).param("heureDebut", debut).param("heureFin", fin)
                .param("nombrePersonnes", nombre));
    }

    /** Recherche J 10:00-12:00 pour 4 personnes et vérifie les salles proposées, dans l'ordre alphabétique. */
    private void disponiblesDe10hA12h(String... noms) throws Exception {
        ResultActions result = rechercher(JOUR, "10:00", "12:00", "4").andExpect(status().isOk());
        if (noms.length == 0) {
            result.andExpect(jsonPath("$", empty()));
        } else {
            result.andExpect(jsonPath("$[*].nom", contains(noms)));
        }
    }

    private void reserver(Salle salle, String debut, String fin) {
        reservationRepository.save(Reservation.builder().salle(salle)
                .dateDebut(JOUR.atTime(LocalTime.parse(debut))).dateFin(JOUR.atTime(LocalTime.parse(fin))).build());
    }

    // ------------------------------------------------------------------ Salles proposées

    @Test
    @DisplayName("Test 1 - sans réservation : salles actives de capacité suffisante, avec les champs de la liste US07")
    void sansReservation() throws Exception {
        rechercher(JOUR, "10:00", "12:00", "4")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].nom", contains("Salle Atlas", "Salle Orion")))
                .andExpect(jsonPath("$[0].capacite").value(12))
                .andExpect(jsonPath("$[0].type").value("SALLE_REUNION"))
                .andExpect(jsonPath("$[0].typeLibelle").value("Salle de réunion"))
                .andExpect(jsonPath("$[0].equipements").isArray());
    }

    @Test
    @DisplayName("Test 2 - capacité : insuffisante exclue, égale acceptée ; salle désactivée jamais proposée")
    void capaciteEtSalleInactive() throws Exception {
        rechercher(JOUR, "10:00", "12:00", "12").andExpect(jsonPath("$[*].nom", contains("Salle Atlas", "Salle Orion")));
        rechercher(JOUR, "10:00", "12:00", "13").andExpect(jsonPath("$[*].nom", contains("Salle Orion")));
        // Vega (30 places) est la seule assez grande, mais elle est désactivée
        rechercher(JOUR, "10:00", "12:00", "25").andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
    }

    // ------------------------------------------------------------------ Chevauchements

    @Test
    @DisplayName("Test 3 - chevauchement exact : salle exclue")
    void chevauchementExact() throws Exception {
        reserver(atlas, "10:00", "12:00");
        disponiblesDe10hA12h("Salle Orion");
    }

    @Test
    @DisplayName("Test 4 - chevauchement partiel (début ou fin) : salle exclue")
    void chevauchementPartiel() throws Exception {
        reserver(atlas, "11:00", "13:00");
        reserver(orion, "09:00", "10:30");
        disponiblesDe10hA12h();
    }

    @Test
    @DisplayName("Test 5 - réservation contenue dans le créneau, ou le contenant : salle exclue")
    void chevauchementContenu() throws Exception {
        reserver(atlas, "10:30", "11:30");
        reserver(orion, "09:00", "13:00");
        disponiblesDe10hA12h();
    }

    @Test
    @DisplayName("Test 6 - autre jour ou autre salle : sans effet")
    void autreJourSansEffet() throws Exception {
        reservationRepository.save(Reservation.builder().salle(atlas)
                .dateDebut(JOUR.plusDays(1).atTime(10, 0)).dateFin(JOUR.plusDays(1).atTime(12, 0)).build());
        disponiblesDe10hA12h("Salle Atlas", "Salle Orion");
    }

    // ------------------------------------------------------------------ Temps de battement

    @Test
    @DisplayName("Test 7 - battement avant (15 min) : fin à 09:45 permise, à 09:46 bloquante")
    void battementAvant() throws Exception {
        reserver(atlas, "08:00", "09:45");
        disponiblesDe10hA12h("Salle Atlas", "Salle Orion");

        reservationRepository.deleteAll();
        reserver(atlas, "08:00", "09:46");
        disponiblesDe10hA12h("Salle Orion");
    }

    @Test
    @DisplayName("Test 8 - battement après (15 min) : début à 12:15 permis, à 12:14 bloquant")
    void battementApres() throws Exception {
        reserver(atlas, "12:15", "14:00");
        disponiblesDe10hA12h("Salle Atlas", "Salle Orion");

        reservationRepository.deleteAll();
        reserver(atlas, "12:14", "14:00");
        disponiblesDe10hA12h("Salle Orion");
    }

    @Test
    @DisplayName("Test 9 - deux types, deux battements : une fin à 09:40 bloque Orion (30 min) mais pas Atlas (15 min)")
    void battementSelonLeType() throws Exception {
        reserver(atlas, "09:00", "09:40");
        reserver(orion, "09:00", "09:40");
        disponiblesDe10hA12h("Salle Atlas");
    }

    // ------------------------------------------------------------------ Règles du type

    @Test
    @DisplayName("Test 10 - horaires selon le type : 08:30 hors horaires d'Orion (09:00), 18:30 après sa fermeture (18:00)")
    void horairesSelonLeType() throws Exception {
        rechercher(JOUR, "08:30", "10:00", "4").andExpect(jsonPath("$[*].nom", contains("Salle Atlas")));
        rechercher(JOUR, "17:00", "18:30", "4").andExpect(jsonPath("$[*].nom", contains("Salle Atlas")));
        rechercher(JOUR, "07:00", "08:00", "4").andExpect(status().isOk()).andExpect(jsonPath("$", empty()));
    }

    @Test
    @DisplayName("Test 11 - durée maximale selon le type : 5 h dépasse Atlas (4 h) mais pas Orion (8 h)")
    void dureeMaxSelonLeType() throws Exception {
        rechercher(JOUR, "10:00", "15:00", "4").andExpect(jsonPath("$[*].nom", contains("Salle Orion")));
        rechercher(JOUR, "10:00", "14:00", "4").andExpect(jsonPath("$[*].nom", contains("Salle Atlas", "Salle Orion")));
    }

    // ------------------------------------------------------------------ Validation des critères (400)

    @Test
    @DisplayName("Test 12 - date passée : 400 sur le champ date")
    void datePassee() throws Exception {
        rechercher(LocalDate.now().minusDays(1), "10:00", "12:00", "4")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("date"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("La date ne peut pas être dans le passé"));
    }

    @Test
    @DisplayName("Test 13 - paramètres manquants : 400 avec une erreur par champ")
    void parametresManquants() throws Exception {
        mockMvc.perform(get(URL).header("Authorization", token))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Des champs sont invalides"))
                .andExpect(jsonPath("$.fieldErrors[*].field",
                        containsInAnyOrder("date", "heureDebut", "heureFin", "nombrePersonnes")));
    }

    @Test
    @DisplayName("Test 14 - formats et valeurs invalides : 400 sur le champ concerné")
    void parametresInvalides() throws Exception {
        rechercher(JOUR, "12:00", "10:00", "4").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("heureFin"));
        rechercher(JOUR, "10:00", "10:00", "4").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("heureFin"));
        rechercher(JOUR, "25:00", "12:00", "4").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("heureDebut"));
        rechercher(JOUR, "10:00", "12:00", "0").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("nombrePersonnes"));
        rechercher(JOUR, "10:00", "12:00", "abc").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("nombrePersonnes"));
        mockMvc.perform(get(URL).header("Authorization", token).param("date", "2027-02-30")
                        .param("heureDebut", "10:00").param("heureFin", "12:00").param("nombrePersonnes", "4"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("date"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("Cette date n'existe pas"));
    }

    @Test
    @DisplayName("Test 15 - sans token : 401")
    void sansToken() throws Exception {
        mockMvc.perform(get(URL).param("date", JOUR.toString()).param("heureDebut", "10:00")
                .param("heureFin", "12:00").param("nombrePersonnes", "4")).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Test 16 - salle réservée puis désactivée : ses réservations ne gênent pas les autres salles")
    void reservationSalleInactive() throws Exception {
        Salle vega = salleRepository.findAll().stream().filter(s -> !s.isActif()).findFirst().orElseThrow();
        reservationRepository.save(Reservation.builder().salle(vega)
                .dateDebut(LocalDateTime.of(JOUR, LocalTime.of(10, 0))).dateFin(LocalDateTime.of(JOUR, LocalTime.of(12, 0))).build());
        disponiblesDe10hA12h("Salle Atlas", "Salle Orion");
    }
}
