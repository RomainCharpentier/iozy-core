package com.iozycore.core.api.catalog;

import com.iozycore.core.metadata.ShowcaseCovers;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.concurrent.TimeUnit;

/** The covers behind the door, read without a session: a closed list (see {@link ShowcaseCovers}). */
@RestController
@RequestMapping("/api/public/showcase")
@Tag(name = "Showcase", description = "Unauthenticated: the same well-known covers on every instance")
@RequiredArgsConstructor
public class ShowcaseController {

    private final ShowcaseCovers covers;

    @Operation(summary = "The keys of the covers that are ready; the page draws the others")
    @GetMapping
    public List<String> keys() {
        return covers.keys();
    }

    @Operation(summary = "One cover of the list, small; 404 when it is not in the list or not ready")
    @GetMapping("/{key}")
    public ResponseEntity<byte[]> cover(@PathVariable String key) {
        return covers.get(key)
                .map(jpeg -> ResponseEntity.ok()
                        .contentType(MediaType.IMAGE_JPEG)
                        .cacheControl(CacheControl.maxAge(7, TimeUnit.DAYS).cachePublic())
                        .body(jpeg))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }
}
