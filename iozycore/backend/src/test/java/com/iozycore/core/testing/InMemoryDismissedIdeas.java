package com.iozycore.core.testing;

import com.iozycore.core.domain.insights.DismissedIdeas;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** In-memory double of the dismissed ideas. */
public class InMemoryDismissedIdeas implements DismissedIdeas {

    private final Map<UUID, List<String>> byOwner = new HashMap<>();

    @Override
    public List<String> of(UUID ownerId) {
        return List.copyOf(byOwner.getOrDefault(ownerId, List.of()));
    }

    @Override
    public void add(UUID ownerId, String title) {
        List<String> titles = byOwner.computeIfAbsent(ownerId, id -> new ArrayList<>());
        if (!titles.contains(title)) {
            titles.add(title);
        }
    }

    @Override
    public void remove(UUID ownerId, String title) {
        byOwner.getOrDefault(ownerId, new ArrayList<>()).remove(title);
    }
}
