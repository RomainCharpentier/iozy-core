package com.iozycore.integration.http;

import com.iozycore.core.application.QuickAddService;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.domain.ownership.OwnershipCondition;
import com.iozycore.core.domain.reminder.ReminderDevices;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** The release reminder of one browser: on, off, told once a day, and a key that never changes. */
class ReminderHttpContractTest extends HttpContractTestBase {

    @Autowired
    private QuickAddService quickAddService;
    @Autowired
    private ReminderDevices devices;

    private void set(String endpoint, boolean on, int expected) throws Exception {
        mockMvc.perform(put("/api/reminders/device").contentType(MediaType.APPLICATION_JSON)
                .content("{\"endpoint\":\"" + endpoint + "\",\"on\":" + on + "}")).andExpect(status().is(expected));
    }

    private void expectStatus(String endpoint, boolean on) throws Exception {
        mockMvc.perform(post("/api/reminders/device/status").contentType(MediaType.APPLICATION_JSON)
                .content("{\"endpoint\":\"" + endpoint + "\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.on").value(on));
    }

    @Test
    void a_browser_turns_it_on_then_off_and_is_told_once_a_day() throws Exception {
        String phone = "https://updates.push.services.mozilla.com/wpush/v2/" + UUID.randomUUID();
        LocalDate day = LocalDate.of(2026, 12, 4);
        expectStatus(phone, false);

        set(phone, true, 204);
        set(phone, true, 204);
        expectStatus(phone, true);
        assertThat(devices.waiting(day)).extracting(ReminderDevices.Device::endpoint).containsOnlyOnce(phone);
        devices.markSent(phone, day);
        assertThat(devices.waiting(day)).extracting(ReminderDevices.Device::endpoint).doesNotContain(phone);
        assertThat(devices.waiting(day.plusDays(1))).extracting(ReminderDevices.Device::endpoint).contains(phone);

        set(phone, false, 204);
        expectStatus(phone, false);
    }

    @Test
    void an_address_that_is_not_a_push_service_is_refused() throws Exception {
        set("https://example.test/hook", true, 400);
        set("", true, 400);
    }

    @Test
    void the_key_is_drawn_once() throws Exception {
        String first = mockMvc.perform(get("/api/reminders/key")).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        String second = mockMvc.perform(get("/api/reminders/key")).andReturn().getResponse().getContentAsString();
        assertThat(objectMapper.readTree(first).get("publicKey").asString()).hasSize(87);
        assertThat(second).isEqualTo(first).doesNotContain("private");
    }

    @Test
    void a_work_already_owned_is_not_announced() throws Exception {
        quickAddService.addNewEntityWithOwnership(EntityTypeFixtures.BOARD_GAME.id(), "Ark Nova " + UUID.randomUUID(),
                OwnershipCondition.NEW, Map.of("releaseDate", LocalDate.now().toString()));
        mockMvc.perform(get("/api/reminders/today")).andExpect(status().isNoContent());
    }
}
