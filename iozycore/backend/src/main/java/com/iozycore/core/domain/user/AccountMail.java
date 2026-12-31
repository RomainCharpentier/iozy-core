package com.iozycore.core.domain.user;

/** The messages the application sends about an account. */
public interface AccountMail {

    /** False when no mail server is set: nothing can be sent. */
    boolean configured();

    /** @throws NotSent the mail server refused the message, or did not answer */
    void send(String to, String subject, String text);

    class NotSent extends RuntimeException {
        public NotSent(Throwable cause) {
            super("L'e-mail n'a pas pu partir. Réessaie dans quelques minutes.", cause);
        }
    }
}
