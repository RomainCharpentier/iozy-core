package com.iozycore.core.domain.insights;

import java.util.List;
import java.util.UUID;

/**
 * One year of the collection: what came in, what was started, what was
 * preferred (see StatsService.computeYearlyRecap). Read by its account only:
 * it is shared as an image made in the browser, never through a public link.
 *
 * @param ratedCount    the works rated that year, each counted once with its last rating
 * @param averageRating of these ratings, {@code null} when there is none
 * @param works         the works that came in, the most gathered first
 * @param favorites     the best rated works, a few at most
 */
public record YearlyRecap(
        int year,
        long acquisitionsCount,
        List<TypeCount> acquisitionsByType,
        long seriesStartedCount,
        long ratedCount,
        Double averageRating,
        List<WorkCount> works,
        List<Favorite> favorites,
        List<Integer> availableYears
) {
    public record TypeCount(String entityTypeLabel, long count) {
    }

    public record WorkCount(UUID entityId, UUID entityTypeId, String title, String coverImageUrl, long count) {
    }

    public record Favorite(UUID entityId, UUID entityTypeId, String title, String coverImageUrl, int rating,
                           String comment) {
    }
}
