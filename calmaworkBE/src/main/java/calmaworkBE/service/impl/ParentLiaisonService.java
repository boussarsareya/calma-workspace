package calmaworkBE.service.impl;

import calmaworkBE.dao.ParentInvitationRepository;
import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.ParentActivationRequest;
import calmaworkBE.dto.ParentInvitationInfo;
import calmaworkBE.entities.ParentInvitation;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.mapper.UserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

/** Liaison élève-parent : invitation du parent à l'inscription de l'élève, puis création du compte parent. */
@Service
@RequiredArgsConstructor
public class ParentLiaisonService {

    private static final Duration VALIDITE = Duration.ofDays(7);

    private final ParentInvitationRepository invitations;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    /** Mémorise le parent de l'élève puis l'invite (nouveau compte) ou le prévient (compte existant). */
    @Transactional
    public void inviter(User eleve, String emailParent) {
        String email = UserMapper.normalizeEmail(emailParent);
        if (userRepository.findByEmail(email).filter(u -> u.getRole() == Role.PARENT).isPresent()) {
            emailService.envoyerLiaisonParent(eleve, email);
            return;
        }
        ParentInvitation inv = invitations.save(ParentInvitation.builder()
                .token(UUID.randomUUID().toString())
                .emailParent(email)
                .eleve(eleve)
                .expiration(LocalDateTime.now().plus(VALIDITE))
                .build());
        emailService.envoyerInvitationParent(inv);
    }

    @Transactional(readOnly = true)
    public ParentInvitationInfo consulter(String token) {
        ParentInvitation inv = valide(token);
        return new ParentInvitationInfo(inv.getEmailParent(), inv.getEleve().getPrenom() + " " + inv.getEleve().getNom());
    }

    /** Crée le compte parent (e-mail imposé par l'invitation) ; toutes les invitations de cet e-mail sont soldées. */
    @Transactional
    public void activer(ParentActivationRequest request) {
        ParentInvitation inv = valide(request.token());
        String email = inv.getEmailParent();
        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsedException(email);
        }
        userRepository.save(User.builder()
                .nom(request.nom().trim())
                .prenom(request.prenom().trim())
                .email(email)
                .motDePasse(passwordEncoder.encode(request.motDePasse()))
                .role(Role.PARENT)
                .build());
        inv.setUtiliseeLe(LocalDateTime.now());
    }

    private ParentInvitation valide(String token) {
        ParentInvitation inv = invitations.findByToken(token == null ? "" : token)
                .orElseThrow(() -> new BusinessValidationException("token", "Ce lien d'invitation est invalide."));
        if (inv.getUtiliseeLe() != null) {
            throw new BusinessValidationException("token", "Ce lien a déjà été utilisé : connectez-vous avec votre compte parent.");
        }
        if (inv.getExpiration().isBefore(LocalDateTime.now())) {
            throw new BusinessValidationException("token", "Ce lien d'invitation a expiré. L'élève peut vous en renvoyer un.");
        }
        return inv;
    }
}
