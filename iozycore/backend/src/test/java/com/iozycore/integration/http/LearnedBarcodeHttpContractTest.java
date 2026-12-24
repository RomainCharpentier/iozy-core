package com.iozycore.integration.http;

import com.iozycore.core.domain.catalog.Entity;
import com.iozycore.core.domain.catalog.EntityRepository;
import com.iozycore.core.domain.catalog.EntityType;
import com.iozycore.core.domain.catalog.EntityTypeRepository;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.ResultActions;

import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static com.iozycore.integration.http.FakeMetadataProviders.UNIVERS_DE_TEST;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** A code one account taught is known by all of them, before any source. No ISBN here: it would ask real sources. */
@Import(FakeMetadataProviders.class)
class LearnedBarcodeHttpContractTest extends HttpContractTestBase {

    private static final String CODE = "4006381333931";

    @Autowired private EntityTypeRepository types;
    @Autowired private EntityRepository works;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private EntityManager entityManager;

    private EntityType games;
    private EntityType sourced;
    private Entity hades;
    private Entity celeste;

    @BeforeEach
    void twoGames() {
        games = type("ZZGAMES");
        sourced = type(UNIVERS_DE_TEST);
        hades = Entity.create(games.id(), "Hades " + UUID.randomUUID());
        hades.addVariant("Tome 2", Map.of("volumeNumber", 2, "edition", "Collector"));
        works.save(hades);
        celeste = works.save(Entity.create(games.id(), "Celeste " + UUID.randomUUID()));
        entityManager.flush();
    }

    private EntityType type(String code) {
        return types.findByCode(code).orElseGet(() -> types.save(EntityType.create(code, code, Set.of("READ"), Set.of())));
    }

    private ResultActions learn(String code, Object workId, Object variantId) throws Exception {
        String variant = variantId == null ? "null" : "\"" + variantId + "\"";
        return mockMvc.perform(put("/api/metadata/barcodes/" + code).contentType("application/json")
                .content("{\"entityId\":\"" + workId + "\",\"variantId\":" + variant + "}"));
    }

    @Test
    void a_learned_code_answers_every_account_before_the_sources_and_can_be_corrected() throws Exception {
        learn(CODE, hades.id(), null).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/metadata/lookup-barcode").with(user(IDENTITE_ADMIN))
                        .param("entityTypeId", sourced.id().toString()).param("barcode", CODE).param("anyCategory", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.source").value("LEARNED"))
                .andExpect(jsonPath("$.externalId").value(hades.id().toString()))
                .andExpect(jsonPath("$.title").value(hades.title()));
        // The caller that asks for one category never gets a work of another one.
        mockMvc.perform(get("/api/metadata/lookup-barcode")
                        .param("entityTypeId", sourced.id().toString()).param("barcode", CODE))
                .andExpect(jsonPath("$.source").value("SOURCE_DE_TEST"));

        learn(CODE, celeste.id(), null).andExpect(status().isNoContent());
        mockMvc.perform(get("/api/metadata/lookup-barcode")
                        .param("entityTypeId", games.id().toString()).param("barcode", CODE))
                .andExpect(jsonPath("$.title").value(celeste.title()));
    }

    @Test
    void a_code_can_name_one_volume_of_its_work() throws Exception {
        UUID volume = hades.variants().get(0).id();
        learn(CODE, celeste.id(), volume).andExpect(status().isNotFound());
        learn(CODE, hades.id(), volume).andExpect(status().isNoContent());

        mockMvc.perform(get("/api/metadata/lookup-barcode")
                        .param("entityTypeId", games.id().toString()).param("barcode", CODE))
                .andExpect(jsonPath("$.volume.number").value(2))
                .andExpect(jsonPath("$.volume.edition").value("Collector"));
    }

    @Test
    void refuses_a_bad_code_and_an_unknown_work() throws Exception {
        learn("4006381333932", hades.id(), null).andExpect(status().isBadRequest());
        learn(CODE, ABSENT, null).andExpect(status().isNotFound());
        mockMvc.perform(put("/api/metadata/barcodes/" + CODE).contentType("application/json").content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void the_code_follows_a_merged_work_and_goes_with_a_deleted_one() throws Exception {
        learn(CODE, hades.id(), null).andExpect(status().isNoContent());

        mockMvc.perform(post("/api/admin/works/" + celeste.id() + "/merge").with(user(IDENTITE_ADMIN))
                .contentType("application/json").content("{\"absorbedId\":\"" + hades.id() + "\"}"))
                .andExpect(status().isNoContent());
        assertThat(jdbc.queryForObject("SELECT entity_id FROM learned_barcode WHERE code = ?", UUID.class, CODE))
                .isEqualTo(celeste.id());

        jdbc.update("DELETE FROM variant WHERE entity_id = ?", celeste.id());
        jdbc.update("DELETE FROM entity WHERE id = ?", celeste.id());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM learned_barcode", Long.class)).isZero();
    }
}
