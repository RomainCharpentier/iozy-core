package com.iozycore.core.application.insights;

import com.iozycore.core.domain.work.WorkCollectorStatus;
import com.iozycore.core.domain.work.WorkCollectorStatusRepository;

import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Where the collector stands with each work: the calendar drops the missing
 * releases of a work whose missing elements no longer count. The works read
 * model answers it with the status chosen or deduced (A-19.1), the same one
 * the list of what to buy reads.
 */
@FunctionalInterface
public interface CollectorIntentions {

    /** The works, among {@code workIds}, whose missing elements are not counted. */
    Set<UUID> notCollected(Set<UUID> workIds);

    /** Only the statuses chosen by hand: for a test that does not need the deduced ones. */
    static CollectorIntentions stored(WorkCollectorStatusRepository statuses) {
        return workIds -> statuses.findAll().stream()
                .filter(status -> !status.status().countsMissing())
                .map(WorkCollectorStatus::entityId)
                .filter(workIds::contains)
                .collect(Collectors.toSet());
    }
}
