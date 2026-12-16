package com.iozycore.integration;

import com.iozycore.core.application.EntityService;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/**
 * An add by hand that fails halfway leaves no page behind: the next try would find it in the
 * catalogue, and it would never be marked "to check".
 *
 * <p>Without a test transaction, so that the service commits or rolls back for real. Nothing to clean:
 * the base class of the HTTP tests would save its accounts for good here.
 */
@Transactional(propagation = Propagation.NOT_SUPPORTED)
class AddByHandTransactionTest extends PostgresIntegrationTest {

    @Autowired
    private EntityService service;

    @Autowired
    private EntityRepository works;

    @Test
    void a_volume_label_too_long_for_its_column_undoes_the_page_too() {
        UUID manga = EntityTypeFixtures.MANGA.id();
        String title = "Titre rare " + UUID.randomUUID();

        assertThatThrownBy(() -> service.quickAdd(new EntityService.QuickAdd(manga, title, OwnershipCondition.NEW,
                Map.of(), 1, "x".repeat(400), null, null, null, true))).isInstanceOf(RuntimeException.class);

        assertThat(works.findByTypeAndTitle(manga, title)).isEmpty();
    }
}
