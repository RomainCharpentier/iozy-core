package com.iozycore.core.infrastructure.persistence.share;

import com.iozycore.core.domain.share.ProfileVisibility;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

/** Native SQL: the owner is named in each query, @TenantId does not apply here. */
@Repository
@RequiredArgsConstructor
public class JdbcProfileVisibility implements ProfileVisibility {

    private final JdbcTemplate jdbc;

    @Override
    public boolean isPublic(UUID ownerId) {
        Integer closed = jdbc.queryForObject("SELECT count(*) FROM private_profile WHERE owner_id = ?",
                Integer.class, ownerId);
        return closed == null || closed == 0;
    }

    @Override
    public boolean showsRatings(UUID ownerId) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM public_ratings WHERE owner_id = ?)", Boolean.class, ownerId));
    }

    @Override
    public void setShowsRatings(UUID ownerId, boolean shown) {
        if (shown) {
            jdbc.update("INSERT INTO public_ratings (owner_id) VALUES (?) ON CONFLICT (owner_id) DO NOTHING", ownerId);
        } else {
            jdbc.update("DELETE FROM public_ratings WHERE owner_id = ?", ownerId);
        }
    }

    @Override
    public boolean showsSomething(UUID ownerId) {
        return Boolean.TRUE.equals(jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM ownership WHERE owner_id = ? AND status = 'OWNED') "
                        + "OR EXISTS (SELECT 1 FROM wishlist_entry WHERE owner_id = ?) "
                        + "OR EXISTS (SELECT 1 FROM favorite_work WHERE owner_id = ?)",
                Boolean.class, ownerId, ownerId, ownerId));
    }

    @Override
    public void setPublic(UUID ownerId, boolean open) {
        if (open) {
            jdbc.update("DELETE FROM private_profile WHERE owner_id = ?", ownerId);
        } else {
            jdbc.update("INSERT INTO private_profile (owner_id) VALUES (?) ON CONFLICT (owner_id) DO NOTHING", ownerId);
        }
    }
}
