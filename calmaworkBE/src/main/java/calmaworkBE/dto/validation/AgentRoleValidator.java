package calmaworkBE.dto.validation;

import calmaworkBE.entities.enums.Role;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class AgentRoleValidator implements ConstraintValidator<AgentRole, Role> {

    @Override
    public boolean isValid(Role role, ConstraintValidatorContext context) {
        return role == null || role.isAgent();
    }
}
