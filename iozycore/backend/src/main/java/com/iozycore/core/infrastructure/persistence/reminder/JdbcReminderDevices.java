package com.iozycore.core.infrastructure.persistence.reminder;

import com.iozycore.core.domain.reminder.ReminderDevices;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/** Native SQL: the owner is named in each query, @TenantId does not apply here. */
@Repository
@RequiredArgsConstructor
public class JdbcReminderDevices implements ReminderDevices {

    private final JdbcTemplate jdbc;

    @Override
    public boolean isOn(UUID ownerId, String endpoint) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM release_reminder WHERE owner_id = ? AND endpoint = ?)",
                Boolean.class, ownerId, endpoint));
    }

    @Override
    public void add(UUID ownerId, String endpoint) {
        jdbc.update("INSERT INTO release_reminder (endpoint, owner_id) VALUES (?, ?) "
                + "ON CONFLICT (endpoint) DO UPDATE SET owner_id = excluded.owner_id", endpoint, ownerId);
    }

    @Override
    public void remove(UUID ownerId, String endpoint) {
        jdbc.update("DELETE FROM release_reminder WHERE owner_id = ? AND endpoint = ?", ownerId, endpoint);
    }

    @Override
    public List<Device> waiting(LocalDate day) {
        return jdbc.query("SELECT owner_id, endpoint FROM release_reminder WHERE last_sent IS NULL OR last_sent < ? "
                        + "ORDER BY owner_id, endpoint",
                (row, n) -> new Device(row.getObject("owner_id", UUID.class), row.getString("endpoint")), day);
    }

    @Override
    public void markSent(String endpoint, LocalDate day) {
        jdbc.update("UPDATE release_reminder SET last_sent = ? WHERE endpoint = ?", day, endpoint);
    }
}
