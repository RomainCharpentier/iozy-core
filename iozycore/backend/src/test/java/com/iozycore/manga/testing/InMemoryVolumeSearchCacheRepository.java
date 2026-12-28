package com.iozycore.manga.testing;

import com.iozycore.manga.metadata.StoredVolumeSearch;
import com.iozycore.manga.metadata.StoredVolumeSearchKey;
import com.iozycore.manga.metadata.TomeSearchService;
import com.iozycore.manga.metadata.VolumeCandidate;
import com.iozycore.manga.metadata.VolumeSearchCacheRepository;

import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** The stored volume searches, in memory: keyed by normalised title and author, like the table. */
public class InMemoryVolumeSearchCacheRepository implements VolumeSearchCacheRepository {

    private final Map<String, StoredVolumeSearch> store = new HashMap<>();

    public void store(String normalizedTitle, String normalizedAuthor, VolumeCandidate... volumes) {
        store.put(StoredVolumeSearch.key(normalizedTitle, normalizedAuthor),
                new StoredVolumeSearch(normalizedTitle, normalizedAuthor, List.of(volumes), Instant.now(),
                        TomeSearchService.CHAIN_VERSION));
    }

    @Override
    public Optional<StoredVolumeSearch> find(UUID entityTypeId, String seriesTitle, String author) {
        return Optional.ofNullable(store.get(StoredVolumeSearch.key(seriesTitle, author)));
    }

    @Override
    public void save(UUID entityTypeId, String seriesTitle, String author, List<VolumeCandidate> volumes, int chainVersion,
                     Instant fetchedAt) {
        store.put(StoredVolumeSearch.key(seriesTitle, author),
                new StoredVolumeSearch(seriesTitle, author, volumes, fetchedAt, chainVersion));
    }

    @Override
    public void delete(UUID entityTypeId, String seriesTitle, String author) {
        store.remove(StoredVolumeSearch.key(seriesTitle, author));
    }

    @Override
    public List<StoredVolumeSearch> findAllByEntityTypeIdAndSeriesTitleIn(UUID entityTypeId, Collection<String> seriesTitles) {
        return store.values().stream().filter(stored -> seriesTitles.contains(stored.seriesTitle())).toList();
    }

    @Override
    public List<StoredVolumeSearchKey> findKeysByEntityTypeId(UUID entityTypeId) {
        return store.values().stream()
                .filter(stored -> stored.chainVersion() == TomeSearchService.CHAIN_VERSION)
                .map(stored -> new StoredVolumeSearchKey(stored.seriesTitle(), stored.author(), stored.fetchedAt()))
                .toList();
    }
}
