package calmaworkBE.service.impl;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.ChangePasswordRequest;
import calmaworkBE.dto.LoginResponse;
import calmaworkBE.dto.ProfilUpdateResponse;
import calmaworkBE.dto.UpdateProfilRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.exception.InvalidCredentialsException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.security.JwtService;
import calmaworkBE.service.interfaces.ProfilService;
import calmaworkBE.service.interfaces.TokenBlacklistService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class ProfilServiceImpl implements ProfilService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TokenBlacklistService blacklist;

    @Override
    @Transactional(readOnly = true)
    public UserResponse getMonProfil(AuthenticatedUser principal) {
        return userMapper.toResponse(compteConnecte(principal));
    }

    @Override
    @Transactional
    public ProfilUpdateResponse updateMonProfil(AuthenticatedUser principal, UpdateProfilRequest request) {
        User user = compteConnecte(principal);

        // Le profil (statut scolaire / professionnel) n'a de sens que pour un inscrit
        if (user.getRole() == Role.INSCRIT && request.profil() == null) {
            throw new BusinessValidationException("profil", "Le profil est obligatoire");
        }
        if (user.getRole() != Role.INSCRIT && request.profil() != null) {
            throw new BusinessValidationException("profil", "Le profil est réservé aux comptes inscrits");
        }

        String email = UserMapper.normalizeEmail(request.email());
        boolean emailChange = !email.equals(user.getEmail());
        if (emailChange && userRepository.existsByEmailAndIdNot(email, user.getId())) {
            throw new EmailAlreadyUsedException(email);
        }

        user.setNom(request.nom().trim());
        user.setPrenom(request.prenom().trim());
        user.setEmail(email);
        if (user.getRole() == Role.INSCRIT) {
            user.setProfil(request.profil());
        }
        // Le rôle n'est jamais modifié ici (le champ role de la requête est refusé par @Null).

        try {
            // saveAndFlush : une violation de la contrainte unique (modification concurrente) est levée ici
            user = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new EmailAlreadyUsedException(email);
        }

        LoginResponse session = null;
        if (emailChange) {
            // Le token présenté est lié à l'ancien email : on le révoque et on en émet un nouveau
            blacklist.blacklist(principal.jti(), principal.expiresAt());
            JwtService.IssuedToken token = jwtService.generate(user);
            session = new LoginResponse(token.value(), "Bearer", jwtService.expiresInSeconds(), userMapper.toSummary(user));
        }
        return new ProfilUpdateResponse("Vos informations ont été mises à jour.", userMapper.toResponse(user), session);
    }

    @Override
    @Transactional
    public void changerMotDePasse(AuthenticatedUser principal, ChangePasswordRequest request) {
        User user = compteConnecte(principal);
        // 400 et non 401 : la session reste valide, seul le champ est faux
        if (!passwordEncoder.matches(request.ancienMotDePasse(), user.getMotDePasse())) {
            throw new BusinessValidationException("ancienMotDePasse", "Le mot de passe actuel est incorrect");
        }
        if (passwordEncoder.matches(request.nouveauMotDePasse(), user.getMotDePasse())) {
            throw new BusinessValidationException("nouveauMotDePasse",
                    "Le nouveau mot de passe doit être différent de l'actuel");
        }
        user.setMotDePasse(passwordEncoder.encode(request.nouveauMotDePasse()));
        userRepository.save(user);
    }

    private User compteConnecte(AuthenticatedUser principal) {
        return userRepository.findByEmail(principal.email())
                .filter(User::isActif)
                .orElseThrow(() -> new InvalidCredentialsException("Session invalide"));
    }
}
