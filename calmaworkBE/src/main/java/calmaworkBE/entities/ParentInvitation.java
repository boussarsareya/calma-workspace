package calmaworkBE.entities;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

/** Invitation envoyée au parent pour créer son compte (choix du mot de passe) et suivre son enfant. */
@Entity
@Table(name = "parent_invitations")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ParentInvitation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 36, unique = true, updatable = false)
    private String token;

    @Column(name = "email_parent", nullable = false, length = 150)
    private String emailParent;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "eleve_id", nullable = false)
    private User eleve;

    @Column(nullable = false)
    private LocalDateTime expiration;

    @Column(name = "utilisee_le")
    private LocalDateTime utiliseeLe;

    @Column(name = "date_creation", nullable = false, updatable = false)
    private LocalDateTime dateCreation;

    @PrePersist
    void onCreate() {
        if (dateCreation == null) dateCreation = LocalDateTime.now();
    }
}
