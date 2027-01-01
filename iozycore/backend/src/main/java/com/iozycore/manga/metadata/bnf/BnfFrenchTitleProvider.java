package com.iozycore.manga.metadata.bnf;

import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.manga.metadata.FrenchTitleMatch;
import com.iozycore.manga.metadata.FrenchTitleProvider;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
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
@Slf4j
class BnfFrenchTitleProvider implements FrenchTitleProvider {

    private final BnfVolumeSearchProvider bnf;

    @Override
    public boolean supports(EntityType entityType) {
        return bnf.supports(entityType);
    }

    @Override
    public Optional<FrenchTitleMatch> findFrenchTitle(String query, String author, List<String> excludedTitleFragments) {
        if (query == null || query.isBlank() || author == null || author.isBlank()) {
            return Optional.empty();
        }
        try {
            return bnf.frenchTitleOf(query, author).map(FrenchTitleMatch::seriesMatched);
        } catch (Exception e) {
            log.warn("No French title from the BnF for '{}': {}", query, e.getMessage());
            return Optional.empty();
        }
    }
}
