package com.iozycore.custom;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import com.iozycore.core.application.insights.ReleaseSource;
import com.iozycore.core.metadata.CategorySources;
import com.iozycore.core.metadata.MetadataProvider;
import com.iozycore.core.metadata.MetadataSource;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

/**
 * Reads the collection types with what the installed universes offer for
 * each: a metadata source, a discovery source, a release source. The clients
 * use it to show only what is really wired.
 */
@Service
@RequiredArgsConstructor
public class EntityTypeCatalog {

    private final EntityTypeRepository entityTypeRepository;
    private final List<MetadataProvider> metadataProviders;
    private final List<ReleaseSource> releaseSources;
    private final List<CategorySources> categorySources;

    public record DescribedType(EntityType type, boolean hasMetadataProvider, boolean hasReleaseSource,
                                List<SourceSwitch> sources) {
    }

    /** One source of a type, and whether it is asked. */
    public record SourceSwitch(String code, String label, boolean enabled) {
    }

    public List<DescribedType> listAll() {
        return entityTypeRepository.findAll().stream().map(this::describe).toList();
    }

    public DescribedType get(UUID id) {
        return entityTypeRepository.findById(id)
                .map(this::describe)
                .orElseThrow(() -> new NotFoundException("Catégorie introuvable."));
    }

    public DescribedType describe(EntityType type) {
        return new DescribedType(type,
                metadataProviders.stream().anyMatch(provider -> provider.findsWorks() && provider.supports(type)),
                releaseSources.stream().anyMatch(source -> source.supports(type)),
                sourcesOf(type).stream().map(source -> new SourceSwitch(source.code(), source.label(), source.feeds(type)))
                        .toList());
    }

    /** What a category not created yet may tick. */
    public List<SourceSwitch> sourcesToTick() {
        return CategorySources.lent(categorySources).stream()
                .map(source -> new SourceSwitch(source.code(), source.label(), false)).toList();
    }

    private List<MetadataSource> sourcesOf(EntityType type) {
        List<MetadataSource> own = categorySources.stream().flatMap(universe -> universe.sources().stream())
                .filter(source -> source.typeCode().equals(type.code())).toList();
        return own.isEmpty() && !EntityTypeService.BUILT_IN_CODES.contains(type.code())
                ? CategorySources.lent(categorySources) : own;
    }
}
