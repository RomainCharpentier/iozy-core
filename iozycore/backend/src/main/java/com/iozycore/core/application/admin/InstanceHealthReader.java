package com.iozycore.core.application.admin;

import com.iozycore.core.application.insights.ReleaseRefreshService;
import com.iozycore.core.domain.insights.ReleaseRefreshRun;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.gemini.GeminiClient;
import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.CategorySources.Problem;
import com.iozycore.core.metadata.CoverImageStore;
import com.iozycore.core.metadata.MetadataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.OptionalLong;
import java.util.Set;
import java.util.concurrent.Callable;

/**
 * What the server already knows about its own state, for the administrator (F-05).
 *
 * <p>It only reads: no provider is called, and a key or an address never leaves here.
 * Each line is read on its own: one that fails is null, and the others still show.
 */
@Service
public class InstanceHealthReader {

    private static final Logger log = LoggerFactory.getLogger(InstanceHealthReader.class);

    /** @param releases null, like any other line, when it could not be read */
    public record InstanceHealth(String version, Releases releases, Integer accounts, Covers covers,
                                 List<Source> sources) {
    }

    /** The last pass, whoever started it; both fields are null when there never was one. */
    public record Releases(boolean scheduled, Instant finishedAt, ReleaseRefreshRun.Outcome outcome) {
    }

    /** @param bytes null when no folder can keep the covers */
    public record Covers(Long bytes) {
    }

    /** @param problem null when nothing wrong is known */
    public record Source(String name, Problem problem) {
    }

    private final String version;
    private final ReleaseRefreshService releases;
    private final AppUserRepository accounts;
    private final CoverImageStore covers;
    private final List<CategorySources> universes;
    private final GeminiClient gemini;

    public InstanceHealthReader(@Value("${iozycore.version:dev}") String version, ReleaseRefreshService releases,
                                AppUserRepository accounts, CoverImageStore covers, List<CategorySources> universes,
                                GeminiClient gemini) {
        this.version = version;
        this.releases = releases;
        this.accounts = accounts;
        this.covers = covers;
        this.universes = universes;
        this.gemini = gemini;
    }

    public InstanceHealth read() {
        return new InstanceHealth(version,
                line("releases", this::releases),
                line("accounts", () -> accounts.lister().size()),
                line("covers", this::covers),
                line("sources", this::sources));
    }

    private static <T> T line(String name, Callable<T> reading) {
        try {
            return reading.call();
        } catch (Exception e) {
            log.warn("Instance health: the line {} cannot be read", name, e);
            return null;
        }
    }

    private Releases releases() {
        ReleaseRefreshRun last = releases.lastRun().orElse(null);
        // The error text of the run stays here: it can quote the address of a provider.
        return new Releases(releases.isScheduled(), last == null ? null : last.finishedAt(),
                last == null ? null : last.outcome());
    }

    private Covers covers() throws Exception {
        OptionalLong bytes = covers.keptBytes();
        return new Covers(bytes.isPresent() ? bytes.getAsLong() : null);
    }

    private List<Source> sources() {
        List<Source> lines = new ArrayList<>();
        for (CategorySources universe : universes) {
            Map<MetadataSource, Problem> problems = universe.problems();
            Set<MetadataSource> all = new LinkedHashSet<>(universe.sources());
            all.addAll(problems.keySet());
            all.forEach(source -> lines.add(new Source(source.label(), problems.get(source))));
        }
        lines.add(new Source("Gemini", gemini.isConfigured() ? null : Problem.KEY_MISSING));
        return lines;
    }
}
