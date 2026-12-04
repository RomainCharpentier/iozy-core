package com.iozycore.integration.http;

import org.junit.jupiter.api.Test;

import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * <b>The state of the nightly backup, for the administrator only.</b>
 *
 * <p>It names no collection, but it says when the whole instance was last copied and
 * where the copies stand: that is about the machine, so it sits behind
 * {@code /api/admin/**} like the accounts. And where no folder is set, as here, the
 * answer says so instead of making up a date.
 */
class BackupAdminHttpContractTest extends HttpContractTestBase {

    @Test
    void an_ordinary_account_is_refused_with_403() throws Exception {
        mockMvc.perform(get("/api/admin/backup")).andExpect(status().isForbidden());
    }

    @Test
    void without_a_backup_folder_the_administrator_reads_that_none_is_set_up() throws Exception {
        mockMvc.perform(get("/api/admin/backup").with(user(IDENTITE_ADMIN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.configured").value(false))
                .andExpect(jsonPath("$.readable").value(false))
                .andExpect(jsonPath("$.lastSuccess").value(nullValue()))
                .andExpect(jsonPath("$.kept").value(0));
    }
}
