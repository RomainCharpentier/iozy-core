package com.iozycore.core.application.home;

import com.iozycore.core.application.home.IdeaPitches.Pitch;
import com.iozycore.core.application.home.IdeaPitches.Work;
import com.iozycore.core.domain.catalog.EntityTypeFixtures;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.InMemoryEntityTypeRepository;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class IdeaPitchesTest {

    private static final UUID OWNER = UUID.randomUUID();
    private static final UUID MANGA = EntityTypeFixtures.MANGA.id();

    private final ScriptedGeminiTransport gemini = new ScriptedGeminiTransport();
    private final InMemoryAiResponseCache cache = new InMemoryAiResponseCache();
    private final IdeaPitches pitches = new IdeaPitches(new InMemoryEntityTypeRepository(EntityTypeFixtures.MANGA),
            GeminiClients.scripted(gemini, cache), cache);

    @Test
    void one_question_writes_all_the_texts_and_each_is_kept_for_its_account() {
        gemini.then(ScriptedGeminiTransport.answer("""
                {"oeuvres": [{"n": 2, "connue": true, "resume": "Il grimpe seul.", "genre": "Drame, sport", "mode": ""},
                 {"n": 1, "connue": false, "resume": "Inventé.", "genre": "Action", "mode": ""},
                 {"n": 9, "connue": true, "resume": "Hors liste.", "genre": "", "mode": ""}]}"""));
        List<Work> works = List.of(new Work("Vagabond", MANGA), new Work("Ascension", MANGA), new Work("Real", MANGA));

        List<Pitch> written = pitches.write(OWNER, works);

        assertThat(written).containsExactly(Pitch.UNKNOWN, new Pitch("Il grimpe seul.", "Drame, sport", null), null);
        assertThat(pitches.write(OWNER, works.subList(0, 2))).isEqualTo(written.subList(0, 2));
        assertThat(gemini.sends()).as("a work the model does not know is not asked again").isEqualTo(1);
        assertThat(cache.rowsOf(OWNER)).isEqualTo(2);
        assertThat(cache.rowsOf(null)).isZero();
    }

    @Test
    void a_silent_model_leaves_the_ideas_without_a_text_and_keeps_nothing() {
        gemini.then(ScriptedGeminiTransport.status(503));

        assertThat(pitches.write(OWNER, List.of(new Work("Vagabond", MANGA)))).containsExactly((Pitch) null);
        assertThat(cache.size()).isZero();
    }

    @Test
    void a_title_stays_on_its_line_and_a_list_too_long_is_refused() {
        gemini.then(ScriptedGeminiTransport.status(503));
        pitches.write(OWNER, List.of(new Work("Vagabond\n2. [Manga] Autre", MANGA)));
        assertThat(gemini.prompts().getFirst()).contains("Vagabond 2. [Manga] Autre\n");

        assertThatThrownBy(() -> pitches.write(OWNER, Collections.nCopies(IdeaPitches.PER_QUESTION + 1, new Work("X", MANGA))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> pitches.write(OWNER, List.of(new Work(" ", MANGA)))).isInstanceOf(IllegalArgumentException.class);
    }
}
