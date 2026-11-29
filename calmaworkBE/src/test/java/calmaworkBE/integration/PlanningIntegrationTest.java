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
import java.time.LocalTime;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * US08 (CW123-49 / CW123-52) : planning du jour pour le calendrier des disponibilités (base H2, migrations réelles).
 * <p>
 * Le jour J = aujourd'hui + 7. Atlas (réunion, 12 pers., règles par défaut 08:00-20:00, battement 15 min),
 * Orion (formation, 20 pers., 09:00-18:00, battement 30 min), Brume (individuelle, 1 pers.),
 * Vega (réunion, 30 pers., désactivée).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlanningIntegrationTest {

    private static final String URL = "/api/salles/planning";
    private static final String PASSWORD = "motdepasse123";
    private static final LocalDate JOUR = LocalDate.now().plusDays(7);

    @Autowired private MockMvc mockMvc;
    @Autowired private UserRepository userRepository;
    @Autowired private SalleRepository salleRepository;
    @Autowired private ReservationRepository reservationRepository;
    @Autowired private RegleReservationRepository regleRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private JsonMapper jsonMapper;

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

    private ResultActions planning(String date, String nombre) throws Exception {
        var request = get(URL).header("Authorization", token).param("date", date);
        if (nombre != null) {
            request.param("nombrePersonnes", nombre);
        }
        return mockMvc.perform(request);
    }

    private void reserver(Salle salle, String debut, String fin) {
        reservationRepository.save(Reservation.builder().salle(salle)
                .dateDebut(JOUR.atTime(LocalTime.parse(debut))).dateFin(JOUR.atTime(LocalTime.parse(fin))).build());
    }

    /** Index de la salle dans la réponse (salles triées par nom : Atlas, Brume, Orion). */
    private static String salle(int index) {
        return "$.salles[" + index + "]";
    }

    @Test
    @DisplayName("Test 1 - journée libre : une plage par salle sur ses horaires, règle et champs de la liste US07")
    void journeeLibre() throws Exception {
        planning(JOUR.toString(), null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(JOUR.toString()))
                .andExpect(jsonPath("$.plageAffichage.debut").value("08:00"))
                .andExpect(jsonPath("$.plageAffichage.fin").value("20:00"))
                .andExpect(jsonPath("$.salles[*].nom", contains("Salle Atlas", "Salle Brume", "Salle Orion")))
                .andExpect(jsonPath(salle(0) + ".capacite").value(12))
                .andExpect(jsonPath(salle(0) + ".typeLibelle").value("Salle de réunion"))
                .andExpect(jsonPath(salle(0) + ".equipements").isArray())
                .andExpect(jsonPath(salle(0) + ".regle.tempsBattementMinutes").value(15))
                .andExpect(jsonPath(salle(0) + ".occupations", empty()))
                .andExpect(jsonPath(salle(0) + ".blocagesBattement", empty()))
                .andExpect(jsonPath(salle(0) + ".creneauxLibres[0].debut").value("08:00"))
                .andExpect(jsonPath(salle(0) + ".creneauxLibres[0].fin").value("20:00"))
                .andExpect(jsonPath(salle(2) + ".creneauxLibres[0].debut").value("09:00"))
                .andExpect(jsonPath(salle(2) + ".creneauxLibres[0].fin").value("18:00"));
    }

    @Test
    @DisplayName("Test 2 - réservation au milieu : occupation, battements avant/après (15 min), deux plages libres")
    void reservationAuMilieu() throws Exception {
        reserver(atlas, "10:00", "12:00");

        planning(JOUR.toString(), null)
                .andExpect(jsonPath(salle(0) + ".occupations[0].debut").value("10:00"))
                .andExpect(jsonPath(salle(0) + ".occupations[0].fin").value("12:00"))
                .andExpect(jsonPath(salle(0) + ".blocagesBattement[*].debut", contains("09:45", "12:00")))
                .andExpect(jsonPath(salle(0) + ".blocagesBattement[*].fin", contains("10:00", "12:15")))
                .andExpect(jsonPath(salle(0) + ".creneauxLibres[*].debut", contains("08:00", "12:15")))
                .andExpect(jsonPath(salle(0) + ".creneauxLibres[*].fin", contains("09:45", "20:00")))
                // Pas de donnée personnelle : seulement le créneau
                .andExpect(jsonPath(salle(0) + ".occupations[0].length()").value(2));
    }

    @Test
    @DisplayName("Test 3 - battement selon le type : 30 min pour Orion, deux réservations proches fusionnent leurs battements")
    void battementsFusionnesSelonLeType() throws Exception {
        reserver(orion, "10:00", "11:00");
        reserver(orion, "11:30", "12:00");

        planning(JOUR.toString(), null)
                .andExpect(jsonPath(salle(2) + ".blocagesBattement[*].debut", contains("09:30", "11:00", "12:00")))
                .andExpect(jsonPath(salle(2) + ".blocagesBattement[*].fin", contains("10:00", "11:30", "12:30")))
                .andExpect(jsonPath(salle(2) + ".creneauxLibres[*].debut", contains("09:00", "12:30")));
    }

    @Test
    @DisplayName("Test 4 - réservation hors horaires d'ouverture : battement borné à l'ouverture")
    void horsHoraires() throws Exception {
        reserver(orion, "07:00", "08:45"); // Orion ouvre à 09:00, battement 30 min -> bloqué jusqu'à 09:15

        planning(JOUR.toString(), null)
                .andExpect(jsonPath(salle(2) + ".occupations[0].debut").value("07:00"))
                .andExpect(jsonPath(salle(2) + ".blocagesBattement[0].debut").value("09:00"))
                .andExpect(jsonPath(salle(2) + ".blocagesBattement[0].fin").value("09:15"))
                .andExpect(jsonPath(salle(2) + ".creneauxLibres[0].debut").value("09:15"));
    }

    @Test
    @DisplayName("Test 5 - capacité insuffisante exclue, salle inactive exclue, plage d'affichage selon les salles affichées")
    void capaciteEtInactive() throws Exception {
        planning(JOUR.toString(), "13")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.salles[*].nom", contains("Salle Orion")))
                .andExpect(jsonPath("$.plageAffichage.debut").value("09:00"))
                .andExpect(jsonPath("$.plageAffichage.fin").value("18:00"));
        // Seule Vega (30 places, désactivée) serait assez grande
        planning(JOUR.toString(), "25").andExpect(status().isOk()).andExpect(jsonPath("$.salles", empty()));
    }

    @Test
    @DisplayName("Test 6 - filtre facultatif par type")
    void filtreType() throws Exception {
        mockMvc.perform(get(URL).header("Authorization", token).param("date", JOUR.toString()).param("type", "SALLE_REUNION"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.salles", hasSize(1)))
                .andExpect(jsonPath("$.salles[0].nom").value("Salle Atlas"));
    }

    @Test
    @DisplayName("Test 7 - critères invalides : 400 par champ (date passée, inexistante, manquante ; nombre ; type)")
    void criteresInvalides() throws Exception {
        planning(LocalDate.now().minusDays(1).toString(), null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("date"))
                .andExpect(jsonPath("$.fieldErrors[0].message").value("La date ne peut pas être dans le passé"));
        planning("2027-02-30", null).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].message").value("Cette date n'existe pas"));
        mockMvc.perform(get(URL).header("Authorization", token)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("date"));
        planning(JOUR.toString(), "0").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("nombrePersonnes"));
        mockMvc.perform(get(URL).header("Authorization", token).param("date", JOUR.toString()).param("type", "PISCINE"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors[0].field").value("type"));
    }

    @Test
    @DisplayName("Test 8 - aujourd'hui accepté (créneaux passés non proposés) ; sans token : 401")
    void aujourdhuiEtSansToken() throws Exception {
        planning(LocalDate.now().toString(), null).andExpect(status().isOk());
        mockMvc.perform(get(URL).param("date", JOUR.toString())).andExpect(status().isUnauthorized());
    }
}
