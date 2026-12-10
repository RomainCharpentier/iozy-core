package com.iozycore.manga.testing;

import com.iozycore.manga.domain.deals.MarketPriceObservation;
import com.iozycore.manga.domain.deals.MarketPriceObservationRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/** Shared in-memory double of {@link MarketPriceObservationRepository}, for application tests without Spring. */
public class InMemoryMarketPriceObservationRepository implements MarketPriceObservationRepository {

    private final List<MarketPriceObservation> store = new ArrayList<>();

    @Override
    public MarketPriceObservation save(MarketPriceObservation observation) {
        store.add(observation);
        return observation;
    }

    @Override
    public void deleteById(UUID id) {
        store.removeIf(o -> o.id().equals(id));
    }

    @Override
    public List<MarketPriceObservation> findAll() {
        return List.copyOf(store);
    }

    @Override
    public List<MarketPriceObservation> findByEditionId(UUID mangaEditionId) {
        return store.stream().filter(o -> o.mangaEditionId().equals(mangaEditionId)).toList();
    }

    @Override
    public int countByEditionIdAllOwners(UUID mangaEditionId) {
        // In memory, there is only one owner: both questions are the same.
        return findByEditionId(mangaEditionId).size();
    }
}
