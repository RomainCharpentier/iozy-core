package com.iozycore.core.domain.shared;

import java.util.Optional;

/** One writing for a barcode, whoever gives it: a scanner, a source, a person. */
public final class Barcodes {

    /** The attribute of a work or of a volume that holds its code, in the writing of {@link #normalize}. */
    public static final String ATTRIBUTE = "barcode";

    private Barcodes() {
    }

    /**
     * An EAN-8 or EAN-13 with a right check digit; a UPC-A becomes the EAN-13 it is, and so does
     * an ISBN-10. Empty for anything else.
     */
    public static Optional<String> normalize(String barcode) {
        String code = barcode == null ? "" : barcode.replaceAll("[\\s-]", "").toUpperCase(java.util.Locale.ROOT);
        if (code.matches("[0-9]{9}[0-9X]")) {
            return isbn13(code);
        }
        if (!code.matches("[0-9]{8}|[0-9]{12,13}")) {
            return Optional.empty();
        }
        String digits = code.length() == 12 ? "0" + code : code;
        int last = digits.length() - 1;
        return checkDigit(digits.substring(0, last)) == digits.charAt(last) ? Optional.of(digits) : Optional.empty();
    }

    private static Optional<String> isbn13(String isbn10) {
        int sum = 0;
        for (int i = 0; i < 10; i++) {
            sum += (10 - i) * (isbn10.charAt(i) == 'X' ? 10 : isbn10.charAt(i) - '0');
        }
        String body = "978" + isbn10.substring(0, 9);
        return sum % 11 == 0 ? Optional.of(body + checkDigit(body)) : Optional.empty();
    }

    private static char checkDigit(String body) {
        int sum = 0;
        for (int i = 0; i < body.length(); i++) {
            // From the right: the last digit before the check digit weighs 3, the next one 1, and so on.
            sum += (body.charAt(body.length() - 1 - i) - '0') * (i % 2 == 0 ? 3 : 1);
        }
        return (char) ('0' + (10 - sum % 10) % 10);
    }
}
