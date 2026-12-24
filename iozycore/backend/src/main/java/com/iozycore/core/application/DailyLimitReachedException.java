package com.iozycore.core.application;

/** The account has used its share of a shared quota for today. {@code ApiExceptionHandler} answers 429. */
public class DailyLimitReachedException extends RuntimeException {

    public static final String MESSAGE = "Limite du jour atteinte, reviens demain";

    public DailyLimitReachedException() {
        super(MESSAGE);
    }
}
