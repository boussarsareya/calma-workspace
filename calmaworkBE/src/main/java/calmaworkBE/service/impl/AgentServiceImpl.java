package calmaworkBE.service.impl;

import calmaworkBE.dao.UserRepository;
import calmaworkBE.dto.AgentResponse;
import calmaworkBE.dto.CreateAgentRequest;
import calmaworkBE.dto.UpdateAgentRequest;
import calmaworkBE.entities.User;
import calmaworkBE.entities.enums.Role;
import calmaworkBE.exception.EmailAlreadyUsedException;
import calmaworkBE.exception.InvalidAgentRoleException;
import calmaworkBE.exception.ResourceNotFoundException;
import calmaworkBE.mapper.UserMapper;
import calmaworkBE.service.interfaces.AgentService;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AgentServiceImpl implements AgentService {

    private static final List<Role> AGENT_ROLES = List.of(Role.AGENT_SUIVI, Role.AGENT_PAIEMENT);

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public AgentResponse createAgent(CreateAgentRequest request) {
        // Même si la validation du DTO est contournée : jamais de GERANT ni d'INSCRIT par cette voie
        if (request.role() == null || !request.role().isAgent()) {
            throw new InvalidAgentRoleException();
        }

        String email = UserMapper.normalizeEmail(request.email());
        if (userRepository.existsByEmail(email)) {
            throw new EmailAlreadyUsedException(email);
        }

        User agent = userMapper.toAgentEntity(request, passwordEncoder.encode(request.motDePasse()));
        try {
            return userMapper.toAgentResponse(userRepository.saveAndFlush(agent));
        } catch (DataIntegrityViolationException ex) {
            throw new EmailAlreadyUsedException(email); // inscriptions concurrentes
        }
    }

    @Override
    @Transactional(readOnly = true)
    public List<AgentResponse> listAgents() {
        return userRepository.findByRoleIn(AGENT_ROLES, Sort.by(Sort.Direction.DESC, "dateCreation", "id"))
                .stream()
                .map(userMapper::toAgentResponse)
                .toList();
    }

    @Override
    @Transactional
    public AgentResponse setActif(Long id, boolean actif) {
        User agent = userRepository.findById(id)
                .filter(user -> user.getRole().isAgent())
                .orElseThrow(() -> new ResourceNotFoundException("Agent introuvable"));
        agent.setActif(actif);
        return userMapper.toAgentResponse(userRepository.save(agent));
    }

    @Override
    @Transactional
    public AgentResponse updateAgent(Long id, UpdateAgentRequest request) {
        if (request.role() == null || !request.role().isAgent()) {
            throw new InvalidAgentRoleException();
        }
        User agent = userRepository.findById(id)
                .filter(user -> user.getRole().isAgent())
                .orElseThrow(() -> new ResourceNotFoundException("Agent introuvable"));
        String email = UserMapper.normalizeEmail(request.email());
        if (userRepository.existsByEmailAndIdNot(email, id)) {
            throw new EmailAlreadyUsedException(email);
        }
        agent.setNom(request.nom().trim());
        agent.setPrenom(request.prenom().trim());
        agent.setEmail(email);
        agent.setRole(request.role());
        try {
            return userMapper.toAgentResponse(userRepository.saveAndFlush(agent));
        } catch (DataIntegrityViolationException ex) {
            throw new EmailAlreadyUsedException(email);
        }
    }
}
