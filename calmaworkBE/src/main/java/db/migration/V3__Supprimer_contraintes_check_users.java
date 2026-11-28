package db.migration;

import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * US03 : supprime les contraintes CHECK de la table users sur une base MySQL créée par Hibernate.
 * <p>
 * Hibernate 7 y avait généré {@code check (role in ('INSCRIT'))} (valeurs de l'enum au moment de la création) :
 * ajouter GERANT, AGENT_SUIVI ou AGENT_PAIEMENT aurait été refusé par la base. La validité des valeurs est
 * garantie par l'enum Java ; sans CHECK, ajouter un rôle ne demande plus aucune migration.
 * <p>
 * Migration en Java car MySQL n'a pas de "DROP CHECK IF EXISTS" : sur une base créée par V1 (sans CHECK)
 * il n'y a rien à supprimer. Ne fait rien hors MySQL (ex. H2 des tests).
 */
public class V3__Supprimer_contraintes_check_users extends BaseJavaMigration {

    @Override
    public void migrate(Context context) throws Exception {
        Connection connection = context.getConnection();
        if (!"MySQL".equalsIgnoreCase(connection.getMetaData().getDatabaseProductName())) {
            return;
        }

        List<String> checks = new ArrayList<>();
        try (PreparedStatement query = connection.prepareStatement(
                "SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS "
                        + "WHERE CONSTRAINT_TYPE = 'CHECK' AND TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'users'");
             ResultSet rows = query.executeQuery()) {
            while (rows.next()) {
                checks.add(rows.getString(1));
            }
        }

        for (String name : checks) {
            try (Statement statement = connection.createStatement()) {
                statement.execute("ALTER TABLE users DROP CHECK `" + name.replace("`", "``") + "`");
            }
        }
    }
}
