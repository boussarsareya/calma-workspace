# Calma WorkSpace backend

## MySQL local

The application connects to MySQL at `localhost:3306/calmaSpace`. The URL creates the database if the configured MySQL account has permission to do so. Otherwise, create it manually:

```sql
CREATE DATABASE calmaSpace CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The default username is `eya`. Set the password in the shell before starting the API; do not commit database credentials:

```sh
export DB_PASSWORD='your-local-mysql-password'
sh mvnw spring-boot:run
```

`DB_URL` and `DB_USERNAME` can also override the defaults. Hibernate uses `ddl-auto=update` to create missing tables and update the schema from the JPA entities. For production, review schema changes and prefer a controlled database migration process.

Run the backend tests with:

```sh
sh mvnw test
```