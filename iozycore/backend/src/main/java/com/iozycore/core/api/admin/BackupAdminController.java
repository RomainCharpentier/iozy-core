package com.iozycore.core.api.admin;

import com.iozycore.core.application.admin.BackupStatusReader;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

/**
 * The nightly backup, as the administrator sees it (lot 249).
 *
 * <p>Under {@code /api/admin/**} like the accounts, so only an administrator reads it
 * ({@code SecurityConfig}). It says what the backup folder holds: dates, a size, a count.
 * Never a byte of the dumps, which hold every account.
 */
@RestController
@RequestMapping("/api/admin/backup")
@Tag(name = "Administration")
@RequiredArgsConstructor
public class BackupAdminController {

    private final BackupStatusReader backups;

    public record BackupStatusResponse(boolean configured, boolean readable, Instant lastSuccess,
                                       Long lastSizeBytes, int kept, Instant oldest) {
    }

    @Operation(summary = "When the last good backup was made, what it weighs, and how many are kept.")
    @GetMapping
    public BackupStatusResponse status() {
        BackupStatusReader.BackupStatus status = backups.read();
        return new BackupStatusResponse(status.configured(), status.readable(), status.lastSuccess(),
                status.lastSizeBytes(), status.kept(), status.oldest());
    }
}
