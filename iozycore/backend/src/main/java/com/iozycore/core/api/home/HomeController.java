package com.iozycore.core.api.home;

import com.iozycore.core.application.home.GuideService;
import com.iozycore.core.application.home.IdeaPitches;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/home")
@Tag(name = "Home", description = "The home page: the ideas of the language model")
@RequiredArgsConstructor
public class HomeController {

    private final GuideService guide;

    /** An idea has no page in the catalog: its title names it. */
    public record DismissRequest(String title) {
    }

    @Operation(summary = "Works the account does not own and may like: proposed by a language model, each one confirmed by a catalog source. "
            + "When the model gives nothing, works close to the owned ones (same author, similar games); ai is then false")
    @GetMapping("/recommendations")
    public GuideService.Recommendations recommendations() {
        return guide.recommend();
    }

    public record PitchesRequest(List<IdeaPitches.Work> works) {
    }

    @Operation(summary = "What ideas are about, in the order asked: null where the model gave nothing. One question for all")
    @PostMapping("/pitches")
    public List<IdeaPitches.Pitch> pitches(@RequestBody PitchesRequest request) {
        return guide.pitches(request.works());
    }

    @Operation(summary = "Dismiss an idea (idempotent): it is not proposed again to this account")
    @PutMapping("/dismissed-ideas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void dismiss(@RequestBody DismissRequest request) {
        guide.dismiss(request.title());
    }

    @Operation(summary = "Take a dismissed idea back (idempotent)")
    @DeleteMapping("/dismissed-ideas")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void takeBack(@RequestParam String title) {
        guide.takeBack(title);
    }
}
