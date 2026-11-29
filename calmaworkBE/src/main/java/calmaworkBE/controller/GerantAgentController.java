package calmaworkBE.controller;

import calmaworkBE.dto.AgentResponse;
import calmaworkBE.dto.CreateAgentRequest;
import calmaworkBE.dto.UpdateAgentRequest;
import calmaworkBE.dto.UpdateAgentStatusRequest;
import calmaworkBE.service.interfaces.AgentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Gestion des agents. Double protection : règle d'URL (/api/gerant/** dans SecurityConfig)
 * et @PreAuthorize ici, qui continue de protéger la classe si une route est déplacée.
 */
@RestController
@RequestMapping("/api/gerant/agents")
@PreAuthorize("hasRole('GERANT')")
@RequiredArgsConstructor
public class GerantAgentController {

    private final AgentService agentService;

    @PostMapping
    public ResponseEntity<AgentResponse> create(@Valid @RequestBody CreateAgentRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(agentService.createAgent(request));
    }

    @GetMapping
    public List<AgentResponse> list() {
        return agentService.listAgents();
    }

    /** Modification des informations (nom, prénom, email, rôle). 400 / 404 / 409. */
    @PutMapping("/{id}")
    public AgentResponse update(@PathVariable Long id, @Valid @RequestBody UpdateAgentRequest request) {
        return agentService.updateAgent(id, request);
    }

    @PatchMapping("/{id}")
    public AgentResponse updateStatus(@PathVariable Long id, @Valid @RequestBody UpdateAgentStatusRequest request) {
        return agentService.setActif(id, request.actif());
    }
}
