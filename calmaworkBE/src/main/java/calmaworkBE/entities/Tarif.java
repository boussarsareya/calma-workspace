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

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Tarifs d'un type de salle (US14) : un seul tarif par type. Lus au moment de calculer le montant d'une nouvelle
 * réservation (US15) ; une réservation garde son {@code montantTotal}, même si le tarif change ensuite.
 */
@Entity
@Table(name = "tarifs", uniqueConstraints = @UniqueConstraint(name = "uk_tarifs_type_salle", columnNames = "type_salle"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Tarif {

    public static final String DEVISE_PAR_DEFAUT = "TND";

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "type_salle", nullable = false, length = 40)
    private TypeSalle typeSalle;

    /** Prix d'une heure, strictement positif. */
    @Column(name = "tarif_horaire", nullable = false, precision = 10, scale = 3)
    private BigDecimal tarifHoraire;

    /** Prix d'une journée, strictement positif ; plafonne le coût d'une réservation (voir calculerMeilleurTarif). */
    @Column(name = "tarif_journalier", nullable = false, precision = 10, scale = 3)
    private BigDecimal tarifJournalier;

    @Column(nullable = false, length = 3)
    @Builder.Default
    private String devise = DEVISE_PAR_DEFAUT;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = LocalDateTime.now();
        if (devise == null) {
            devise = DEVISE_PAR_DEFAUT;
        }
    }
}
