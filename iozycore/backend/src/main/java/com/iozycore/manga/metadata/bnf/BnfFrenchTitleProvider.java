package com.iozycore.manga.metadata.bnf;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.manga.metadata.FrenchSeries;
import com.iozycore.manga.metadata.FrenchTitleMatch;
import com.iozycore.manga.metadata.FrenchTitleProvider;
import lombok.RequiredArgsConstructor;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

/**
 * The French title of a manga, from the original title that the BnF writes on its records: "Kimi ni Todoke" is
 * "Sawako". Asked first: no key, no quota, and a fact where the others guess from the titles of an author.
 */
@Component
@Order(0)
@RequiredArgsConstructor
class BnfFrenchTitleProvider implements FrenchTitleProvider {

    private final BnfVolumeSearchProvider bnf;

    @Override
    public boolean supports(EntityType entityType) {
        return bnf.supports(entityType);
    }

    @Override
    public boolean knowsSeriesById() {
        return true;
    }

    @Override
    public Optional<FrenchTitleMatch> findFrenchTitle(String query, String author, List<String> excludedTitleFragments) {
        return findFrenchTitle(query, author, excludedTitleFragments, null);
    }

    @Override
    public Optional<FrenchTitleMatch> findFrenchTitle(String query, String author, List<String> excludedTitleFragments, String malId) {
        try {
            Optional<String> title = query == null || query.isBlank() || author == null || author.isBlank()
                    ? Optional.empty() : bnf.frenchTitleOf(query, author);
            if (title.isEmpty() && malId != null && !malId.isBlank()) {
                title = bnf.findSeries(malId).map(FrenchSeries::title);
            }
            return title.map(FrenchTitleMatch::seriesMatched);
        } catch (SourceUnavailableException e) {
            throw e;
        } catch (Exception e) {
            throw new SourceUnavailableException("BnF answer not readable: " + e.getMessage(), e);
        }
    }
}
