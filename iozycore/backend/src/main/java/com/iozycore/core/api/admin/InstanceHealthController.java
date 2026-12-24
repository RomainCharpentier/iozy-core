package com.iozycore.core.api.admin;

import com.iozycore.core.application.admin.InstanceHealthReader;
import com.iozycore.core.application.admin.InstanceHealthReader.InstanceHealth;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** The state of the instance (F-05), under {@code /api/admin/**}: an administrator only. Never a key nor an address. */
@RestController
@RequestMapping("/api/admin/health")
@Tag(name = "Administration")
@RequiredArgsConstructor
public class InstanceHealthController {

    private final InstanceHealthReader health;

    @Operation(summary = "Version, last release pass, accounts, kept covers and sources. A line that cannot be read is null.")
    @GetMapping
    public InstanceHealth health() {
        return health.read();
    }
}
