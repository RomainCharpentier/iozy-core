package com.iozycore.core.api.share;

import com.iozycore.core.application.share.PublicProfile;
import com.iozycore.core.application.share.SharedSpace;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** The public page of an account, by its pseudo: no authentication, like a share link. */
@RestController
@RequestMapping("/api/public/profiles")
@Tag(name = "Public profile", description = "Read only, unauthenticated, open unless its owner closed it")
@RequiredArgsConstructor
public class PublicProfileController {

    private final PublicProfile publicProfile;

    @Operation(summary = "The public page of an account. 404 when nobody has this pseudo, the page is closed, "
            + "or it would show nothing - the same answer, so a closed page says nothing about the account.")
    @GetMapping("/{pseudo}")
    public SharedSpace profile(@PathVariable String pseudo) {
        return publicProfile.read(pseudo)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profil introuvable"));
    }
}
