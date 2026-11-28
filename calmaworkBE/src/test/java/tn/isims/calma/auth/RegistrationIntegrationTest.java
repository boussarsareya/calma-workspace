package tn.isims.calma.auth;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;

import tn.isims.calma.user.User;
import tn.isims.calma.user.UserRepository;
import tn.isims.calma.user.UserRole;

@SpringBootTest
@AutoConfigureMockMvc
class RegistrationIntegrationTest {
	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private UserRepository userRepository;

	@BeforeEach
	void cleanDatabase() {
		userRepository.deleteAll();
	}

	@Test
	void registersUserAndStoresOnlyEncodedPassword() throws Exception {
		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"firstName":"Amira","lastName":"Ben Ali","email":"Amira@example.com","password":"secret123","role":"ETUDIANT"}
						"""))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.id").isNumber())
				.andExpect(jsonPath("$.email").value("amira@example.com"))
				.andExpect(jsonPath("$.role").value("ETUDIANT"))
				.andExpect(jsonPath("$.message").value("Compte créé avec succès"))
				.andExpect(jsonPath("$.password").doesNotExist());

		User savedUser = userRepository.findByEmail("amira@example.com").orElseThrow();
		org.junit.jupiter.api.Assertions.assertNotEquals("secret123", savedUser.getPasswordHash());
		org.junit.jupiter.api.Assertions.assertTrue(new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder()
				.matches("secret123", savedUser.getPasswordHash()));
		org.junit.jupiter.api.Assertions.assertEquals(UserRole.ETUDIANT, savedUser.getRole());
	}

	@Test
	void rejectsAnEmailAlreadyInUse() throws Exception {
		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content(validRequest("duplicate@example.com")))
				.andExpect(status().isCreated());

		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content(validRequest("DUPLICATE@example.com")))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.message").value(containsString("déjà utilisée")));
	}

	@Test
	void rejectsMissingAndInvalidFields() throws Exception {
		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"firstName":" ","lastName":"Test","email":"not-an-email","password":"short","role":null}
						"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.errors.firstName").exists())
				.andExpect(jsonPath("$.errors.email").exists())
				.andExpect(jsonPath("$.errors.password").exists())
				.andExpect(jsonPath("$.errors.role").exists());
	}

	@Test
	void preventsSelfAssignmentOfInternalRoles() throws Exception {
		mockMvc.perform(post("/api/auth/register")
				.contentType(MediaType.APPLICATION_JSON)
				.content("""
						{"firstName":"Test","lastName":"User","email":"staff@example.com","password":"secret123","role":"GERANT"}
						"""))
				.andExpect(status().isBadRequest())
				.andExpect(jsonPath("$.message").value(containsString("ne peut pas être choisi")));
	}

	private String validRequest(String email) {
		return "{\"firstName\":\"Amina\",\"lastName\":\"Test\",\"email\":\"" + email
				+ "\",\"password\":\"secret123\",\"role\":\"DEVELOPPEUR\"}";
	}
}