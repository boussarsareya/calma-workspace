package tn.isims.calma.auth;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import tn.isims.calma.user.User;
import tn.isims.calma.user.UserRepository;
import tn.isims.calma.user.UserRole;

@ExtendWith(MockitoExtension.class)
class RegistrationServiceTest {
	@Mock
	private UserRepository userRepository;

	@Mock
	private PasswordEncoder passwordEncoder;

	@InjectMocks
	private RegistrationService registrationService;

	@Test
	void normalizesEmailAndEncodesPasswordBeforeSaving() {
		RegisterRequest request = new RegisterRequest(" Amira ", " Ben Ali ", " AMIRA@example.com ",
				"secret123", UserRole.ETUDIANT);
		when(userRepository.existsByEmail("amira@example.com")).thenReturn(false);
		when(passwordEncoder.encode("secret123")).thenReturn("bcrypt-hash");
		when(userRepository.saveAndFlush(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

		User saved = registrationService.register(request);

		assertEquals("Amira", saved.getFirstName());
		assertEquals("Ben Ali", saved.getLastName());
		assertEquals("amira@example.com", saved.getEmail());
		assertEquals("bcrypt-hash", saved.getPasswordHash());
		assertNotEquals("secret123", saved.getPasswordHash());
		verify(userRepository).saveAndFlush(saved);
	}

	@Test
	void rejectsDuplicateEmailBeforeEncodingOrSaving() {
		when(userRepository.existsByEmail("amira@example.com")).thenReturn(true);

		assertThrows(EmailAlreadyUsedException.class, () -> registrationService.register(
				new RegisterRequest("Amira", "Ben Ali", "Amira@example.com", "secret123", UserRole.ETUDIANT)));

		verify(passwordEncoder, never()).encode(any());
		verify(userRepository, never()).saveAndFlush(any(User.class));
	}

	@Test
	void rejectsInternalRolesForPublicRegistration() {
		assertThrows(RegistrationException.class, () -> registrationService.register(
				new RegisterRequest("Amira", "Ben Ali", "amira@example.com", "secret123", UserRole.GERANT)));

		verify(userRepository, never()).saveAndFlush(any(User.class));
	}
}