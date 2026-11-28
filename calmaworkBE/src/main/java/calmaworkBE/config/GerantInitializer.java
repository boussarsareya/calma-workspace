package calmaworkBE.config;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.mapper.UserMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Crée le gérant initial au démarrage s'il n'existe aucun gérant : c'est le seul moyen d'obtenir ce rôle
 * (l'inscription publique est toujours INSCRIT). Identifiants : calma.gerant.* (variables GERANT_EMAIL,
 * GERANT_PASSWORD, GERANT_NOM, GERANT_PRENOM). Sans mot de passe configuré, rien n'est créé.
 */
@Component
public class GerantInitializer implements CommandLineRunner {

    private static final Logger log = LoggerFactory.getLogger(GerantInitializer.class);

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String email;
    private final String password;
    private final String nom;
    private final String prenom;

    public GerantInitializer(UserRepository userRepository,
                             PasswordEncoder passwordEncoder,
                             @Value("${calma.gerant.email:}") String email,
                             @Value("${calma.gerant.password:}") String password,
                             @Value("${calma.gerant.nom:Gerant}") String nom,
                             @Value("${calma.gerant.prenom:Calma}") String prenom) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.email = email;
        this.password = password;
        this.nom = nom;
        this.prenom = prenom;
    }

    @Override
    public void run(String... args) {
        if (userRepository.existsByRole(Role.GERANT)) {
            return; // déjà initialisé : ne jamais recréer ni modifier un gérant existant
        }
        if (password == null || password.isBlank() || email == null || email.isBlank()) {
            log.warn("Aucun gérant n'existe et GERANT_PASSWORD n'est pas défini : aucun compte gérant créé. "
                    + "Définissez GERANT_EMAIL et GERANT_PASSWORD puis redémarrez.");
            return;
        }
        if (password.length() < 8 || password.length() > 72) {
            throw new IllegalStateException("GERANT_PASSWORD doit contenir entre 8 et 72 caractères");
        }
        String normalizedEmail = UserMapper.normalizeEmail(email);
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new IllegalStateException("Impossible de créer le gérant initial : l'email " + normalizedEmail
                    + " est déjà utilisé par un autre compte. Choisissez un autre GERANT_EMAIL.");
        }

        userRepository.save(User.builder()
                .nom(nom)
                .prenom(prenom)
                .email(normalizedEmail)
                .motDePasse(passwordEncoder.encode(password))
                .role(Role.GERANT)
                .actif(true)
                .build());
        log.info("Compte gérant initial créé : {}", normalizedEmail);
    }
}
