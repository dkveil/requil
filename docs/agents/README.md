# Agenci AI w Product Blueprint

Skille i instrukcje, dzięki którym agent (Claude Code, Codex i podobne) czyta projekt tanio, zmienia byty, zakłada projekty, konfiguruje widoki, pisze pluginy, mapuje kod i rozwija samo narzędzie. Wszystkie są po polsku, nazwy pól i komend jak w narzędziu.

## Co jest

Skille w formacie Agent Skills (`SKILL.md` z frontmatterem `name` i `description`, szczegóły w `reference/` i `examples/` czytane tylko w razie potrzeby) w `product-blueprint/.claude/skills/`:

| Skill | Do czego | Linie `SKILL.md` |
| --- | --- | --- |
| `blueprint-read` | czytanie projektu: `INDEX.md`, grep w `index/*.tsv` (bez `grep -P`), komendy `find`/`list`/`card`/`refs`/`path`/`subtree`/`impact`/`show`, notacja warunków, budżety, uruchomienie aplikacji | 89 |
| `blueprint-edit` | dodawanie, zmiana, przemianowanie i usuwanie bytów, `_order.yaml`, odwołania, pola wspólne, `check` i kody znalezisk | 88 |
| `blueprint-new-project` | nowy projekt (szablon, kopia, od zera), projekt rodzajów i streszczeń, rejestr, pierwszy widok, kiedy przełączniki | 77 |
| `blueprint-views` | widoki `list`, `graph`, `tree`, `doc`, `details.yaml`, `switches.yaml` na sprawdzonych przykładach | 84 |
| `blueprint-plugin` | plugin projektu: renderer, widok z kontekstem, reguły (z próbą dającą ostrzeżenie), interfejs importera, plugin czy rdzeń | 75 |
| `blueprint-map-code` | mapowanie kodu i produkcji na byty `state: built` z `evidence`, porcjami, bez zgadywania | 66 |
| `blueprint-dev` | rozwój narzędzia: warstwy, konwencje, przepisy (typ widoku, blok, komenda), bramka testów, zasada 1:1 | 67 |

Instrukcje stałe:

- `product-blueprint/AGENTS.md` (i `CLAUDE.md` z linią `@AGENTS.md`): agent rozwijający narzędzie.
- `projects/accountant-panel/AGENTS.md`, `projects/product-model/AGENTS.md`, `product-blueprint/templates/{empty,product-model}/AGENTS.md` (i `CLAUDE.md` obok): agent pracujący na danych projektu. Krótkie, bo mapę i przepisy niesie generowany `INDEX.md`. Projekt założony z szablonu dostaje je automatycznie (kopia szablonu). Projekt założony jako kopia innego projektu (UI albo `blueprint new --copy`) dostaje je z szablonu `empty`.

## Instalacja

Skille działają od razu, gdy agent pracuje w katalogu `product-blueprint/` (Claude Code czyta `.claude/skills/` projektu). Dla pracy w innym repo, np. z danymi projektów:

- Globalnie dla Claude Code: skopiuj albo podlinkuj katalogi `product-blueprint/.claude/skills/blueprint-*` do `~/.claude/skills/`.
- W repo z danymi: skopiuj albo podlinkuj je do `<repo>/.claude/skills/`.
- Dowiązanie: `ln -s <narzędzie>/.claude/skills/blueprint-read ~/.claude/skills/blueprint-read` (Linux, macOS, Git Bash z uprawnieniem do symlinków). Na Windows bez uprawnień administratora: `mklink /J %USERPROFILE%\.claude\skills\blueprint-read <narzędzie>\.claude\skills\blueprint-read` (junction).
- Inne agenty (np. Codex): skopiuj katalogi do ich katalogu skilli, jeśli go obsługują. Każdy `AGENTS.md` projektu i narzędzia wymienia ścieżki `SKILL.md`, więc agent bez obsługi skilli czyta je wprost.

Skille nie zawierają ścieżek bezwzględnych. Narzędzie wskazują względnie (trzy poziomy nad `SKILL.md`, a od projektu w paczce `../../product-blueprint`); po instalacji globalnej agent bierze ścieżkę narzędzia z `AGENTS.md` projektu albo pyta usera.

## Pliki `AGENTS.md` w projekcie a indeks

Wczytywanie projektu pomija `AGENTS.md` i `CLAUDE.md` w katalogu projektu (`SKIPPED_ROOT_FILES` w `src/server/project-fs/read-project-files.ts`), więc nie wchodzą do odcisku `sha256` w `INDEX.md`: ich zmiana nie unieważnia indeksu, a `check` nie traktuje ich jako bytów.

## Jak sprawdzono

Wszystkie komendy, ścieżki i nazwy pól w skillach sprawdzono w kodzie (`src/cli/`, `src/core/model/*.types.ts`, schematy w `src/core/schema/`, `src/core/views/`, `src/core/switches/`) i uruchomieniem na kopiach projektów w katalogu tymczasowym. Przykłady YAML (`blueprint-new-project/examples/starter/`, `blueprint-views/examples/`, `blueprint-plugin/examples/`) dają `check` z kodem 0. Dodatkowo aplikacja (serwer Vite z rejestrem w katalogu tymczasowym, Playwright) otworzyła wszystkie widoki przykładów (`list`, `graph`, `tree`, `doc`, widok z pluginu, karta `plugin`) bez błędów konsoli i bez błędu konfiguracji widoku.

### Próba 1: czytanie (`blueprint-read`) na kopii `accountant-panel`

| Krok | Znaki |
| --- | --- |
| `SKILL.md` | 6 003 |
| `INDEX.md` | 3 898 |
| "kto wskazuje na `table/account`": `card . table/account` (byty pogrupowane po relacji i rodzaju) | 1 081 |
| ten sam zakres krawędź po krawędzi: `refs . table/account --in` (strona 40 z 67) | 1 751 |
| "co zmienia `self-signup`": `impact . self-signup` | 666 |
| "ścieżka do `step/bulk-summary`": `path . step/bulk-summary` | 408 |

Razem z danych projektu 6,1 tys. znaków (`INDEX.md`, `card`, `impact`, `path`), z pełną listą krawędzi 6,7 tys. Dawniej te same trzy pytania wymagały ok. 150 plików bytów (ok. 140 tys. znaków) plus starego `INDEX.md` i `FORMAT.md`. Wniosek z próby: na pytanie "kto wskazuje" `card` odpowiada taniej niż `refs` (krawędzie do elementów listy, np. `#fields.status`, mnożą linie `refs`); skill to teraz mówi.

### Próba 2: edycja (`blueprint-edit`) na kopii `accountant-panel`

Dodano tabelę `table/invoice_export` z kluczem obcym `fk: workspace` i decyzję `decision/invoice-export-format` z `tables: [invoice_export]` i wikilinkiem w sekcji, oba id dopisane do `_order.yaml`. Przeczytane: `FORMAT.md` (3 558 znaków), `index/format/table.md` (1 212), `index/format/decision.md` (1 539), końcówki `_order.yaml`. Wynik: `check` kod 0, 0 błędów, 0 ostrzeżeń, `index --verify` kod 0, `card` pokazuje krawędzie `ref` i `link` z decyzji. Luka znaleziona próbą: lista kolumn z jednym elementem z `values: [csv, pdf]` w stylu flow przechodzi `check`, ale narzędzie zapisałoby ją w stylu blokowym (test bezstratności liczy styl). Skill opisuje teraz regułę stylu.

### Próba 3: nowy projekt (`blueprint-new-project`)

Kopia `templates/empty` do katalogu tymczasowego, `project.yaml` z nowym `id`, rodzaje `author` i `book` (`book.author: ref`, `genre: enum`, sekcje), widok `list` z filtrami, po jednym bycie. Wynik: `check` kod 0, 0 znalezisk, indeks zapisany (6 plików), streszczenia w `entities.tsv` z autorem przez odwołanie. Widok otwiera się w aplikacji bez błędów. Luka: szablon `summary` daje surową wartość `enum` (`novel`, nie `Powieść`); skill to opisuje.

## Znane luki narzędzia (stan na 2026-12-03, po poprawkach indeksu)

- `INDEX.md` zawiera ścieżkę narzędzia względem projektu (skrót `bp`): przeniesienie projektu albo narzędzia daje `index-stale` do najbliższego `check`. Gdy ścieżki nie da się policzyć (inny dysk), `INDEX.md` pisze `<narzędzie>`.
- Hierarchię liczą osobno widok `tree` (klucz `parent` albo `children` w widoku) i indeks (pole `children` albo `ref` z `parent: true` w rodzaju). Widok nie czyta jeszcze `parent: true`; oba muszą wskazywać to samo pole.
- Indeks (`core/index/walk-data.ts`) i `collectRefs` (`core/data`, używane przez UI i `buildBackrefIndex`) to dwa walkery definicji pól: indeks daje ścieżki z kluczem naturalnym, warunki elementów i osadzenia, `collectRefs` numery pozycji i bez osadzeń. Zbiory bytów wskazujących `table/account` są zgodne (test `checks-consistency`).
- Podpowiedź reszty w `card` to `refs ... --rel <relacja> --kind <rodzaj>` bez `--offset` (`refs` liczy krawędzie, karta unikalne adresy).
- Krawędzie widoku `graph` wymagają listy obiektów (`edges[].list`); pojedyncze pole `ref` ani lista samych id nie dają krawędzi.
- Wikilink w polu użytym w `summary` zostaje w opisie jako `[[rodzaj/id]]`.

Usunięte 2026-12-03: nieznana flaga CLI daje kod 1 z podpowiedzią; `INDEX.md` ma skrót `bp` ze ścieżką narzędzia, linię `uses`, legendę warunków tylko z przełącznikami i grep bez `-P`; pełne warunki (przodkowie, alternatywa osadzeń) w `entities.tsv`, `card` i `show`; kolumna `warunek` w `edges.tsv`; relacja `item` dla każdego celu z `#` i zapytania o element (`refs`/`card` z `#lista.klucz`); `ref-by-ambiguous`, `ref-loose-suspect`, brak krawędzi do nieistniejących celów; hierarchia z `parent: true`; wikilinki do elementów, w kodzie i z nieznanym aliasem (`link-alias`); wzmianki tylko z prozy; zwarty `--json` z limitem i budżetem, `--limit 0`, `find --kind` i miejsce trafienia z kluczem; ostrzeżenia `summary-short`, `summary-long`, `summary-duplicate` i filtr `|cut:N`; porównania bez locale; log błędu odświeżania w serwerze; reguły pluginu z osobnym `try` (`plugin-rule-error`, `plugin-rule-invalid`). Wcześniej: CLI ładuje `rules.ts` pluginu; filtr `|label`; "Relacje: brak"; komendy `list` i `new`.
