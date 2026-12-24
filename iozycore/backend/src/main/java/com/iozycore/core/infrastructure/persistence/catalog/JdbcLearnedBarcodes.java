package com.iozycore.core.infrastructure.persistence.catalog;

import com.iozycore.core.application.barcode.LearnedBarcodes;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

/** Shared catalogue data: these queries have no owner on purpose. */
@Repository
@RequiredArgsConstructor
public class JdbcLearnedBarcodes implements LearnedBarcodes {

    private final JdbcTemplate jdbc;

    @Override
    public Optional<Learned> find(String code) {
        return jdbc.query("SELECT entity_id, variant_id FROM learned_barcode WHERE code = ?",
                (row, i) -> new Learned(row.getObject("entity_id", UUID.class), row.getObject("variant_id", UUID.class)),
                code).stream().findFirst();
    }

    @Override
    public void save(String code, Learned learned, UUID learnedBy) {
        jdbc.update("""
                INSERT INTO learned_barcode (code, entity_id, variant_id, learned_by) VALUES (?, ?, ?, ?)
                ON CONFLICT (code) DO UPDATE SET entity_id = excluded.entity_id, variant_id = excluded.variant_id,
                                                 created_at = now(), learned_by = excluded.learned_by""",
                code, learned.entityId(), learned.variantId(), learnedBy);
    }
}
