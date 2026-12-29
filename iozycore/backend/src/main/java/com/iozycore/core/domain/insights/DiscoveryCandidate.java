package com.iozycore.core.domain.insights;

import java.util.Map;

/**
 * A work the account may like, found without any language model. The reason
 * always names the owned work that led to it; the attributes are those of the source.
 */
public record DiscoveryCandidate(String title, String imageUrl, String reason, Map<String, Object> attributes) {
}
