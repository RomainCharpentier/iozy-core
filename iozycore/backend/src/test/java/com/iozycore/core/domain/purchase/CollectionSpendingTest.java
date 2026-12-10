package com.iozycore.core.domain.purchase;

import com.iozycore.core.domain.ownership.Ownership;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.ownership.OwnershipStatus;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

class CollectionSpendingTest {

    private static Ownership copy(String price, OwnershipStatus status) {
        return Ownership.reconstitute(UUID.randomUUID(), UUID.randomUUID(), null, null, OwnershipCondition.NEW,
                status, LocalDate.of(2020, 1, 1), null, price == null ? null : new BigDecimal(price),
                Instant.parse("2026-11-08T10:00:00Z"));
    }

    @Test
    void sums_the_prices_of_the_copies_owned_today_and_counts_those_without_a_price_apart() {
        CollectionSpending spending = CollectionSpending.of(List.of(
                copy("7.95", OwnershipStatus.OWNED),
                copy("40.00", OwnershipStatus.OWNED),
                copy(null, OwnershipStatus.OWNED),
                // Sold or lost: no longer part of the collection.
                copy("12.50", OwnershipStatus.SOLD),
                copy("9.00", OwnershipStatus.LOST)));

        assertThat(spending.spent()).isEqualByComparingTo("47.95");
        assertThat(spending.pricedCount()).isEqualTo(2);
        assertThat(spending.unpricedCount()).isEqualTo(1);
    }

    @Test
    void says_zero_for_an_empty_collection() {
        CollectionSpending spending = CollectionSpending.of(List.of());

        assertThat(spending.spent()).isEqualByComparingTo("0");
        assertThat(spending.pricedCount()).isZero();
        assertThat(spending.unpricedCount()).isZero();
    }
}
