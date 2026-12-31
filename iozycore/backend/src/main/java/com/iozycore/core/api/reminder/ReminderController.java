package com.iozycore.core.api.reminder;

import com.iozycore.core.application.reminder.ReleaseReminderService;
import com.iozycore.core.application.reminder.ReleaseReminderService.Reminder;
import com.iozycore.core.application.auth.UtilisateurCourant;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** The reminder of the releases of the day, on the browsers that asked for it. */
@RestController
@RequestMapping("/api/reminders")
@Tag(name = "Release reminder", description = "One notification a day at most, the day a release comes out")
@RequiredArgsConstructor
public class ReminderController {

    /** The push address of a browser: whoever holds it can wake that browser, so it never goes in a URL. */
    public record DeviceRequest(@NotBlank @Size(max = 2000) String endpoint) {
    }

    public record DeviceChange(@NotBlank @Size(max = 2000) String endpoint, boolean on) {
    }

    public record DeviceStatus(boolean on) {
    }

    public record KeyResponse(String publicKey) {
    }

    private final ReleaseReminderService service;
    private final UtilisateurCourant utilisateurCourant;

    @Operation(summary = "The public key a browser subscribes with")
    @GetMapping("/key")
    public KeyResponse key() {
        return new KeyResponse(service.publicKey());
    }

    @Operation(summary = "What the notification of today says; 204 when nothing comes out")
    @GetMapping("/today")
    public ResponseEntity<Reminder> today() {
        return service.today().map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @Operation(summary = "Whether this browser is told the releases of the current account")
    @PostMapping("/device/status")
    public DeviceStatus status(@Valid @RequestBody DeviceRequest request) {
        return new DeviceStatus(service.isOn(utilisateurCourant.proprietaire(), request.endpoint()));
    }

    @Operation(summary = "Turn the reminder on or off for this browser")
    @PutMapping("/device")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void set(@Valid @RequestBody DeviceChange change) {
        service.set(utilisateurCourant.proprietaire(), change.endpoint(), change.on());
    }
}
