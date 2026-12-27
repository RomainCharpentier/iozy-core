package com.iozycore.core.domain.shared;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TexteRechercheTest {

    @Test
    void readsTheFrenchLigaturesAsTheyAreTyped() {
        assertThat(TexteRecherche.pourRecherche("ŒUVRE, Æon")).isEqualTo("oeuvre aeon");
    }

    @Test
    void keepsTheStoredKeyAsItWasWritten() {
        assertThat(TexteRecherche.normaliser("Cœur de pierre")).isEqualTo("cœur de pierre");
    }

    @Test
    void keepsTitlesOfAnyScriptApart() {
        assertThat(TexteRecherche.normaliser("進撃の巨人")).isNotEqualTo(TexteRecherche.normaliser("鋼の錬金術師"));
    }
}
