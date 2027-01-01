package com.iozycore.manga.metadata.bnf;

import com.iozycore.core.metadata.SourceUnavailableException;
import com.iozycore.core.metadata.general.BnfRecords.BnfRecord;
import com.iozycore.manga.metadata.FrenchSeries;
import com.iozycore.manga.metadata.SeriesNames;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;

class BnfSeriesFinderTest {

    private static BnfRecord book(String title, String subtitle, String series, String author, String... originals) {
        return new BnfRecord("cb1", title, "", List.of(author), "Glénat", "2020", "", "fre", series, null, series.isEmpty() ? "" : "1", "", false,
                subtitle, List.of("txt"), "jpn", List.of(), false, List.of(originals));
    }

    /** Answers in turn, and keeps what was asked. An empty answer is "too many books". */
    @SafeVarargs
    private static BnfSeriesFinder answering(List<String> asked, Optional<List<BnfRecord>>... answers) {
        List<Optional<List<BnfRecord>>> left = new ArrayList<>(List.of(answers));
        return new BnfSeriesFinder(null) {
            @Override
            Optional<List<BnfRecord>> records(String query) {
                asked.add(query);
                return left.removeFirst();
            }
        };
    }

    @Test
    void a_series_is_found_among_the_books_of_its_author_by_any_of_its_names() {
        List<String> asked = new ArrayList<>();
        BnfSeriesFinder finder = answering(asked, Optional.of(List.of(
                book("Les fleurs du mal", "", "", "Shūzō Oshimi", "Haku no hana"), book("Happiness", "", "", "Shūzō Oshimi"))));

        assertThat(finder.find(new SeriesNames(List.of("Aku no Hana", "Les Fleurs du mal"), List.of("Shuuzou Oshimi"))))
                .contains(new FrenchSeries("Les fleurs du mal", "Shūzō Oshimi"));
        assertThat(asked).containsExactly("(bib.author all \"Shuuzou Oshimi\" or bib.author all \"Shuzo Oshimi\")");
    }

    @Test
    void an_author_with_too_many_books_is_asked_with_the_titles_and_one_the_bnf_writes_otherwise_by_the_titles_alone() {
        List<String> asked = new ArrayList<>();
        BnfSeriesFinder finder = answering(asked, Optional.empty(), Optional.of(List.of()),
                Optional.of(List.of(book("Boy meets Maria", "", "", "Peyo"))));

        assertThat(finder.find(new SeriesNames(List.of("Boy Meets Maria"), List.of("Kosei Eguchi"))))
                .contains(new FrenchSeries("Boy meets Maria", "Peyo"));
        assertThat(asked).containsExactly("(bib.author all \"Kosei Eguchi\")",
                "(bib.title all \"Boy Meets Maria\") and (bib.author all \"Kosei Eguchi\")", "(bib.title all \"Boy Meets Maria\")");

        // One word alone is never asked without its author.
        List<String> oneWord = new ArrayList<>();
        assertThat(answering(oneWord, Optional.of(List.of())).find(new SeriesNames(List.of("Veil"), List.of("Kotteri")))).isEmpty();
        assertThat(oneWord).hasSize(1);
    }

    @Test
    void a_sequel_is_named_with_its_subtitle_and_a_number_apart_is_another_book() {
        BnfRecord sequel = book("Boruto", "two blue vortex", "", "Kishimoto");
        List<BnfRecord> boruto = new ArrayList<>(Collections.nCopies(3, book("Boruto", "Naruto next generations", "", "Kishimoto")));
        boruto.add(sequel);
        assertThat(named(boruto, "Boruto: Two Blue Vortex", true)).contains("Boruto: two blue vortex");
        // Among the books found by this title only, the first series is not seen: the subtitle stays.
        assertThat(named(List.of(sequel), "Boruto: Two Blue Vortex", false)).contains("Boruto: two blue vortex");
        assertThat(named(List.of(book("Jujutsu kaisen", "", "", "Akutami")), "Jujutsu Kaisen 0", true)).isEmpty();
        // Only one "Samidare": its subtitle is not needed to tell it apart, and some volumes do not say it.
        assertThat(named(List.of(book("Samidare", "Lucifer & the biscuit hammer", "", "Mizukami", "Hoshi no Samidare")),
                "Hoshi no Samidare", true)).contains("Samidare");
        assertThat(named(List.of(book("Vigilante", "my hero academia illegals", "", "Betten"), book("Je suis là !", "", "Vigilante", "Betten"),
                book("Condamnation", "", "Vigilante", "Betten")), "Vigilante: My Hero Academia Illegals", true)).contains("Vigilante: my hero academia illegals");
        // Nobody asked for the books of Isayama: the sequel looks alone, its known name has the subtitle.
        assertThat(named(List.of(book("L'attaque des titans", "birth of Livaï", "", "Suruga")), "L'Attaque des Titans - Birth of Livaï", true))
                .contains("L'attaque des titans: birth of Livaï");
    }

    @Test
    void authors_whose_books_are_too_long_to_list_are_asked_with_the_titles() {
        BnfSeriesFinder finder = new BnfSeriesFinder(null) {
            @Override
            Optional<List<BnfRecord>> records(String query) {
                if (!query.contains("bib.title")) {
                    throw new SourceUnavailableException("request timed out");
                }
                return Optional.of(List.of(book("Sanctuary", "", "", "Ryōichi Ikegami")));
            }
        };
        assertThat(finder.find(new SeriesNames(List.of("Sanctuary"), List.of("Ryoichi Ikegami"))))
                .contains(new FrenchSeries("Sanctuary", "Ryōichi Ikegami"));
    }

    @Test
    void the_author_of_a_series_is_the_one_who_signs_the_most_books() {
        assertThat(BnfSeriesFinder.match(List.of(book("Sanctuary", "", "", "Buronson"), book("Sanctuary", "", "", "Ryōichi Ikegami"),
                book("Sanctuary", "", "", "Ryōichi Ikegami")), List.of("Sanctuary"), true))
                .contains(new FrenchSeries("Sanctuary", "Ryōichi Ikegami"));
    }

    private static Optional<String> named(List<BnfRecord> books, String title, boolean all) {
        return BnfSeriesFinder.match(books, List.of(title), all).map(FrenchSeries::title);
    }

    @Test
    void the_same_title_is_read_under_its_spellings() {
        assertThat(Stream.of("Yuukoku no Moriarty", "Yūkoku no Moriarty", "Yukoku no moriarty").map(BnfSeriesFinder::key).distinct()).hasSize(1);
        assertThat(BnfSeriesFinder.key("Dai-3 no Gideon")).isEqualTo(BnfSeriesFinder.key("Dai3 no Gideon"));
        assertThat(BnfSeriesFinder.key("Kami-sama ga Uso wo Tsuku.")).isEqualTo(BnfSeriesFinder.key("Kamisama ga uso o tsuku"));
        assertThat(BnfSeriesFinder.same("shingekinokyojin", "shingekinokyojim")).isTrue();
        assertThat(BnfSeriesFinder.same("monster", "monstre")).isFalse();
    }
}
