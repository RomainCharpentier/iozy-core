package com.iozycore.core.application.work;

import com.iozycore.core.application.EntityService;
import com.iozycore.core.application.auth.UtilisateurCourant;
import com.iozycore.core.domain.work.WorkRemarks;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** "Mes remarques" on a work, for the signed-in account only. */
@Service
@RequiredArgsConstructor
public class WorkRemarkService {

    static final int MAX_LENGTH = 10_000;

    private final WorkRemarks remarks;
    private final EntityService entityService;
    private final UtilisateurCourant currentUser;

    /** Empty when nothing was written. */
    public String read(UUID entityId) {
        return remarks.find(currentUser.proprietaire(), entityId).orElse("");
    }

    /** A blank text removes the remark. */
    @Transactional
    public void write(UUID entityId, String text) {
        if (text == null) {
            throw new IllegalArgumentException("Il manque le texte de la remarque.");
        }
        if (text.length() > MAX_LENGTH) {
            throw new IllegalArgumentException("Une remarque fait " + MAX_LENGTH + " caractères au maximum.");
        }
        entityService.get(entityId);
        remarks.save(currentUser.proprietaire(), entityId, text);
    }
}
