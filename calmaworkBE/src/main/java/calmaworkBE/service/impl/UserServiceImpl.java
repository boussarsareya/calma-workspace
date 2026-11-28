package calmaworkBE.service.impl;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.RegisterRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.entities.User;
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

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = UserMapper.normalizeEmail(request.email());

        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsedException(email);
        }

        User user = userMapper.toEntity(request, passwordEncoder.encode(request.motDePasse()));
        try {
            // saveAndFlush : une violation de la contrainte unique (inscriptions concurrentes) est levée ici
            return userMapper.toResponse(userRepository.saveAndFlush(user));
        } catch (DataIntegrityViolationException ex) {
            throw new EmailAlreadyUsedException(email);
        }
    }
}
