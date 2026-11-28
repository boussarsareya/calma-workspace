package calmaworkBE.service.impl;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.LoginRequest;
import calmaworkBE.dto.LoginResponse;
import calmaworkBE.dto.UserSummary;
import calmaworkBE.entities.User;
import calmaworkBE.exception.InvalidCredentialsException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.security.JwtService;
import calmaworkBE.service.interfaces.AuthService;
import calmaworkBE.service.interfaces.TokenBlacklistService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final TokenBlacklistService blacklist;

    /** Hash factice : comparé quand l'email est inconnu, pour que le temps de réponse ne révèle pas l'existence du compte. */
    private final String dummyHash;

    public AuthServiceImpl(UserRepository userRepository, UserMapper userMapper, PasswordEncoder passwordEncoder,
                           JwtService jwtService, TokenBlacklistService blacklist) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.blacklist = blacklist;
        this.dummyHash = passwordEncoder.encode("mot-de-passe-factice-anti-enumeration");
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = UserMapper.normalizeEmail(request.email());
        User user = userRepository.findByEmail(email).orElse(null);

        // Un seul appel à matches dans les deux cas (coût BCrypt identique), un seul message d'erreur.
        String hashToCheck = user != null ? user.getMotDePasse() : dummyHash;
        boolean passwordMatches = passwordEncoder.matches(request.motDePasse(), hashToCheck);
        // Compte désactivé : même refus et même message que pour un mauvais mot de passe
        if (user == null || !passwordMatches || !user.isActif()) {
            throw new InvalidCredentialsException();
        }

        JwtService.IssuedToken token = jwtService.generate(user);
        return new LoginResponse(token.value(), "Bearer", jwtService.expiresInSeconds(), userMapper.toSummary(user));
    }

    @Override
    public void logout(AuthenticatedUser user) {
        blacklist.blacklist(user.jti(), user.expiresAt());
    }

    @Override
    @Transactional(readOnly = true)
    public UserSummary currentUser(AuthenticatedUser user) {
        return userRepository.findByEmail(user.email())
                .map(userMapper::toSummary)
                .orElseThrow(() -> new InvalidCredentialsException("Session invalide"));
    }
}
