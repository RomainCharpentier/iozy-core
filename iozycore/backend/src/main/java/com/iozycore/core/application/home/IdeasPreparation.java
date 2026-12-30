package com.iozycore.core.application.home;

import com.iozycore.core.application.share.ReadOnBehalfOf;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Finds the ideas of each account before it opens the app: with games owned, they
 * take up to 40 seconds. It wakes up often and works once a day, so that a machine
 * switched off at night catches up a few minutes after its start.
 */
@Component
@Slf4j
public class IdeasPreparation {

    private final AppUserRepository accounts;
    private final ReadOnBehalfOf readOnBehalfOf;
    private final GuideService guide;
    private final boolean enabled;
    /** A busy model often answers half an hour later; more tries would use up its questions of the day. */
    static final int TRIES_A_DAY = 3;
    private final Map<UUID, Integer> tries = new HashMap<>();
    private LocalDate day;

    public IdeasPreparation(AppUserRepository accounts, ReadOnBehalfOf readOnBehalfOf, GuideService guide,
                            @Value("${iozycore.ideas.preparation.enabled:true}") boolean enabled) {
        this.accounts = accounts;
        this.readOnBehalfOf = readOnBehalfOf;
        this.guide = guide;
        this.enabled = enabled;
    }

    @Scheduled(initialDelayString = "${iozycore.ideas.preparation.initial-delay-ms:120000}",
               fixedDelayString = "${iozycore.ideas.preparation.every-ms:1800000}")
    public void scheduled() {
        if (enabled) {
            run(guide.today());
        }
    }

    void run(LocalDate today) {
        if (!today.equals(day)) {
            day = today;
            tries.clear();
        }
        List<AppUser> waiting = accounts.lister().stream()
                .filter(account -> tries.getOrDefault(account.id(), 0) < TRIES_A_DAY).toList();
        for (AppUser account : waiting) {
            tries.merge(account.id(), 1, Integer::sum);
            try {
                boolean done = readOnBehalfOf.run(account.id(), () -> guide.prepare(account.id()));
                if (done) {
                    tries.put(account.id(), TRIES_A_DAY);
                }
                log.info("Ideas of the day: {} for one account", done ? "ready" : "not complete");
            } catch (RuntimeException e) {
                // A background job must never take the application down with it.
                log.warn("Ideas of the day not prepared for one account: {}", e.getMessage());
            }
        }
    }
}
