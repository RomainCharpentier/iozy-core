package com.iozycore.core.api.admin;

import com.iozycore.core.application.review.CatalogueCheck;
import com.iozycore.core.application.review.WorkReviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Works typed by hand that nobody has confirmed yet. The role is checked once, on {@code /api/admin/**}. */
@RestController
@RequestMapping("/api/admin/works")
@Tag(name = "Administration", description = "Works typed by hand, to check - reserved for administrators")
@RequiredArgsConstructor
public class WorkReviewController {

    private final WorkReviewService reviews;
    private final CatalogueCheck check;

    @Operation(summary = "The six questions of a solid work, counted per category, with the works that lack an answer.")
    @GetMapping("/check")
    public List<CatalogueCheck.Category> check() {
        return check.report();
    }

    /** @param doubt why the language model doubts; null while it has not answered */
    public record ToCheckResponse(UUID id, String title, UUID entityTypeId, Map<String, Object> attributes,
                                  Instant createdAt, String doubt) {
    }

    @Operation(summary = "The works typed by hand that nobody has confirmed yet, oldest first.")
    @GetMapping("/to-check")
    public List<ToCheckResponse> toCheck() {
        return reviews.toCheck().stream()
                .map(line -> new ToCheckResponse(line.work().id(), line.work().title(), line.work().entityTypeId(),
                        line.work().attributes(), line.createdAt(), line.doubt()))
                .toList();
    }

    @Operation(summary = "The work is right: it is no longer to check (idempotent).")
    @DeleteMapping("/{id}/to-check")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void confirm(@PathVariable UUID id) {
        reviews.confirm(id);
    }
}
