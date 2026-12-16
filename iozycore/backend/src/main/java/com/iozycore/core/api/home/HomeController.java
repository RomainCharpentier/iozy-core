package com.iozycore.core.api.home;

import com.iozycore.core.application.home.GuideService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/home")
@Tag(name = "Home", description = "The home page: the ideas of the language model")
@RequiredArgsConstructor
public class HomeController {

    private final GuideService guide;

    @Operation(summary = "Works the account does not own and may like: proposed by a language model, each one confirmed by a catalog source. "
            + "When the model gives nothing, works close to the owned ones (same author, similar games); ai is then false")
    @GetMapping("/recommendations")
    public GuideService.Recommendations recommendations() {
        return guide.recommend();
    }
}
