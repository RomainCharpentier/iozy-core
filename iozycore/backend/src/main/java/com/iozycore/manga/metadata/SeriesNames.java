package com.iozycore.manga.metadata;

import java.util.List;

/** Every name a series is known by, in any language, and the people who write and draw it. */
public record SeriesNames(List<String> titles, List<String> authors) {
}
