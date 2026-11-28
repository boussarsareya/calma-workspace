package tn.isims.calma.auth;

import java.util.Locale;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import tn.isims.calma.user.User;
import tn.isims.calma.user.UserRepository;

@Service
public class RegistrationService {
	private final UserRepository userRepository;
	private final PasswordEncoder passwordEncoder;

	public RegistrationService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
		this.userRepository = userRepository;
		this.passwordEncoder = passwordEncoder;
	}

	@Transactional
	public User register(RegisterRequest request) {
		if (!request.role().isSelfAssignable()) {
			throw new RegistrationException("Ce profil ne peut pas être choisi lors de l'inscription");
		}

		String email = request.email().trim().toLowerCase(Locale.ROOT);
		if (userRepository.existsByEmail(email)) {
			throw new EmailAlreadyUsedException();
		}

		User user = new User(request.firstName().trim(), request.lastName().trim(), email,
				passwordEncoder.encode(request.password()), request.role());
		try {
			return userRepository.saveAndFlush(user);
		} catch (DataIntegrityViolationException exception) {
			throw new EmailAlreadyUsedException();
		}
	}
}