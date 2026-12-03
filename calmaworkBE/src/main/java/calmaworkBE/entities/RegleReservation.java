package calmaworkBE.entities;

import calmaworkBE.entities.enums.TypeSalle;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.time.LocalTime;

/**
 * Règles de réservation d'un type de salle (US06) : une seule règle par type.
 * Consommées par la recherche de disponibilités (US08) et la validation des créneaux (US13).
 */
@Entity
@Table(name = "regles_reservation",
        uniqueConstraints = @UniqueConstraint(name = "uk_regles_reservation_type", columnNames = "type_salle"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RegleReservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "type_salle", nullable = false, length = 40)
    private TypeSalle typeSalle;

    @Column(name = "heure_ouverture", nullable = false)
    private LocalTime heureOuverture;

    /** Strictement après l'heure d'ouverture (même journée). */
    @Column(name = "heure_fermeture", nullable = false)
    private LocalTime heureFermeture;

    /** Durée maximale d'une réservation, > 0 et au plus l'amplitude d'ouverture. */
    @Column(name = "duree_max_minutes", nullable = false)
    private int dureeMaxMinutes;

    /** Temps minimal obligatoire entre la fin d'une réservation et le début de la suivante dans la même salle. */
    @Column(name = "temps_battement_minutes", nullable = false)
    private int tempsBattementMinutes;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = LocalDateTime.now();
    }
}
