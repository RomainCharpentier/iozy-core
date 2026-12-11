package com.iozycore.core.api.share;

import com.iozycore.core.application.share.PublicProfile;
import com.iozycore.core.application.share.SharedSpace;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;

/** The public page of an account, by its pseudo: no authentication. */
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

    @Operation(summary = "The photo of an open public page, a square JPEG. 404 without photo or when the page is closed")
    @GetMapping("/{pseudo}/avatar")
    public ResponseEntity<byte[]> avatar(@PathVariable String pseudo) {
        return publicProfile.avatarOf(pseudo)
                .map(PublicProfileController::jpeg)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    /** A photo kept a few minutes at most: closing the page must hide it soon, even from a browser cache. */
    static ResponseEntity<byte[]> jpeg(byte[] image) {
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_JPEG)
                .cacheControl(CacheControl.maxAge(Duration.ofMinutes(5)).cachePrivate())
                .body(image);
    }
}
