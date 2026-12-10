package com.iozycore.core.api.share;

import com.iozycore.core.application.share.PublicProfile;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Open or close the public page of the signed-in account (/u/pseudo). */
@RestController
@RequestMapping("/api/share/profile")
@Tag(name = "Sharing")
@RequiredArgsConstructor
public class ProfileController {

    private final PublicProfile publicProfile;

    public record ProfileVisibilityDto(boolean open) {
    }

    @Operation(summary = "Whether the public page of the account is open - true unless its owner closed it")
    @GetMapping
    public ProfileVisibilityDto current() {
        return new ProfileVisibilityDto(publicProfile.isPublic());
    }

    @Operation(summary = "Open or close the public page of the account")
    @PutMapping
    public ProfileVisibilityDto change(@RequestBody ProfileVisibilityDto request) {
        publicProfile.setPublic(request.open());
        return new ProfileVisibilityDto(publicProfile.isPublic());
    }
}
