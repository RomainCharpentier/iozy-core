"""Builds the works shipped with the app: src/main/resources/catalogue/known-works.json.

    python build_works.py            # reads the lists next to this file and the arrival's knownWorks.json

Only facts one may copy go in: the French titles are typed in the lists, and everything else (ids, year,
authors, original title) is read on Wikidata, which is CC0. Nothing comes from IGDB, BoardGameGeek or AniList.
The comics are those of known-comics.json, built before by KnownComicsBuilder out of bd.txt and the BnF.
What needs a human eye is printed at the end.
"""
import json, pathlib, re, sys, time, unicodedata, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parents[2]
ARRIVAL = ROOT / 'web/src/pages/home/sort/knownWorks.json'
OUT = ROOT / 'backend/src/main/resources/catalogue/known-works.json'
# category: list, id key, where Wikidata keeps the id, property of the authors
KINDS = {
    'MANGA': ('manga.txt', 'malId', 'wdt:P4087', 'wdt:P50|wdt:P170'),
    'VIDEO_GAME': ('jeux-video.txt', 'igdbId', 'p:P5794/pq:P9043', 'wdt:P178'),
    'BOARD_GAME': ('jeux-de-societe.txt', 'bggId', 'wdt:P2339', 'wdt:P287'),
}
# Wikidata gives these games the id of another one (the two Phoenix Wright are swapped): nothing is read there for them.
SWAPPED = {('VIDEO_GAME', '1427'), ('VIDEO_GAME', '1428'), ('BOARD_GAME', '331106')}


def key(text):
    text = unicodedata.normalize('NFD', text.lower()).replace('œ', 'oe')
    return re.sub(r'[^\w]+', '', ''.join(c for c in text if not unicodedata.combining(c)))


def sparql(query):
    body = urllib.parse.urlencode({'query': query, 'format': 'json'}).encode()
    for wait in (0, 5, 20):
        time.sleep(wait)
        try:
            request = urllib.request.Request('https://query.wikidata.org/sparql', body, {'User-Agent': 'catalogue-builder/1.0'})
            rows = json.load(urllib.request.urlopen(request, timeout=60))['results']['bindings']
            return [{k: v['value'] for k, v in row.items()} for row in rows]
        except OSError as error:
            print('Wikidata:', error, file=sys.stderr)
    raise SystemExit('Wikidata does not answer, try again later')


def chunks(items, size):
    return [items[i:i + size] for i in range(0, len(items), size)]


def quoted(text):
    return json.dumps(text, ensure_ascii=False)


def find_ids(names, path):
    """name -> the best known work of that exact name, by the number of Wikipedias that speak of it."""
    best = {}
    for part in chunks(names, 40):
        values = ' '.join(f'({quoted(n)} {quoted(v)}@{lang})' for n in part
                          for v in {n, n.replace("'", '’')} for lang in ('en', 'fr', 'mul'))
        # Each step in the order written: left to itself, Wikidata walks through every alias it has.
        for exact, label in ((1, 'rdfs:label'), (0, 'skos:altLabel')):
            for row in sparql(f'''SELECT ?name ?id ?links WHERE {{ hint:Query hint:optimizer "None" .
                    VALUES (?name ?label) {{ {values} }} ?work {label} ?label . ?work {path} ?id .
                    ?work wikibase:sitelinks ?links }}'''):
                rank = (exact, int(row['links']))
                if rank > best.get(row['name'], ((-1, -1), None))[0]:
                    best[row['name']] = (rank, row['id'])
    return {name: found[1] for name, found in best.items()}


def facts(ids, path, authors):
    """id -> what Wikidata says of it."""
    works = {}
    for part in chunks(ids, 60):
        for row in sparql(f'''SELECT ?id (SAMPLE(?f) AS ?fr) (SAMPLE(?m) AS ?mul) (SAMPLE(?e) AS ?en) (MIN(?d) AS ?date)
                (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?by) WHERE {{ VALUES ?id {{ {' '.join(map(quoted, part))} }}
                ?work {path} ?id
                OPTIONAL {{ ?work rdfs:label ?f FILTER(lang(?f) = "fr") }} OPTIONAL {{ ?work rdfs:label ?m FILTER(lang(?m) = "mul") }}
                OPTIONAL {{ ?work rdfs:label ?e FILTER(lang(?e) = "en") }} OPTIONAL {{ ?work wdt:P577|wdt:P580|wdt:P571 ?d }}
                OPTIONAL {{ ?work {authors} ?w . ?w rdfs:label ?a FILTER(lang(?a) IN ("fr", "mul")) }} }} GROUP BY ?id'''):
            works[row['id']] = row
    return works


def english_authors(ids, path, authors):
    """id -> the authors of the works whose authors have no French label."""
    found = {}
    for part in chunks(ids, 60):
        for row in sparql(f'''SELECT ?id (GROUP_CONCAT(DISTINCT ?a; separator="|") AS ?by) WHERE {{
                VALUES ?id {{ {' '.join(map(quoted, part))} }} ?work {path} ?id . ?work {authors} ?w .
                ?w rdfs:label ?a FILTER(lang(?a) = "en") }} GROUP BY ?id'''):
            found[row['id']] = row['by']
    return found


def main():
    arrival = json.loads(ARRIVAL.read_text(encoding='utf-8'))
    out, doubts = {}, []
    for kind, (name, id_key, path, authors) in KINDS.items():
        titles = {work['attributes'][id_key]: work['title'] for work in arrival[kind]}
        asked, years, typed, also, written_by = {}, {}, set(), {}, {}
        for line in (HERE / name).read_text(encoding='utf-8').splitlines():
            if line.strip() and not line.startswith('#'):
                # "French title = name on Wikidata @year", or "= #id" for a name that two works share. Then
                # "| another name on the books" and "~ an author Wikidata does not give".
                line, _, author = line.partition(' ~ ')
                line, *names = (part.strip() for part in line.split(' | '))
                line, _, year = line.partition(' @')
                title, _, other = (part.strip() for part in line.partition(' = '))
                if other.startswith('#'):
                    titles.setdefault(other[1:], title)
                    typed.add(other[1:])
                else:
                    asked[other or title] = title
                name_or_id = other.lstrip('#') or title
                if year:
                    years[name_or_id] = year.strip()
                if names:
                    also[name_or_id] = names
                if author:
                    written_by[name_or_id] = author.strip()
        found = find_ids(list(asked), path)
        for label, title in asked.items():
            if label in found:
                titles.setdefault(found[label], title)
                for typed_facts in (years, also, written_by):
                    if label in typed_facts:
                        typed_facts[found[label]] = typed_facts[label]
            else:
                doubts.append(f'{kind}: no work named "{label}"')
        known = facts([i for i in titles if (kind, i) not in SWAPPED], path, authors)
        for work_id, by in english_authors([i for i, fact in known.items() if not fact.get('by')], path, authors).items():
            known[work_id]['by'] = by
        works = []
        for work_id, title in titles.items():
            fact = known.get(work_id, {} if work_id in typed else None)
            if fact is None:
                doubts.append(f'{kind}: {title} ({work_id}) is not on Wikidata')
                continue
            date = years.get(work_id) or (fact.get('date') or '')[:10]
            french, original = fact.get('fr') or fact.get('mul'), fact.get('en') or fact.get('mul')
            if french and key(french) != key(title):
                doubts.append(f'{kind}: "{title}" ({work_id}, {date[:4]}) is "{french}" on Wikidata')
            work = {'id': work_id, 'title': title}
            if original and key(original) != key(title):
                work['original'] = original
            if work_id in also:
                work['also'] = also[work_id]
            if date[:4].isdigit() and date > '1000':
                work['date'] = date
            if fact.get('by'):
                work['by'] = sorted(set(fact['by'].split('|')))[:3]
            if work_id in written_by and written_by[work_id] not in work.get('by', []):
                work['by'] = work.get('by', []) + [written_by[work_id]]
            works.append(work)
        out[kind] = sorted(works, key=lambda w: key(w['title']))
        print(kind, len(works), 'works,', sum('date' in w for w in works), 'dated,', sum('by' in w for w in works), 'with an author')
    comics = json.loads(OUT.with_name('known-comics.json').read_text(encoding='utf-8'))
    out['COMIC'] = sorted(({'id': i, 'title': s['title'], **({'also': s['also']} if s.get('also') else {}),
                            **({'date': s['startYear']} if s.get('startYear') else {}),
                            **({'by': s['author'].split(', ')} if s.get('author') else {})}
                           for i, s in comics.items()), key=lambda w: key(w['title']))
    print('COMIC', len(out['COMIC']), 'works')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text('{\n' + ',\n'.join(f'{json.dumps(kind)}: [\n' + ',\n'.join(
        json.dumps(work, ensure_ascii=False) for work in works) + '\n]' for kind, works in out.items()) + '\n}\n',
        encoding='utf-8', newline='\n')
    print('\n'.join(doubts))


if __name__ == '__main__':
    main()
