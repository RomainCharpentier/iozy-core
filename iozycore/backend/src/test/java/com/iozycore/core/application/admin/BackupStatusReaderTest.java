package com.iozycore.core.application.admin;

import com.iozycore.core.application.admin.BackupStatusReader.BackupStatus;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.attribute.FileTime;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * What Administration says about the nightly backup comes from here, and a wrong
 * answer is silent: a reassuring date for a backup that never succeeded, or a
 * half-written dump counted as a kept one, would look exactly like the truth.
 */
class BackupStatusReaderTest {

    @TempDir
    Path folder;

    private static final Instant NIGHT_1 = Instant.parse("2026-12-02T03:00:40Z");
    private static final Instant NIGHT_2 = Instant.parse("2026-12-03T03:00:38Z");
    private static final Instant NIGHT_3 = Instant.parse("2026-12-04T03:00:41Z");

    private void dump(String name, int bytes, Instant written) throws IOException {
        Path file = folder.resolve(name);
        Files.write(file, new byte[bytes]);
        Files.setLastModifiedTime(file, FileTime.from(written));
    }

    private void lastSuccess(String content) throws IOException {
        Files.writeString(folder.resolve(BackupStatusReader.LAST_SUCCESS), content, StandardCharsets.UTF_8);
    }

    @Test
    void without_a_folder_no_backup_is_set_up() {
        BackupStatus status = new BackupStatusReader("").read();

        assertThat(status.configured()).isFalse();
        assertThat(status.lastSuccess()).isNull();
    }

    @Test
    void a_folder_that_is_set_but_missing_is_unreadable_and_has_no_date() {
        BackupStatus status = new BackupStatusReader(folder.resolve("not-mounted").toString()).read();

        assertThat(status.configured()).isTrue();
        assertThat(status.readable()).isFalse();
        assertThat(status.lastSuccess()).isNull();
    }

    @Test
    void reads_the_last_success_the_newest_size_and_what_is_kept() throws IOException {
        dump("iozycore_20261202_040040.sql.gz", 47_000, NIGHT_1);
        dump("iozycore_20261203_040038.sql.gz", 48_000, NIGHT_2);
        dump("iozycore_20261204_040041.sql.gz", 49_000, NIGHT_3);
        lastSuccess("2026-12-04T03:00:41Z\n");

        BackupStatus status = new BackupStatusReader(folder.toString()).read();

        assertThat(status.configured()).isTrue();
        assertThat(status.readable()).isTrue();
        assertThat(status.lastSuccess()).isEqualTo(NIGHT_3);
        assertThat(status.lastSizeBytes()).isEqualTo(49_000L);
        assertThat(status.kept()).isEqualTo(3);
        assertThat(status.oldest()).isEqualTo(NIGHT_1);
    }

    @Test
    void a_dump_being_written_and_other_files_are_not_counted() throws IOException {
        dump("iozycore_20261204_040041.sql.gz", 49_000, NIGHT_3);
        dump("iozycore_20261205_040002.sql.gz.part", 12_000, NIGHT_3.plusSeconds(86_400));
        dump("notes.txt", 10, NIGHT_1);
        lastSuccess("2026-12-04T03:00:41Z");

        BackupStatus status = new BackupStatusReader(folder.toString()).read();

        assertThat(status.kept()).isEqualTo(1);
        assertThat(status.lastSizeBytes()).isEqualTo(49_000L);
    }

    @Test
    void without_last_success_no_backup_has_succeeded_whatever_the_files() throws IOException {
        // backup.sh writes LAST_SUCCESS only after reading the dump back: a dump
        // without it is not a proof.
        dump("iozycore_20261204_040041.sql.gz", 49_000, NIGHT_3);

        BackupStatus status = new BackupStatusReader(folder.toString()).read();

        assertThat(status.lastSuccess()).isNull();
        assertThat(status.kept()).isEqualTo(1);
    }

    @Test
    void a_last_success_that_does_not_parse_falls_back_to_the_date_of_the_file() throws IOException {
        lastSuccess("yesterday");
        Files.setLastModifiedTime(folder.resolve(BackupStatusReader.LAST_SUCCESS), FileTime.from(NIGHT_2));

        BackupStatus status = new BackupStatusReader(folder.toString()).read();

        assertThat(status.lastSuccess()).isEqualTo(NIGHT_2);
        assertThat(status.kept()).isZero();
        assertThat(status.oldest()).isNull();
    }
}
