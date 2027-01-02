package com.iozycore.comic.api;

import com.iozycore.comic.bnf.BnfComics;
import com.iozycore.comic.bnf.ComicAlbum;
import com.iozycore.core.metadata.SourceUnavailableException;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** Comics: the albums of a series that is not in the catalogue yet. */
@RestController
@RequestMapping("/api/comics")
@Tag(name = "Comics", description = "The albums of a series")
@RequiredArgsConstructor
public class ComicController {

    private final BnfComics comics;

    public record AlbumResponse(int number, String title, String imageUrl) {
    }

    @Operation(summary = "The albums of a series, by its record at the BnF (bnfId). 503 when the BnF does not answer.")
    @GetMapping("/albums")
    public List<AlbumResponse> albums(@RequestParam String bnfId) {
        if (!BnfComics.isId(bnfId)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'identifiant de la série n'est pas lisible.");
        }
        try {
            return answer(comics.albumsOf(bnfId));
        } catch (SourceUnavailableException e) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "La BnF ne répond pas.");
        }
    }

    @Operation(summary = "The same albums as they are known without asking the BnF: at once, and empty for a series that is not shipped.")
    @GetMapping("/albums/shipped")
    public List<AlbumResponse> shippedAlbums(@RequestParam String bnfId) {
        return answer(comics.known(bnfId).orElse(List.of()));
    }

    private static List<AlbumResponse> answer(List<ComicAlbum> albums) {
        return albums.stream().map(album -> new AlbumResponse(album.number(), album.title(), album.coverUrl())).toList();
    }
}
