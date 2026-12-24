package com.iozycore.manga.recognition.gemini;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.iozycore.manga.recognition.RecognitionResult;
import com.iozycore.manga.recognition.RecognizedBox;
import com.iozycore.manga.recognition.RecognizedItem;
import com.iozycore.core.testing.GeminiClients;
import com.iozycore.core.testing.InMemoryAiResponseCache;
import com.iozycore.core.testing.ScriptedGeminiTransport;
import com.iozycore.manga.recognition.RecognitionContext;
import com.iozycore.manga.recognition.RecognitionImage;
import com.iozycore.manga.recognition.RecognitionStatus;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * Reading the JSON returned by Gemini - without network. What matters here:
 * the frame of a book arrives as the model placed it, and its absence or
 * its malformation never costs the reading itself.
 */
class GeminiVisionRecognitionProviderTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    private static RecognizedItem seul(String json) throws Exception {
        RecognitionResult resultat = GeminiVisionRecognitionProvider.parse(JSON, json);
        assertThat(resultat.items()).hasSize(1);
        return resultat.items().get(0);
    }

    @Test
    void a_box_in_thousandths_lands_as_fractions_on_the_photo_the_model_names() throws Exception {
        RecognizedItem item = seul("""
                {"items":[{"seriesTitle":"Bleach","volumeNumber":62,"editionHint":null,"ean":null,
                  "confidence":"HIGH","evidence":"Chiffre 62 sur la tranche","sourceImages":[0,1],
                  "boxImage":1,"box_2d":[120,400,880,455]}],"unidentifiedCount":0}""");

        assertThat(item.seriesTitleRaw()).isEqualTo("Bleach");
        assertThat(item.volumeNumber()).isEqualTo(62);
        assertThat(item.boxes()).containsExactly(new RecognizedBox(1, 0.12, 0.4, 0.88, 0.455));
    }

    @Test
    void a_barcode_is_kept_only_when_its_check_digit_is_right() throws Exception {
        assertThat(ean("978-2-505-01111-8")).isEqualTo("9782505011118");
        assertThat(ean("9782505011119")).isNull();
        assertThat(ean("0306406152")).isEqualTo("0306406152");
        assertThat(ean("0306406153")).isNull();
        assertThat(ean("0-8044-2957-X")).isEqualTo("080442957X");
        assertThat(ean("97825050111")).isNull();
    }

    private static String ean(String read) throws Exception {
        return seul("{\"items\":[{\"seriesTitle\":\"Naruto\",\"ean\":\"" + read + "\"}]}").ean();
    }

    @Test
    void without_boxImage_the_box_belongs_to_the_first_photo_the_item_was_seen_on() throws Exception {
        RecognizedItem item = seul("""
                {"items":[{"seriesTitle":"Bleach","volumeNumber":62,"confidence":"HIGH",
                  "sourceImages":[2],"box_2d":[0,0,1000,1000]}],"unidentifiedCount":0}""");

        assertThat(item.boxes()).containsExactly(new RecognizedBox(2, 0, 0, 1, 1));
    }

    @Test
    void a_null_or_malformed_box_costs_nothing_but_the_box() throws Exception {
        assertThat(seul("""
                {"items":[{"seriesTitle":"Bleach","volumeNumber":62,"confidence":"HIGH",
                  "sourceImages":[0],"box_2d":null}],"unidentifiedCount":0}""").boxes()).isEmpty();
        assertThat(seul("""
                {"items":[{"seriesTitle":"Bleach","volumeNumber":62,"confidence":"HIGH",
                  "sourceImages":[0],"box_2d":[10,20,30]}],"unidentifiedCount":0}""").boxes()).isEmpty();
        assertThat(seul("""
                {"items":[{"seriesTitle":"Bleach","volumeNumber":62,"confidence":"HIGH",
                  "sourceImages":[0],"box_2d":["a","b","c","d"]}],"unidentifiedCount":0}""").boxes()).isEmpty();
        assertThat(seul("""
                {"items":[{"seriesTitle":"Bleach","volumeNumber":62,"confidence":"HIGH",
                  "sourceImages":[0],"box_2d":[500,200,500,300]}],"unidentifiedCount":0}""").boxes()).isEmpty();
    }

    @Test
    void an_item_without_a_readable_title_is_still_skipped() throws Exception {
        RecognitionResult resultat = GeminiVisionRecognitionProvider.parse(JSON, """
                {"items":[{"seriesTitle":null,"volumeNumber":3,"confidence":"LOW","box_2d":[0,0,500,500]}],
                 "unidentifiedCount":2}""");

        assertThat(resultat.items()).isEmpty();
        assertThat(resultat.unidentifiedCount()).isEqualTo(2);
    }

    private static final String READING = """
            {"items":[{"seriesTitle":"Bleach","volumeNumber":62,"confidence":"HIGH","sourceImages":[0]}],
             "unidentifiedCount":0}""";

    private static List<RecognitionImage> photos(String content) {
        return List.of(new RecognitionImage(0, "https://example.test/0.jpg",
                content.getBytes(StandardCharsets.UTF_8), "image/jpeg"));
    }

    @Test
    void the_same_photos_read_again_are_not_sent_a_second_time() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer(READING));
        UUID alice = UUID.randomUUID();
        GeminiVisionRecognitionProvider provider = new GeminiVisionRecognitionProvider(
                GeminiClients.scripted(gemini, new InMemoryAiResponseCache(), () -> alice, Clock.systemUTC()));

        RecognitionResult first = provider.recognize(photos("pile"), RecognitionContext.forManga());
        RecognitionResult second = provider.recognize(photos("pile"), RecognitionContext.forManga());

        assertThat(gemini.sends()).isEqualTo(1);
        assertThat(second.status()).isEqualTo(RecognitionStatus.OK);
        assertThat(second.items()).extracting(RecognizedItem::seriesTitleRaw).containsExactly("Bleach");
        assertThat(first.items()).hasSize(1);
    }

    @Test
    void the_reading_of_a_photo_stays_with_the_account_that_sent_it() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport().then(ScriptedGeminiTransport.answer(READING));
        InMemoryAiResponseCache cache = new InMemoryAiResponseCache();
        AtomicReference<UUID> owner = new AtomicReference<>(UUID.randomUUID());
        GeminiVisionRecognitionProvider provider = new GeminiVisionRecognitionProvider(
                GeminiClients.scripted(gemini, cache, owner::get, Clock.systemUTC()));

        provider.recognize(photos("pile"), RecognitionContext.forManga());
        owner.set(UUID.randomUUID());
        provider.recognize(photos("pile"), RecognitionContext.forManga());

        assertThat(gemini.sends()).isEqualTo(2);
        assertThat(cache.rowsOf(null)).isZero();
    }

    @Test
    void a_quota_reached_is_said_as_such_and_not_kept() {
        ScriptedGeminiTransport gemini = new ScriptedGeminiTransport()
                .then(ScriptedGeminiTransport.status(429))
                .then(ScriptedGeminiTransport.answer(READING));
        UUID alice = UUID.randomUUID();
        GeminiVisionRecognitionProvider provider = new GeminiVisionRecognitionProvider(
                GeminiClients.scripted(gemini, new InMemoryAiResponseCache(), () -> alice, Clock.systemUTC()));

        assertThat(provider.recognize(photos("pile"), RecognitionContext.forManga()).status())
                .isEqualTo(RecognitionStatus.QUOTA_EXCEEDED);
        assertThat(provider.recognize(photos("pile"), RecognitionContext.forManga()).status())
                .isEqualTo(RecognitionStatus.OK);
        assertThat(gemini.sends()).isEqualTo(2);
    }
}
