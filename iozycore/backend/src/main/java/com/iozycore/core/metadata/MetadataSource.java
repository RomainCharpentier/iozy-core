package com.iozycore.core.metadata;

import com.iozycore.core.domain.catalog.EntityType;

/**
 * An outside source of one category, as the administrator sees it: each one
 * can be switched off (see {@link EntityType#disabledSources}). Every call to
 * a source goes through {@link #feeds} first.
 */
public record MetadataSource(String typeCode, String code, String label) {

    /**
     * This source may be asked about this category: it covers it and is not switched off, or a category of
     * one's own ticked it.
     */
    public boolean feeds(EntityType type) {
        return typeCode.equals(type.code()) ? !type.disabledSources().contains(code) : type.enabledSources().contains(code);
    }
}
