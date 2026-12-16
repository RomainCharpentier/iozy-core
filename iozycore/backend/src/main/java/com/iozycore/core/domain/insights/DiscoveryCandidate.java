package com.iozycore.core.domain.insights;

/**
 * A work the account may like, found without any language model. The reason
 * always names the owned work that led to it.
 */
public record DiscoveryCandidate(String title, String imageUrl, String reason) {
}
