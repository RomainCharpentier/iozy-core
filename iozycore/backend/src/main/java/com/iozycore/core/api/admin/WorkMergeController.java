package com.iozycore.core.api.admin;

import com.iozycore.core.application.merge.WorkMergeService;
import com.iozycore.core.application.merge.WorkMergeService.WeighedWork;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Works that exist twice in the shared catalogue. The role is checked once, on {@code /api/admin/**}. */
@RestController
@RequestMapping("/api/admin/works")
@Tag(name = "Administration", description = "Works that exist twice - reserved for administrators")
@RequiredArgsConstructor
public class WorkMergeController {

    private final WorkMergeService merges;

    /** Numbers of all the accounts together: what the merge would move, never whose it is. */
    public record WorkResponse(UUID id, String title, UUID entityTypeId, Map<String, Object> attributes, int volumes,
                               long ownerships, long experiences, long wishes) {
        static WorkResponse from(WeighedWork weighed) {
            return new WorkResponse(weighed.work().id(), weighed.work().title(), weighed.work().entityTypeId(),
                    weighed.work().attributes(), weighed.work().variants().size(),
                    weighed.references().ownerships(), weighed.references().experiences(), weighed.references().wishes());
        }
    }

    public record PairResponse(WorkResponse kept, WorkResponse absorbed) {
    }

    public record MergeRequest(@NotNull UUID absorbedId) {
    }

    @Operation(summary = "The works that look like the same one: a common title, or the number of a source.")
    @GetMapping("/duplicates")
    public List<PairResponse> duplicates() {
        return merges.likelyPairs().stream()
                .map(pair -> new PairResponse(WorkResponse.from(pair.kept()), WorkResponse.from(pair.absorbed())))
                .toList();
    }

    @Operation(summary = "One work and what hangs on it.")
    @GetMapping("/{id}")
    public WorkResponse work(@PathVariable UUID id) {
        return WorkResponse.from(merges.weigh(id));
    }

    @Operation(summary = "Merge another work into this one, for all accounts. Final.")
    @PostMapping("/{id}/merge")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void merge(@PathVariable UUID id, @Valid @RequestBody MergeRequest request) {
        merges.merge(id, request.absorbedId());
    }
}
