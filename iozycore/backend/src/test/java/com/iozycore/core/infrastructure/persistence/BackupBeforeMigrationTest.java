package com.iozycore.core.infrastructure.persistence;

import com.iozycore.integration.PostgresIntegrationTest;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.DriverManager;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Each test has its own schema in the shared database, and two small migrations. */
class BackupBeforeMigrationTest extends PostgresIntegrationTest {

    private final String schema = "backup_" + UUID.randomUUID().toString().replace("-", "");

    @TempDir
    Path migrations;
    @TempDir
    Path backups;

    @BeforeEach
    void firstVersion() throws Exception {
        Files.writeString(migrations.resolve("V1__one.sql"), "create table one (id int);");
        Files.writeString(backups.resolve("BEFORE_MIGRATION"), "an old backup");
    }

    @Test
    void a_new_database_and_an_up_to_date_one_need_no_backup() {
        strategy(true).migrate(flyway());
        strategy(true).migrate(flyway());

        assertThat(version()).isEqualTo("1");
    }

    @Test
    void without_a_new_backup_nothing_is_migrated() throws Exception {
        pendingSecondVersion();

        assertThatThrownBy(() -> strategy(true).migrate(flyway())).hasMessageContaining("NOT migrated");

        assertThat(version()).isEqualTo("1");
        assertThat(requested()).isFalse();
    }

    @Test
    void migrates_once_the_backup_asked_for_is_there() throws Exception {
        pendingSecondVersion();
        var start = CompletableFuture.runAsync(() ->
                new BackupBeforeMigration(true, backups.toString(), Duration.ofSeconds(30)).migrate(flyway()));
        for (int i = 0; i < 100 && !requested(); i++) {
            Thread.sleep(100);
        }
        assertThat(requested()).isTrue();
        assertThat(version()).isEqualTo("1");

        Files.writeString(backups.resolve("BEFORE_MIGRATION"), "a new backup");
        start.get(30, TimeUnit.SECONDS);

        assertThat(version()).isEqualTo("2");
        assertThat(requested()).isFalse();
    }

    @Test
    void a_stack_without_the_setting_migrates_as_before() throws Exception {
        pendingSecondVersion();

        strategy(false).migrate(flyway());

        assertThat(version()).isEqualTo("2");
    }

    private void pendingSecondVersion() throws Exception {
        flyway().migrate();
        Files.writeString(migrations.resolve("V2__two.sql"), "create table two (id int);");
    }

    private BackupBeforeMigration strategy(boolean enabled) {
        return new BackupBeforeMigration(enabled, backups.toString(), Duration.ofSeconds(1));
    }

    private Flyway flyway() {
        return Flyway.configure()
                .dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .schemas(schema).locations("filesystem:" + migrations).load();
    }

    private String version() {
        return flyway().info().current().getVersion().getVersion();
    }

    private boolean requested() throws Exception {
        try (var connection = DriverManager.getConnection(
                POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword());
             var rows = connection.createStatement().executeQuery("select 1 from pg_locks"
                     + " where locktype = 'advisory' and classid = 246 and objid = 1 and granted")) {
            return rows.next();
        }
    }
}
