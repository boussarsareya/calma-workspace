package calmaworkBE.controller;

import calmaworkBE.dto.LoginRequest;
import calmaworkBE.dto.LoginResponse;
import calmaworkBE.dto.RegisterRequest;
import calmaworkBE.dto.UserResponse;
import calmaworkBE.dto.UserSummary;
import calmaworkBE.security.AuthenticatedUser;
import calmaworkBE.service.interfaces.AuthService;
import calmaworkBE.service.interfaces.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final UserService userService;
    private final AuthService authService;

    /** Public. */
    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(userService.register(request));
    }

    /** Public. 200 + JWT, ou 401 si les identifiants sont invalides. */
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    /** Authentifié. Révoque le token présenté. */
    @PostMapping("/logout")
    public ResponseEntity<Void> logout(@AuthenticationPrincipal AuthenticatedUser user) {
        authService.logout(user);
        return ResponseEntity.noContent().build();
    }

    /** Authentifié. Permet au frontend de vérifier que sa session est toujours valide côté serveur. */
    @GetMapping("/me")
    public UserSummary me(@AuthenticationPrincipal AuthenticatedUser user) {
        return authService.currentUser(user);
    }
}
