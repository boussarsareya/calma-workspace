package calmaworkBE.dto.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/** Le rôle doit être AGENT_SUIVI ou AGENT_PAIEMENT (jamais GERANT ni INSCRIT). null est accepté : voir @NotNull. */
@Documented
@Constraint(validatedBy = AgentRoleValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
public @interface AgentRole {

    String message() default "Le rôle doit être AGENT_SUIVI ou AGENT_PAIEMENT";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
