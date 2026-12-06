package calmaworkBE.service.impl;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.RegisterRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Profil;
import calmaworkBE.exception.BusinessValidationException;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.service.interfaces.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final ParentLiaisonService parentLiaison;

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = UserMapper.normalizeEmail(request.email());

        if (!UserMapper.estParent(request) && request.profil() == null) {
            throw new BusinessValidationException("profil", "Le profil est obligatoire");
        }

        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsedException(email);
        }

        boolean mineur = !UserMapper.estParent(request) && Profil.ELEVE_SECONDAIRE.equals(request.profil());
        if (mineur) {
            if (request.emailParent() == null || request.emailParent().isBlank()) {
                throw new BusinessValidationException("emailParent", "L'e-mail de votre parent ou tuteur légal est obligatoire");
            }
            if (UserMapper.normalizeEmail(request.emailParent()).equals(email)) {
                throw new BusinessValidationException("emailParent", "L'e-mail du parent doit être différent du vôtre");
            }
        }

        User user = userMapper.toEntity(request, passwordEncoder.encode(request.motDePasse()));
        try {
            // saveAndFlush : une violation de la contrainte unique (inscriptions concurrentes) est levée ici
            User saved = userRepository.saveAndFlush(user);
            if (mineur) {
                parentLiaison.inviter(saved, saved.getEmailParent());
            }
            return userMapper.toResponse(saved);
        } catch (DataIntegrityViolationException ex) {
            throw new EmailAlreadyUsedException(email);
        }
    }
}
