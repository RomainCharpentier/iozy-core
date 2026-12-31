package com.iozycore.core.domain.reminder;

/**
 * Wakes a browser up. The message is empty: the browser then reads what to say
 * on its own session, so the push service of Google, Mozilla or Apple never
 * learns what somebody collects.
 */
public interface PushSender {

    enum Outcome { SENT, GONE, FAILED }

    /** The public half of the key, given to the browser that subscribes. */
    String publicKey();

    /** Whether the address is one of a known push service: the server calls nothing else. */
    boolean accepts(String endpoint);

    Outcome wake(String endpoint);
}
