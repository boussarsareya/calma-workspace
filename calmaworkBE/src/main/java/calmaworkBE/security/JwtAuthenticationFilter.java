package calmaworkBE.security;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.entities.User;
import calmaworkBE.service.interfaces.TokenBlacklistService;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

/**
 * Lit l'en-tête {@code Authorization: Bearer <jwt>}, valide signature, expiration et liste noire,
 * puis recharge l'utilisateur : un compte supprimé ou désactivé est refusé immédiatement, et les autorités
 * viennent du rôle ACTUEL en base (un changement de rôle s'applique sans attendre l'expiration du token).
 * Un token absent ou invalide n'authentifie pas : c'est la règle d'accès de la route (401) qui tranche.
 * <p>
 * Volontairement pas un @Component : il est instancié dans SecurityConfig pour n'être enregistré
 * que dans la chaîne Spring Security (pas une seconde fois comme filtre servlet).
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtService jwtService;
    private final TokenBlacklistService blacklist;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, TokenBlacklistService blacklist,
                                   UserRepository userRepository) {
        this.jwtService = jwtService;
        this.blacklist = blacklist;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith(BEARER_PREFIX)
                && SecurityContextHolder.getContext().getAuthentication() == null) {
            authenticate(request, header.substring(BEARER_PREFIX.length()).trim());
        }
        chain.doFilter(request, response);
    }

    private void authenticate(HttpServletRequest request, String token) {
        try {
            JwtService.TokenClaims claims = jwtService.parse(token);
            if (blacklist.isBlacklisted(claims.jti())) {
                return; // token révoqué par une déconnexion
            }
            User user = userRepository.findByEmail(claims.subject()).filter(User::isActif).orElse(null);
            if (user == null) {
                return; // compte supprimé ou désactivé
            }
            AuthenticatedUser principal =
                    new AuthenticatedUser(user.getEmail(), user.getRole(), claims.jti(), claims.expiresAt());
            // Autorités dérivées du rôle : ROLE_INSCRIT, ROLE_GERANT, ROLE_AGENT_SUIVI, ...
            var authentication = new UsernamePasswordAuthenticationToken(principal, null,
                    List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name())));
            authentication.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } catch (InvalidTokenException ex) {
            logger.debug("JWT rejeté : " + ex.getMessage());
        }
    }
}
