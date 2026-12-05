package calmaworkBE.entities;

import calmaworkBE.entities.enums.StatutAutorisation;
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

import java.time.LocalDateTime;

/**
 * Demande d'autorisation parentale émise lorsqu'un élève du secondaire réserve une salle.
 * Pas de compte parent requis : l'autorisation se fait via un jeton UUID envoyé par e-mail.
 */
@Entity
@Table(name = "autorisations_parentales")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AutorisationParentale {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Adresse e-mail du parent fournie par l'élève lors de la réservation. */
    @Column(name = "email_parent", nullable = false, length = 150)
    private String emailParent;

    /** Jeton UUID à usage unique inclus dans les liens e-mail envoyés au parent. */
    @Column(nullable = false, length = 36, unique = true, updatable = false)
    private String token;

    /** Date d'expiration du jeton (par défaut now + 24 h). */
    @Column(name = "token_expiration", nullable = false)
    private LocalDateTime tokenExpiration;

    /** Réservation en attente d'autorisation. */
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reservation_id", nullable = false, unique = true)
    private Reservation reservation;

    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    @Column(nullable = false, length = 30)
    @Builder.Default
    private StatutAutorisation statut = StatutAutorisation.EN_ATTENTE;

    /** Commentaire facultatif laissé par le parent lors de sa décision. */
    @Column(length = 500)
    private String commentaire;

    @Column(name = "date_creation", nullable = false, updatable = false)
    private LocalDateTime dateCreation;

    /** Null tant que la décision n'est pas prise. */
    @Column(name = "date_decision")
    private LocalDateTime dateDecision;

    /** Date d'envoi du rappel au parent ; null tant qu'aucun rappel n'a été envoyé. */
    @Column(name = "date_rappel")
    private LocalDateTime dateRappel;

    @PrePersist
    void onCreate() {
        if (dateCreation == null) dateCreation = LocalDateTime.now();
        if (statut == null) statut = StatutAutorisation.EN_ATTENTE;
    }
}
