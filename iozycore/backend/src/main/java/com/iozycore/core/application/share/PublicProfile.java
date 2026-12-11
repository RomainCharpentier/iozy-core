package com.iozycore.core.application.share;

import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.domain.share.ProfileVisibility;
import com.iozycore.core.domain.user.AppUserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Optional;

/**
 * The public page of an account, at /u/pseudo (owner, 2026-12-10): public by
 * default, its owner can close it. It shows the works really owned and the
 * wishes. Since 2026-12-11 it is the only way to share: no secret link, no gift
 * list.
 */
@Service
@RequiredArgsConstructor
public class PublicProfile {

    private final AppUserRepository accounts;
    private final ProfileVisibility visibility;
    private final ReadOnBehalfOf readOnBehalfOf;
    private final SharedSpaceQuery sharedSpaceQuery;
    private final UtilisateurCourant utilisateurCourant;

    /** Empty when nobody has this pseudo, the page is closed, or it would show nothing. */
    public Optional<SharedSpace> read(String pseudo) {
        // The visitor has no account: the isolation cannot come from the session.
        // It comes from the PSEUDO, which names the owner whose data is read.
        return accounts.findByPseudo(pseudo)
                .filter(account -> visibility.isPublic(account.id()))
                .map(account -> readOnBehalfOf.run(account.id(), sharedSpaceQuery::current))
                .filter(space -> !space.collection().isEmpty() || !space.wishlist().isEmpty());
    }

    public boolean isPublic() {
        return visibility.isPublic(utilisateurCourant.proprietaire());
    }

    public void setPublic(boolean open) {
        visibility.setPublic(utilisateurCourant.proprietaire(), open);
    }
}
