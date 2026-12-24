package com.iozycore.core.infrastructure.persistence;

import org.flywaydb.core.Flyway;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.flyway.FlywayMigrationStrategy;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.Duration;

/**
 * Gets a backup made just before Flyway changes a database that already has data.
 *
 * <p>Watchtower replaces the API container alone, so a one-shot service of the stack
 * would not run on an automatic update: the API has to ask. It has no pg_dump and only
 * reads the backup folder, so it asks through the database: it holds an advisory lock,
 * which {@code scripts/backup-nightly.sh} looks for. The answer is a new content of
 * {@code BEFORE_MIGRATION} in the backup folder. A dead API leaves no request behind.
 *
 * <p>No backup in time: the start-up fails and nothing is migrated. Docker starts the
 * API again, which asks again.
 */
@Component
public class BackupBeforeMigration implements FlywayMigrationStrategy {

    private static final Logger log = LoggerFactory.getLogger(BackupBeforeMigration.class);

    private static final String ANSWER = "BEFORE_MIGRATION";
    /** The same two numbers are in scripts/backup-nightly.sh. */
    private static final String LOCK = "(246, 1)";

    private final boolean enabled;
    private final Path folder;
    private final Duration timeout;

    @Autowired
    public BackupBeforeMigration(@Value("${iozycore.backup.before-migration:false}") boolean enabled,
                                 @Value("${iozycore.backup.dir:}") String folder) {
        this(enabled, folder, Duration.ofMinutes(10));
    }

    BackupBeforeMigration(boolean enabled, String folder, Duration timeout) {
        this.enabled = enabled;
        this.folder = Path.of(folder.trim());
        this.timeout = timeout;
    }

    @Override
    public void migrate(Flyway flyway) {
        // No version yet: a new database, with nothing to lose.
        if (flyway.info().current() != null && flyway.info().pending().length > 0) {
            if (enabled) {
                waitForBackup(flyway);
            } else {
                log.warn("Migrating without a backup: IOZYCORE_BACKUP_BEFORE_MIGRATION is not true");
            }
        }
        flyway.migrate();
    }

    private void waitForBackup(Flyway flyway) {
        log.info("Migrations are pending: waiting for a backup first");
        try (Connection connection = flyway.getConfiguration().getDataSource().getConnection();
             Statement statement = connection.createStatement()) {
            String before = answer();
            statement.execute("select pg_advisory_lock_shared" + LOCK);
            try {
                long deadline = System.nanoTime() + timeout.toNanos();
                while (answer().equals(before)) {
                    if (System.nanoTime() > deadline) {
                        throw new IllegalStateException("No backup was made in " + timeout.toSeconds()
                                + " s: the database is NOT migrated. Read the logs of the `backup` service"
                                + " (see docs/EXPLOITATION.md, section 4)");
                    }
                    Thread.sleep(500);
                }
            } finally {
                // The connection goes back to a pool: the lock would outlive it.
                statement.execute("select pg_advisory_unlock_shared" + LOCK);
            }
            log.info("Backup made before the migration: {}", answer());
        } catch (IOException | SQLException e) {
            throw new IllegalStateException("The backup before the migration failed: the database is NOT migrated", e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Stopped while waiting for the backup: the database is NOT migrated", e);
        }
    }

    private String answer() throws IOException {
        Path file = folder.resolve(ANSWER);
        return Files.exists(file) ? Files.readString(file).trim() : "";
    }
}
