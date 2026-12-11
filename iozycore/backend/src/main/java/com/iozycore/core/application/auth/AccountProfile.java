package com.iozycore.core.application.auth;

import com.iozycore.core.application.NotFoundException;
import com.iozycore.core.domain.user.AccountPreferences;
import com.iozycore.core.domain.user.AccountPreferencesRepository;
import com.iozycore.core.domain.user.AppUser;
import com.iozycore.core.domain.user.AppUserRepository;
import com.iozycore.core.domain.share.AccountAvatar;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * The common profile (lot 218): who you are and what you chose, for both
 * apps.
 *
 * <h2>One change, all or nothing</h2>
 * A change can name a new pseudo and some preferences at once. Everything is
 * checked before anything is written, in one transaction: a refused pseudo
 * never leaves the preferences half saved.
 *
 * <h2>The pseudo is chosen once</h2>
 * At sign-up, and never again (owner, 2026-12-11): it is the address of the
 * public page, /u/pseudo, and a link given out must keep working. A change
 * that names another pseudo is refused; naming the same one changes nothing.
 */
@Service
@RequiredArgsConstructor
public class AccountProfile {

    private final AppUserRepository accounts;
    private final AccountPreferencesRepository preferences;
    private final AccountAvatar avatars;

    static final String PSEUDO_FIXED = "Le pseudo se choisit à la création du compte et ne change plus.";

    /** The account as stored now - not as the session remembered it at sign-in. */
    public AppUser account(UUID accountId) {
        return accounts.findById(accountId).orElseThrow(() -> new NotFoundException("Ce compte n'existe plus."));
    }

    /** When the photo of an account last changed, in milliseconds; null without photo. */
    public Long avatarVersion(UUID accountId) {
        return avatars.updatedAt(accountId).map(java.time.Instant::toEpochMilli).orElse(null);
    }

    /** The preferences of the signed-in account. */
    public AccountPreferences preferences() {
        return preferences.find();
    }

    /**
     * Applies a change of the preferences it names (the others stay).
     *
     * @throws IllegalArgumentException the change names another pseudo
     */
    @Transactional
    public AppUser update(UUID accountId, String newPseudo, AccountPreferences change) {
        AppUser account = account(accountId);
        if (newPseudo != null && !newPseudo.trim().equals(account.pseudo())) {
            throw new IllegalArgumentException(PSEUDO_FIXED);
        }
        if (change != null && !change.equals(AccountPreferences.NONE)) {
            preferences.save(preferences.find().merge(change));
        }
        return account;
    }
}
