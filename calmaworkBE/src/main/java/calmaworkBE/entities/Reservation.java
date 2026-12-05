package calmaworkBE.entities;

import calmaworkBE.entities.enums.StatutPaiement;
import calmaworkBE.entities.enums.StatutReservation;
import calmaworkBE.entities.enums.TypeReservation;
import java.math.BigDecimal;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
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
 * Réservation d'une salle par un inscrit (socle US05, complété par US09).
 * <p>
 * Le créneau est stocké en {@code dateDebut} / {@code dateFin} (même journée) : l'API l'expose sous la forme
 * {@code date} + {@code heureDebut} + {@code heureFin}. La clé étrangère vers {@code salles} n'a pas de
 * ON DELETE CASCADE : la base refuse elle aussi de supprimer une salle réservée.
 */
@Entity
@Table(name = "reservations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Reservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Inscrit qui réserve. Null uniquement pour les réservations antérieures à US09. */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id")
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "salle_id", nullable = false)
    private Salle salle;

    @Column(name = "date_debut", nullable = false)
    private LocalDateTime dateDebut;

    @Column(name = "date_fin", nullable = false)
    private LocalDateTime dateFin;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "type_reservation", nullable = false, length = 20)
    @Builder.Default
    private TypeReservation typeReservation = TypeReservation.INDIVIDUELLE;

    /** 1 pour une réservation individuelle ; entre 2 et la capacité de la salle pour un groupe. */
    @Column(name = "nombre_participants", nullable = false)
    @Builder.Default
    private int nombreParticipants = 1;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 20)
    @Builder.Default
    private StatutReservation statut = StatutReservation.CONFIRMEE;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(name = "statut_paiement", nullable = false, length = 20)
    @Builder.Default
    private StatutPaiement statutPaiement = StatutPaiement.EN_ATTENTE;

    /** Calculé par la tarification (US15) ; null tant qu'elle n'existe pas. */
    @Column(name = "montant_total", precision = 10, scale = 3)
    private BigDecimal montantTotal;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subscription_id")
    private UserSubscription subscription;

    @Column(name = "montant_avant_reduction", precision = 10, scale = 3)
    private BigDecimal montantAvantReduction;

    @Column(name = "montant_reduction", nullable = false, precision = 10, scale = 3)
    @Builder.Default
    private BigDecimal montantReduction = BigDecimal.ZERO;

    @Column(name = "heures_incluses_appliquees", nullable = false, precision = 6, scale = 2)
    @Builder.Default
    private BigDecimal heuresInclusesAppliquees = BigDecimal.ZERO;

    /** Exposé sous le nom {@code createdAt} par l'API. */
    @Column(name = "date_creation", nullable = false, updatable = false)
    private LocalDateTime dateCreation;

    @PrePersist
    void onCreate() {
        if (dateCreation == null) {
            dateCreation = LocalDateTime.now();
        }
        if (typeReservation == null) {
            typeReservation = TypeReservation.INDIVIDUELLE;
        }
        if (statut == null) {
            statut = StatutReservation.CONFIRMEE;
        }
        if (statutPaiement == null) {
            statutPaiement = StatutPaiement.EN_ATTENTE;
        }
    }
}
