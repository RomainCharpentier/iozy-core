package com.iozycore.core.domain.wishlist;

import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.assertThrows;

class WishlistEntryTest {

    // Without this guard, a body without entityId went down to Hibernate, which
    // raised its constraint violation as a 500 - SQL query included (Batch 28).
    @Test
    void an_entry_without_an_entity_is_refused_before_reaching_the_database() {
        assertThrows(IllegalArgumentException.class, () -> WishlistEntry.add(null, LocalDate.now()));
    }

}
