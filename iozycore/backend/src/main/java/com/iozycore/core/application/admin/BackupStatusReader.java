package com.iozycore.core.application.admin;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/**
 * What the nightly backup left in its folder, read for the administrator (lot 249).
 *
 * <h2>Who writes, who reads</h2>
 * The backup does not run in the API: the {@code backup} service of the NAS stack
 * ({@code scripts/backup.sh}, lot 246) writes gzipped dumps {@code iozycore_<stamp>.sql.gz}
 * into a folder of the NAS, then {@code LAST_SUCCESS}: the date of the last good one,
 * written only once the file has been read back. The same folder, mounted READ-ONLY into
 * the API, is enough to say when the last good backup was made, what it weighs and how
 * many are kept. This class never writes, and never starts a backup.
 *
 * <h2>Never a date that does not exist</h2>
 * Without a folder (the dev and e2e stacks), the answer says that no backup is set up.
 * A folder that is set but cannot be read (a mount that failed) is said as such. And
 * without {@code LAST_SUCCESS}, no backup has succeeded yet, whatever the files around:
 * a dump without that proof may be what is left of a failed one.
 */
@Service
public class BackupStatusReader {

    private static final Logger log = LoggerFactory.getLogger(BackupStatusReader.class);

    static final String LAST_SUCCESS = "LAST_SUCCESS";
    /** The name backup.sh gives a finished dump; a dump being written ends in {@code .part}. */
    static final String DUMPS = "iozycore_*.sql.gz";

    /**
     * @param configured    false when no folder is set ({@code IOZYCORE_BACKUP_DIR} empty)
     * @param readable      false when the folder is set but cannot be read
     * @param lastSuccess   when the last good backup was made, null when none has succeeded yet
     * @param lastSizeBytes what the newest dump weighs, null without any dump
     * @param kept          how many dumps the folder keeps
     * @param oldest        when the oldest kept dump was written, null without any dump
     */
    public record BackupStatus(boolean configured, boolean readable, Instant lastSuccess, Long lastSizeBytes,
                               int kept, Instant oldest) {

        static final BackupStatus NOT_CONFIGURED = new BackupStatus(false, false, null, null, 0, null);
        static final BackupStatus UNREADABLE = new BackupStatus(true, false, null, null, 0, null);
    }

    private record Dump(Instant written, long size) {
    }

    private final Path folder;

    public BackupStatusReader(@Value("${iozycore.backup.dir:}") String folder) {
        this.folder = folder == null || folder.isBlank() ? null : Path.of(folder.trim());
    }

    public BackupStatus read() {
        if (folder == null) {
            return BackupStatus.NOT_CONFIGURED;
        }
        if (!Files.isDirectory(folder)) {
            log.warn("The backup folder {} is set but cannot be found", folder);
            return BackupStatus.UNREADABLE;
        }
        try {
            List<Dump> dumps = dumps();
            Dump newest = dumps.stream().max(Comparator.comparing(Dump::written)).orElse(null);
            Dump oldest = dumps.stream().min(Comparator.comparing(Dump::written)).orElse(null);
            return new BackupStatus(true, true, lastSuccess(),
                    newest == null ? null : newest.size(), dumps.size(),
                    oldest == null ? null : oldest.written());
        } catch (IOException e) {
            log.warn("The backup folder {} cannot be read: {}", folder, e.getMessage());
            return BackupStatus.UNREADABLE;
        }
    }

    private List<Dump> dumps() throws IOException {
        List<Dump> dumps = new ArrayList<>();
        try (DirectoryStream<Path> files = Files.newDirectoryStream(folder, DUMPS)) {
            for (Path file : files) {
                if (Files.isRegularFile(file)) {
                    dumps.add(new Dump(Files.getLastModifiedTime(file).toInstant(), Files.size(file)));
                }
            }
        }
        return dumps;
    }

    /** The instant written in LAST_SUCCESS (ISO, UTC: see backup.sh), or the date of the file if it does not parse. */
    private Instant lastSuccess() throws IOException {
        Path file = folder.resolve(LAST_SUCCESS);
        if (!Files.isRegularFile(file)) {
            return null;
        }
        try {
            return Instant.parse(Files.readString(file, StandardCharsets.UTF_8).trim());
        } catch (DateTimeParseException e) {
            return Files.getLastModifiedTime(file).toInstant();
        }
    }
}
