# Indeks dla agentów: research i rekomendacje

Status: research, 2026-12-02. Dotyczy warstwy dla agentów z rozdziału 9 specu (`docs/specs/product-blueprint-spec.md`) i przyszłego serwera MCP nad tym samym rdzeniem. Dokument nie zmienia kodu. Pomiary dotyczą projektu `projects/accountant-panel/` w stanie z 2026-12-02.

Oznaczenia: **[źródło]** to fakt z podanego źródła, **[pomiar]** to liczba policzona na naszych plikach, **[wniosek]** to moja interpretacja. Tokeny liczę jako znaki / 3,5 (przybliżenie dla polskiego tekstu z YAML; prawdziwy tokenizer da inne liczby, a polskie znaki diakrytyczne zwykle podnoszą koszt, więc liczby są raczej dolną granicą).

## 1. Streszczenie

1. **Dzisiejsza orientacja kosztuje 1/3 całego korpusu.** [pomiar] `INDEX.md` (8,3 tys. tokenów) + `FORMAT.md` (9,5 tys.) to 17,8 tys. tokenów, a wszystkie 234 pliki bytów to 51,7 tys. Konsekwencja: plik wejściowy musi być mapą rzędu 1 tys. tokenów, a szczegóły (spis bytów, format rodzaju) mają być czytane wybiórczo.
2. **Pytania o powiązania są dziś drogie albo zawodne.** [pomiar] "Kto wskazuje na `account`" to 95 linii grepa (3,0 tys. tokenów) pomieszanych z prozą albo 46 plików (20,8 tys.). Konsekwencja: generowana lista krawędzi `index/edges.tsv`, w której jeden grep daje 41 trafnych linii (około 640 tokenów).
3. **Wpływ przełącznika jest dziś praktycznie niedostępny dla agenta.** [pomiar] Rdzeń liczy go w `switchImpact` (169 tokenów dla `self-signup`), ale agent bez UI musi złożyć go sam z około 18 plików i `switches.yaml` (około 4,9 tys. tokenów) i nie odtworzy dziedziczenia warunku na poddrzewo. Konsekwencja: komenda `blueprint impact` i generowany `index/impact.tsv`.
4. **Hierarchia wymaga dziś wędrówki plik po pliku.** [pomiar] Gałąź do `bulk-summary` ma 7 poziomów: 6 kolejnych grepów albo 13,7 tys. tokenów wszystkich kroków. Konsekwencja: `index/tree.tsv` z kolumną przodków (1 grep, 28 tokenów).
5. **Tabela Markdown w spisie marnuje tokeny.** [pomiar] Linki `[id](entities/...)` to 31% `INDEX.md`, kolumna `stan` jest pusta w 234 z 234 wierszy. TSV z tą samą treścią ma 5,3 tys. zamiast 8,0 tys. tokenów. Konsekwencja: spisy maszynowe jako TSV, Markdown tylko dla mapy czytanej w całości.
6. **Pomiary formatów nie dają jednego zwycięzcy.** [źródło] W testach wyszukiwania pola w długiej tabeli CSV i tabela Markdown przegrywają z formatami "klucz: wartość", a dla danych zagnieżdżonych YAML wygrywa z JSON i XML; różnice zależą od modelu. Konsekwencja: TSV tam, gdzie agent szuka grepem po stałym identyfikatorze (wiersz jest samoopisowy), YAML lub "klucz: wartość" tam, gdzie agent czyta rekord (karta bytu).
7. **Wzorzec branży to mała mapa + wyszukiwanie na żądanie, nie wektorowy RAG.** [źródło] Anthropic opisuje "just-in-time" z lekkimi identyfikatorami i hybrydę Claude Code (CLAUDE.md z góry, glob/grep w trakcie); Agent Skills ładują metadane, potem treść, potem pliki dodatkowe. Konsekwencja: trzy poziomy: `INDEX.md` -> `index/*.tsv` i grep -> plik bytu albo karta z CLI.
8. **Relacje wyliczane, nie pisane ręcznie.** [źródło] Backstage trzyma relacje jako pole tylko do odczytu, którego pliki źródłowe nie powinny zawierać. Konsekwencja: odwołania wsteczne liczymy do `index/`, nigdy nie dopisujemy ich do plików bytów (spec rozdziela treść od plików generowanych).
9. **Adres musi zawierać rodzaj.** [pomiar] 10 id powtarza się między rodzajami (`auth` jest wyborem, torem i systemem). Konsekwencja: jedyny adres w indeksie i komendach to `rodzaj/id`, opcjonalnie `#ścieżka`, a między projektami `alias:rodzaj/id`.
10. **Część odwołań nie jest dziś typowana.** [pomiar] 20 przejść w drzewie kroków wskazuje kotwicę zwykłym stringiem (`ref: landing`), 95 wpisów migracji wskazuje `tabela.kolumna` stringiem. Konsekwencja: te odwołania znikną z grafu, dopóki rodzaj nie zadeklaruje ich jako odwołań (proponuję typ `ref` z kotwicą i `item`).
11. **Niepodlinkowane wzmianki są głośne.** [pomiar] W prozie jest 272 wzmianek id innych bytów w 81 bytach, ale 69% to id będące zwykłymi słowami (`panel` 52 razy, `plan` 13, `legacy` 12). Konsekwencja: wzmianki tylko dla id złożonych (z `-`, `_`, `.`) lub aliasów, jako osobna, oznaczona relacja `mention`; wikilinki `[[rodzaj/id]]` jako opcja, nie migracja.
12. **Streszczenia są niejednoznaczne lub puste.** [pomiar] 20 bytów ma puste streszczenie (przejścia `ref-*`), streszczenie kroku to sam tytuł bez toru i rodzaju węzła. Konsekwencja: reguły i lint streszczeń, szablony z wariantami (szablony już to wspierają).
13. **Świeżość trzeba sprawdzać maszynowo.** [wniosek] Pliki indeksu są duplikatem danych, więc muszą mieć skrót źródeł i bramkę w `check`. Konsekwencja: linia `źródło: sha256:...` w `INDEX.md`, `blueprint index --verify` z kodem wyjścia 1, uruchamiane w CI i przez serwer po zapisie.
14. **Wyjście komend musi mieć limity od pierwszego dnia.** [źródło] Claude Code ostrzega przy wyniku MCP powyżej 10 tys. tokenów i domyślnie tnie na 25 tys.; Anthropic zaleca tryb zwięzły i szczegółowy, stronicowanie i rozsądne domyślne limity. Konsekwencja: `--limit` (domyślnie 30), `--budget` w znakach, stopka "pokazano N z M", tryb `--brief`.
15. **Mały korpus zmienia priorytety.** [źródło + pomiar] Anthropic pisze, że bazę wiedzy poniżej 200 tys. tokenów można po prostu włożyć do promptu; nasz projekt ma 52 tys. Konsekwencja: indeks ma zmniejszać koszt powtarzalnych pytań i przygotować skalę, a nie zastępować czytanie plików; zawsze musi istnieć ścieżka "przeczytaj plik bytu".

## 2. Pomiary stanu obecnego (`accountant-panel`)

Skrypty pomiarowe działały na kopii plików, nic w projekcie nie zmieniły. Bajty to rozmiar pliku na dysku, tokeny to znaki / 3,5.

### 2.1 Pliki dla agentów i suma bytów

| Plik | Bajty | Tokeny | Uwagi |
| --- | --- | --- | --- |
| `INDEX.md` | 29 507 | 8 292 | 304 linie, 234 wiersze tabel; linki 2,6 tys. tokenów (31%); kolumna `stan` pusta wszędzie; 20 pustych opisów |
| `FORMAT.md` | 33 813 | 9 505 | sekcja `migration` to 14,6 tys. znaków (44%), głównie przykład |
| `switches.yaml` | 3 105 | 872 | potrzebny do zrozumienia nakładek |
| 234 pliki bytów | 184 912 | 51 726 | 181 040 znaków |
| orientacja dziś (`INDEX.md` + `FORMAT.md`) | 63 320 | 17 797 | 34% całego korpusu bytów |

Drugi projekt, `product-model`: 36 bytów, 8 264 bajty; `INDEX.md` 1,4 tys. tokenów, `FORMAT.md` 2,5 tys.

### 2.2 Pliki bytów per rodzaj

| Rodzaj | Liczba | Suma bajtów | Mediana tokenów | Maksimum tokenów (plik) |
| --- | --- | --- | --- | --- |
| choice | 4 | 143 | 10 | 12 (`office-access`) |
| contract | 25 | 7 120 | 80 | 103 (`post-users-send-emails-users-refresh-cache`) |
| decision | 16 | 12 646 | 207 | 273 (`transition-source`) |
| default-change | 2 | 189 | 27 | 39 (`rev-3`) |
| external | 1 | 354 | 100 | 100 (`backoffice-app-js`) |
| feature | 39 | 49 870 | 298 | 1 155 (`self-signup`) |
| lane | 10 | 710 | 20 | 23 (`legacy`) |
| migration | 1 | 13 316 | 3 748 | 3 748 (`plan`) |
| migration-table | 24 | 41 322 | 287 | 3 047 (`legacy-accountants`) |
| note | 1 | 1 300 | 359 | 359 (`rules`) |
| step | 90 | 48 898 | 139 | 627 (`start`) |
| system | 11 | 612 | 12 | 24 (`ar`) |
| table | 10 | 8 432 | 218 | 436 (`workspace_client`) |

### 2.3 Graf i proza

| Miara | Wartość |
| --- | --- |
| krawędzie z pól typowanych (ref, children, klucze map, embed, item, warunki) | 783 (ref 475, child 134, when 102, unless 15, key 28, embed 15, item 14) |
| id powtórzone w kilku rodzajach | 10 (m.in. `auth`, `materials`, `start-screen`, `legacy`, `mail`, `pay`) |
| odwołania nietypowane | 20 przejść `ref: <kotwica>`, 95 celów `tabela.kolumna` w migracji |
| wzmianki id w prozie | 272 w 81 bytach; 189 (69%) to id-słowa, 83 to id złożone |

### 2.4 Koszt trzech pytań dzisiejszą metodą

| Pytanie | Najtańsza ścieżka dziś | Ścieżka pewna dziś | Problem |
| --- | --- | --- | --- |
| (a) które byty odwołują się do tabeli `account` | `grep -w account` w `entities/`: 95 linii, 3,0 tys. tokenów, 1 wywołanie | 46 plików, 20,8 tys. tokenów, plus `FORMAT.md` (9,5 tys.), żeby wiedzieć, które pola są odwołaniami | z 95 linii 41 to odwołania typowane; reszta to proza i stringi; klucze map (`  account:`) nie mają kontekstu w linii |
| (b) co zmienia funkcja `self-signup` | `grep self-signup`: 7 plików, 2,5 tys. tokenów | około 18 plików i 4,9 tys. tokenów: plik funkcji 1 155, `switches.yaml` 872, poddrzewo `signup-form` (9 kroków) 993, tabele `account`, `workspace`, `account_consent` 693, 4 decyzje 947, `listing-after-verification` 204 | grep nie znajdzie 8 kroków, które dziedziczą warunek po rodzicu; reguły nakładek trzeba odtworzyć z `switches.yaml`; wynik silnika (169 tokenów) jest dostępny tylko w UI |
| (c) gałąź od korzenia do `bulk-summary` | 6 kolejnych grepów `- <id>` + 7 plików, 1,3 tys. tokenów, 13 wywołań | wszystkie 90 kroków, 13,7 tys. tokenów | `INDEX.md` nie pokazuje hierarchii; rodzic jest zapisany tylko u rodzica (`kids`) |

Ścieżka: `login-form > login-verify > login-2fa > login-gate > panel-shell > clients-list > bulk-summary`.

## 3. Przegląd wzorców

### 3.1 Mapy dla agentów: llms.txt, AGENTS.md, CLAUDE.md

- **Co to jest.** [źródło] `llms.txt` (Jeremy Howard, 3 września 2024) to plik Markdown z wymaganym H1, opcjonalnym streszczeniem w cytacie i sekcjami H2 z listami linków z krótkim opisem; może leżeć w dowolnej ścieżce i obejmuje strony pod nią ([llmstxt.org](https://llmstxt.org/)). Sama specyfikacja nie definiuje `llms-full.txt`; ten wariant (cała dokumentacja w jednym pliku) przypisuje sobie Mintlify we współpracy z Anthropic ([Mintlify](https://www.mintlify.com/blog/the-value-of-llms-txt-hype-or-real)). Nie potwierdziłem, że `llms-full.txt` wszedł do oficjalnej propozycji.
- [źródło] `AGENTS.md` to "README dla agentów", zwykły Markdown bez wymaganych pól; najbliższy plik w drzewie katalogów wygrywa; strona podaje ponad 60 tys. projektów i opiekę Agentic AI Foundation przy Linux Foundation ([agents.md](https://agents.md/)).
- [źródło] Claude Code ładuje `CLAUDE.md` z katalogów nadrzędnych na starcie, a z podkatalogów na żądanie; zaleca poniżej 200 linii na plik, bo dłuższe pliki "zużywają więcej kontekstu i obniżają przestrzeganie"; importy `@ścieżka` nie zmniejszają kosztu, bo ładują się razem z plikiem ([Claude Code memory](https://code.claude.com/docs/en/memory)).
- **Bierzemy.** [wniosek] `INDEX.md` jako mapa w stylu `llms.txt`: tytuł, jedno zdanie o projekcie, lista rodzajów z liczbą i linkiem do sekcji spisu, przepisy na typowe pytania. Cel: poniżej 200 linii i około 1 tys. tokenów. Linki tylko na poziomie rodzaju, nie bytu.
- **Nie bierzemy.** Odpowiednika `llms-full.txt` (całość w jednym pliku): mamy `export`, a pełny zrzut to 52 tys. tokenów, czyli dokładnie to, czego indeks ma unikać. Nie generujemy też `AGENTS.md` per katalog rodzaju: rodzaje opisuje `FORMAT.md`, a rozproszone pliki instrukcji trudno utrzymać spójne.

### 3.2 Progresywne ujawnianie i inżynieria kontekstu (Anthropic)

- [źródło] Agent Skills: na starcie agent zna tylko `name` i `description` każdej umiejętności, czyta `SKILL.md`, gdy umiejętność wydaje się potrzebna, a pliki dodatkowe dopiero wtedy, gdy są potrzebne; skrypty mogą działać bez wczytywania ich do kontekstu; zbyt duży `SKILL.md` należy dzielić na pliki ([Anthropic, 16.10.2025](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)).
- [źródło] Inżynieria kontekstu: "context rot" i "budżet uwagi"; agent trzyma lekkie identyfikatory (ścieżki plików, zapisane zapytania, linki) i pobiera dane w trakcie; Claude Code łączy `CLAUDE.md` wczytany z góry z glob/grep na żądanie; hierarchia folderów i konwencje nazw są sygnałem; podagenci zwracają skrót rzędu 1-2 tys. tokenów; narzędzia mają zwracać informacje oszczędne w tokenach ([Anthropic, 29.09.2025](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)).
- [źródło] Chroma (18 modeli): skuteczność spada wraz z długością wejścia nawet w prostych zadaniach, jeden dystraktor już szkodzi, a w LongMemEval skupione wejście (około 300 tokenów) dawało znacząco lepsze wyniki niż pełne (około 113 tys.) ([Chroma, 14.07.2025](https://www.trychroma.com/research/context-rot)). Wcześniej "Lost in the Middle" pokazało, że informacja w środku długiego kontekstu jest wykorzystywana gorzej niż na początku i końcu ([Liu i in., TACL 2023](https://arxiv.org/abs/2307.03172)).
- **Bierzemy.** [wniosek] Trzy poziomy: (1) `INDEX.md` czytany zawsze, (2) `index/*.tsv` przeszukiwane grepem i `format/<rodzaj>.md` czytany przy edycji danego rodzaju, (3) plik bytu albo karta z CLI. Nazwy plików i kolumn same mówią, co zawierają. Dystraktory są realnym kosztem, więc grep po prozie (dzisiejsza metoda) to nie tylko tokeny, ale i ryzyko błędnej odpowiedzi.
- **Nie bierzemy.** Kompaktowania i notatek agenta: to sprawa harnessu, nie narzędzia.

### 3.3 Mapy kodu: Aider, ctags, LSIF/SCIP

- [źródło] Aider wysyła z każdym poleceniem "mapę repozytorium": listę plików z kluczowymi symbolami i ich sygnaturami, wybraną algorytmem rankingu na grafie (pliki to węzły, zależności to krawędzie) tak, by zmieścić się w budżecie `--map-tokens` (domyślnie 1 tys. tokenów), rozszerzaną, gdy w rozmowie nie ma plików ([Aider repo map](https://aider.chat/docs/repomap.html)); symbole wyciąga tree-sitter, wcześniej ctags ([Aider, 22.10.2023](https://aider.chat/2023/10/22/repomap.html)).
- [źródło] Plik `tags` ctags: jedna linia na symbol, pola oddzielone dokładnie jedną tabulacją (nazwa, plik, adres, pola rozszerzeń `klucz:wartość`), plik posortowany po nazwie, żeby działało wyszukiwanie binarne ([tags(5)](https://docs.ctags.io/en/latest/man/tags.5.html)).
- [źródło] SCIP zastąpił LSIF między innymi dlatego, że używa czytelnych identyfikatorów symboli zamiast nieprzezroczystych numerów, ma schemat Protobuf i jest mniejszy (LSIF średnio 4x większy po kompresji gzip); globalne numery LSIF utrudniały indeksowanie przyrostowe ([Sourcegraph, 8.06.2022](https://sourcegraph.com/blog/announcing-scip)).
- **Bierzemy.** [wniosek] Format "jedna linia, tabulatory, posortowane, stabilny identyfikator na początku" (ctags) dla `index/*.tsv`. Czytelne adresy `rodzaj/id` zamiast numerów (lekcja SCIP; to samo zaleca Anthropic: zamiast UUID zwracać identyfikatory znaczące, [Anthropic, 11.09.2025](https://www.anthropic.com/engineering/writing-tools-for-agents)). Budżet tokenów jako parametr komend (Aider).
- **Nie bierzemy.** Rankingu PageRank w mapie startowej: przy 234 bytach i 13 rodzajach mapa rodzajów mieści się w budżecie bez rankingu. Ranking (np. liczba odwołań przychodzących) może posłużyć do sortowania wyników `find`, gdy projekty urosną.

### 3.4 Grep zamiast wektorowego RAG (Claude Code, Cursor)

- [źródło, pośrednie] Boris Cherny mówił w podcaście Latent Space (maj 2025), że Claude Code zaczynał od lokalnego indeksu wektorowego, a przeszedł na glob i grep, bo "po prostu działało lepiej" (według relacji raczej wewnętrzne wrażenia niż twarde benchmarki) i bo omija krok indeksowania oraz ryzyka bezpieczeństwa, kosztem opóźnienia i tokenów ([The Pragmatic Engineer](https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny), [OfficeChai](https://officechai.com/ai/claude-researcher-explains-how-agentic-search-performed-better-than-rag-for-code-generation/)). Nie dotarłem do transkrypcji, więc cytaty są z drugiej ręki.
- [źródło] Cursor raportuje średnio 12,5% wyższą trafność odpowiedzi z wyszukiwaniem semantycznym (6,5-23,5% zależnie od modelu) i pisze, że najlepsze wyniki daje połączenie grepa i wyszukiwania semantycznego ([Cursor, 6.11.2025](https://cursor.com/blog/semsearch)).
- [źródło] Anthropic: przy bazie wiedzy poniżej 200 tys. tokenów można pominąć RAG i włożyć całość do promptu; kontekst dopisany do fragmentu przed indeksowaniem zmniejszył nieudane wyszukiwania o 35-49% (67% z rerankingiem) ([Contextual Retrieval, 19.09.2024](https://www.anthropic.com/news/contextual-retrieval)).
- **Bierzemy.** [wniosek] Grep i deterministyczne komendy jako podstawa. Nasze pytania dotyczą dokładnych identyfikatorów i relacji, a nie podobieństwa znaczeniowego; graf mamy za darmo z definicji rodzajów. Z Contextual Retrieval bierzemy jedną rzecz: streszczenie w spisie ma być zrozumiałe bez otwierania pliku (patrz 3.9).
- **Nie bierzemy.** Embeddingów i bazy wektorowej: nowa zależność, nowy stan do utrzymania, niedeterministyczny wynik, a korpus jest mały. Zostawiamy furtkę: `find` może kiedyś dostać ranking, ale jego wejściem pozostaną te same pliki.

### 3.5 GraphRAG i lżejsze warianty

- [źródło] GraphRAG Microsoftu wyciąga z tekstu byty, relacje i twierdzenia, grupuje graf hierarchicznie algorytmem Leiden i generuje streszczenia społeczności od dołu; wyszukiwanie globalne używa streszczeń społeczności, lokalne rozchodzi się od bytu do sąsiadów ([GraphRAG](https://microsoft.github.io/graphrag/)). LazyGraphRAG zamiast streszczeń LLM używa ekstrakcji fraz rzeczownikowych i odkłada użycie modelu do chwili zapytania; koszt indeksowania jest równy wektorowemu RAG i wynosi 0,1% kosztu pełnego GraphRAG ([Microsoft Research, 25.11.2024](https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/)).
- **Bierzemy.** [wniosek] Ideę "lokalnego wyszukiwania" (od bytu do sąsiadów) jako kartę bytu. Zamiast społeczności liczonych algorytmem mamy grupy jawne w danych: rodzaj, pole `group` funkcji, wybory, widoki. `INDEX.md` może mieć jedno zdanie na grupę.
- **Nie bierzemy.** Ekstrakcji bytów przez LLM i streszczeń generowanych modelem: nasz graf jest już jawny, a generowane streszczenia byłyby niedeterministyczne (diff w każdym przebiegu) i mogłyby halucynować.

### 3.6 Notatki połączone: Obsidian, Dataview, Bases, MOC, Foam, Dendron, Zettelkasten

- [źródło] Obsidian rozróżnia "linked mentions" (notatki z linkiem wewnętrznym do notatki) i "unlinked mentions" (każde niepodlinkowane wystąpienie nazwy notatki) ([Obsidian Backlinks](https://obsidian.md/help/plugins/backlinks)). Bases to widoki bazodanowe nad właściwościami notatek zapisane w pliku `.base` ([Obsidian Bases](https://obsidian.md/help/bases)). Dataview to "żywy indeks i silnik zapytań" nad frontmatterem z własnym językiem zapytań DQL ([Dataview](https://blacksmithgu.github.io/obsidian-dataview/)).
- [źródło] MOC (Map of Content) to notatka-węzeł zbierająca linki do notatek na jeden temat ([forum Obsidian, 2020](https://forum.obsidian.md/t/a-case-for-mocs/2418)); termin spopularyzował Nick Milo, ale jego własnego tekstu nie pobrałem.
- [źródło] Foam zamienia `[[wikilinki]]` na standardowe definicje odwołań Markdown dopisywane na końcu pliku, żeby rozumiały je inne narzędzia; zgłoszenie w repozytorium opisuje dopisywanie i usuwanie tych linii przy zapisie, czyli szum w diffach ([Foam docs](https://github.com/foambubble/foam/blob/master/docs/user/features/link-reference-definitions.md), [Foam issue 1339](https://www.github.com/foambubble/foam/issues/1339)). Dendron buduje hierarchię z nazw plików z kropkami (`projekt.zadania.zadanie1`) ([Dendron wiki](https://wiki.dendron.so/notes/f3a41725-c5e5-4851-a6ed-5f541054d409)); tego nie sprawdziłem w oficjalnej dokumentacji.
- **Bierzemy.** [wniosek] Składnię `[[...]]` dla linków w prozie (znana agentom i ludziom), podział na wzmianki podlinkowane i niepodlinkowane, ideę MOC jako `INDEX.md` z grupami.
- **Nie bierzemy.** Języka zapytań w stylu DQL (zakaz w specu). Dopisywania czegokolwiek generowanego do plików treści (lekcja z Foam). Hierarchii w nazwach plików (Dendron): hierarchia kroków jest w `kids` i bywa przebudowywana; zmiana nazwy pliku przy przeniesieniu węzła zmieniłaby id.

### 3.7 Katalogi i model jako kod: Backstage, Structurizr/C4, docs-as-code

- [źródło] Backstage: odwołanie ma postać `[<kind>:][<namespace>/]<name>`, a poza plikami YAML (w protokołach i magazynie) zawsze pełną ([Entity References](https://backstage.io/docs/features/software-catalog/references)). Relacje są kierunkowe i parami (`dependsOn`/`dependencyOf`, `partOf`/`hasPart`), wyliczane z pól `spec` ([Well-known relations](https://backstage.io/docs/features/software-catalog/well-known-relations)); pole `relations` jest tylko do odczytu, a pliki opisu "nie powinny go zawierać" ([Descriptor format](https://backstage.io/docs/features/software-catalog/descriptor-format)).
- [źródło] Structurizr DSL rozdziela blok `model` (elementy i relacje `->`) od bloku `views` ([Structurizr DSL](https://docs.structurizr.com/dsl/language)).
- **Bierzemy.** [wniosek] Adres z rodzajem, w indeksie zawsze pełny (`rodzaj/id`). Relacje wyliczane przez narzędzie, zapisywane tylko do plików generowanych. Nazwy relacji parami w kartach: "wskazuje" i "jest wskazywany przez", "rodzic" i "dzieci", "włączany przez" i "włącza".
- **Nie bierzemy.** Przestrzeni nazw: projekt jest przestrzenią, a odwołania między projektami mają już alias (`prod:account`).

### 3.8 Formaty a tokeny

- [źródło] ImprovingAgents, tabela 1000 rekordów, 1000 pytań o jedno pole, GPT-4.1-nano: Markdown-KV 60,7% (52 104 tokeny), XML 56,0%, YAML 54,7% (55 395), JSON 52,3% (66 396), tabela Markdown 51,9% (25 140), JSONL 45,0%, CSV 44,3% (19 524). Autorzy zaznaczają, że nagłówki nie były powtarzane i że mniejsze tabele lub powtarzane nagłówki powinny pomóc CSV i tabelom Markdown ([ImprovingAgents, 30.09.2025](https://www.improvingagents.com/blog/best-input-data-format-for-llms)).
- [źródło] Ten sam autor, dane zagnieżdżone (6-7 poziomów): dla GPT-5 Nano YAML 62,1%, Markdown 54,3%, JSON 50,3%, XML 44,4%; YAML zużył o 27% mniej tokenów niż JSON; dla Gemini 2.5 Flash Lite podobnie; dla Llama 3.2 3B różnice nieistotne ([ImprovingAgents, 14.10.2025](https://www.improvingagents.com/blog/best-nested-data-format)).
- [źródło] TOON (tabele w stylu CSV z zadeklarowanymi polami i wcięcia w stylu YAML): na danych płaskich 58,7% mniej tokenów niż JSON i 5,9% więcej niż CSV; w teście autorów 72,2% trafności przy 2 474 tokenach średnio, JSON 71,4% przy 4 308; autorzy piszą, że dla danych głęboko zagnieżdżonych lub niejednorodnych zwarty JSON często wygrywa, a dla danych czysto tabelarycznych CSV jest mniejszy ([TOON](https://github.com/toon-format/toon)). To benchmark autorów formatu.
- [źródło] Microsoft (GPT-3.5 i GPT-4, "Table Meets LLM", WSDM 2024): HTML lepszy od formatów z separatorami (CSV, TSV) o 6,76% ([Microsoft Research, 7.03.2024](https://www.microsoft.com/en-us/research/blog/improving-llm-understanding-of-structured-data-and-exploring-advanced-prompting-methods/)). Badanie formatów promptu (Markdown, JSON, YAML, tekst) pokazało różnice do 40% dla GPT-3.5 i większą odporność GPT-4 ([arXiv 2411.10541](https://arxiv.org/abs/2411.10541)).
- [źródło] Grafy jako tekst: wybór kodowania grafu zmienia wynik w zadaniach grafowych o 4,8-61,8%; kodowanie "incident" (według mojego rozumienia: lista sąsiadów przy każdym węźle) wypadało najlepiej w większości zadań ([Fatemi i in., ICLR 2024](https://arxiv.org/abs/2310.04560), [Google Research blog](https://research.google/blog/talk-like-a-graph-encoding-graphs-for-large-language-models/)). Definicji "incident" nie sprawdziłem w treści artykułu.
- [pomiar] Ta sama lista 783 krawędzi w czterech zapisach: TSV 12,5 tys. tokenów, tabela Markdown 14,8 tys., YAML 19,0 tys., JSONL 20,4 tys. Spis 234 bytów: tabela Markdown z linkami 8,0 tys., TSV 5,3 tys.
- **Kiedy tabela Markdown szkodzi.** [wniosek] Gdy (1) jest długa i model musi skojarzyć komórkę z nagłówkiem daleko wyżej (wyniki powyżej), (2) komórki są puste lub powtarzalne (nasza kolumna `stan`, linki duplikujące id), (3) agent i tak czyta ją grepem: linia z `|` i linkiem jest dłuższa, a nic nie wnosi. Tabela Markdown jest dobra dla ludzi i dla krótkich zestawień czytanych w całości.
- **Bierzemy.** [wniosek] TSV dla plików, które agent przeszukuje grepem; każdy wiersz zaczyna się od adresu, a wartości są samoopisowe (adres, relacja, adres), więc kolumny nie trzeba kojarzyć z nagłówkiem. "Klucz: wartość" (YAML lub lista Markdown) dla karty bytu, czyli rekordu czytanego w całości. Kodowanie typu "incident" w kartach: przy bycie lista sąsiadów pogrupowana po relacji.
- **Nie bierzemy.** TOON: nowa notacja do nauczenia agentów i ludzi, a dla naszych płaskich list TSV jest mniejszy według samego TOON. JSON jako format plików indeksu (najdroższy w pomiarze); JSON zostaje jako opcja wyjścia komend (`--json`) dla programów i MCP `structuredContent`.
- **Pewność.** Średnia. Testy dotyczą wyszukiwania jednego pola w dużych sztucznych tabelach, małych modeli i nie obejmują Claude (poza TOON z Haiku 4.5). Wyniki są sprzeczne między źródłami. Liczby tokenów w naszych pomiarach to przybliżenie znaki / 3,5, które zaniża koszt interpunkcji JSON.

### 3.9 Identyfikatory i streszczenia

- [źródło] Anthropic zaleca zwracanie identyfikatorów znaczących zamiast UUID i odpowiedzi o wysokim sygnale ([Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)); `name` i `description` decydują, czy agent sięgnie po umiejętność ([Agent Skills](https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills)); kontekst dopisany do fragmentu (50-100 tokenów) poprawia wyszukiwanie ([Contextual Retrieval](https://www.anthropic.com/news/contextual-retrieval)).
- [pomiar] Średnie streszczenie w `INDEX.md` ma 53 znaki, najdłuższe 232 (`legacy-accountants`), 20 jest pustych. Id kontraktów są cięte do 48 znaków (`post-plan-orders-quote-plan-orders-create-plan-o`), więc nie da się ich odgadnąć; trzeba je znaleźć.
- **Reguły (wniosek):**
  1. Adres: `rodzaj/id`; element listy: `rodzaj/id#lista.klucz`, gdzie klucz to naturalny klucz elementu (np. `table/account#fields.email`), a nie numer pozycji (`fields.2` przesuwa się po wstawieniu). Między projektami: `alias:rodzaj/id`. To adres, nie zapytanie: bez filtrów, warunków i symboli wieloznacznych.
  2. Id stabilne: zmiana id to zmiana adresu; `check` może kiedyś obsłużyć pole `formerly` (stare id) i ostrzegać o martwych odwołaniach w historii, ale to poza zakresem.
  3. Streszczenie: jedno zdanie, 40-140 znaków, zaczyna się od rzeczownika kluczowego, zrozumiałe bez otwierania pliku, zawiera kontekst odróżniający (dla kroku: tor i rodzaj węzła). Lint: puste, dłuższe niż 160 znaków, powtórzone w rodzaju.
  4. Szablony z wariantami (już istnieją): dla kroku np. `["{title} ({kind}, {lane.name})", "Przejście do {ref}"]`, żeby przejścia `ref-*` miały opis.
  5. Opcjonalne pole wspólne `aliases` (lista krótkich nazw, synonimów, nazw angielskich), przeszukiwane przez `find` i używane do wykrywania wzmianek.

### 3.10 Linki w prozie

- **Stan.** Sekcje są surowymi stringami bez interpretacji Markdown (`format.md`), a eksport `schema` musi zgadzać się co do bajta z wzorcem (`test:roundtrip`).
- **Rekomendacja (wniosek).** Dopuścić `[[rodzaj/id]]` i `[[rodzaj/id|tekst]]` w sekcjach i polach `text`, ale nie przepisywać istniejącej prozy `accountant-panel`. Dopisanie nawiasów zmieniłoby tekst w eksporcie JSON i złamało test bezstratności; zdejmowanie nawiasów przy eksporcie zepsułoby `disassemble`. To decyzja dla usera (patrz ryzyka).
- **Walidacja.** `check` traktuje wikilink jak pole `ref`: nieistniejący adres to błąd z podpowiedzią najbliższych id; link bez rodzaju (`[[account]]`) to ostrzeżenie, gdy id istnieje w kilku rodzajach (10 takich id dziś). Linki trafiają do `index/edges.tsv` jako relacja `link` ze ścieżką sekcji.
- **Wzmianki niepodlinkowane.** Generować relację `mention` tylko dla id złożonych (zawiera `-`, `_` lub `.`) i aliasów, nigdy dla id-słów (`panel`, `plan`, `legacy`, `mail`). Rodzaj może wyłączyć wykrywanie (`mentions: false` dla torów i systemów). `mention` nigdy nie jest błędem lintu; `check --suggest-links` może wypisać kandydatów do zamiany na wikilink. [pomiar] Przy tej regule zostaje około 83 z 272 wzmianek.

### 3.11 Świeżość i zaufanie

- [pomiar] `INDEX.md` i `FORMAT.md` są już deterministyczne i bez dat (`format.md`), co daje czysty diff. Brakuje sygnału, że plik nie nadąża za bytami.
- **Rekomendacja (wniosek).** W `INDEX.md` linia `Źródło: sha256:<12 znaków> z entities/, kinds/, project.yaml, switches.yaml. Bytów: 234.` Skrót liczony z posortowanych par (ścieżka, treść), bez czasu modyfikacji (deterministyczny). `blueprint index --verify` przelicza skrót i kończy się kodem 1, gdy indeks jest nieaktualny; `check` uruchamia to samo. CI uruchamia `check --no-write`. Serwer UI po każdym zapisie treści odświeża indeks (spec już opisuje obserwowanie katalogu).
- **Zasada dla agenta (do `INDEX.md`).** Po edycji bytów uruchom `blueprint index` przed odpowiedzią opartą o indeks. Gdy CLI jest niedostępne, traktuj indeks jako wskazówkę: potwierdź odpowiedź w pliku bytu i sprawdź `git status` dla `entities/`.

### 3.12 Komendy zapytań i limity wyjścia

- [źródło] Anthropic: parametr `response_format` z wartościami `concise` i `detailed` (w przykładzie 72 zamiast 206 tokenów), stronicowanie, filtrowanie i obcinanie z rozsądnymi domyślnymi wartościami, narzędzia skrojone pod zadanie (`search_contacts` zamiast `list_contacts`), prefiksy nazw narzędzi, komunikaty błędów, które podpowiadają poprawne użycie ([Writing tools for agents](https://www.anthropic.com/engineering/writing-tools-for-agents)).
- [źródło] Claude Code: ostrzeżenie przy wyniku MCP powyżej 10 tys. tokenów, domyślne maksimum 25 tys. (`MAX_MCP_OUTPUT_TOKENS`), wynik dłuższy niż 50 tys. znaków trafia do pliku; serwer może podnieść próg przez `_meta["anthropic/maxResultSizeChars"]` ([Claude Code MCP](https://code.claude.com/docs/en/mcp)).
- [źródło] MCP 2025-06-18: wynik narzędzia może mieć `structuredContent` zgodny z `outputSchema` (z kopią tekstową) oraz `resource_link` do pliku; `tools/list` ma stronicowanie kursorem ([MCP Tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools)).
- **Rekomendacja.** Rozdział 4.2.

## 4. Rekomendowany projekt

### 4.1 Pliki generowane

Wszystkie deterministyczne, posortowane, bez dat, zapisywane przez `check` i `index`, sprawdzane przez `index --verify`. Rozmiary dla `accountant-panel` policzone na prototypach w katalogu roboczym (nie w projekcie).

| Plik | Format | Zawartość | Rozmiar |
| --- | --- | --- | --- |
| `INDEX.md` (przebudowany) | Markdown, styl `llms.txt`, poniżej 200 linii | nazwa i opis projektu, linia `Źródło: sha256`, tabela rodzajów (rodzaj, nazwa, liczba, opis rodzaju), grupy funkcji i wybory jednym zdaniem, 6-8 przepisów "pytanie -> grep lub komenda", opis plików `index/` | około 1 tys. tokenów (szacunek) |
| `index/entities.tsv` | TSV: `adres`, `opis`, opcjonalnie `warunek` (`+feature/x`, `-feature/y`) | jeden wiersz na byt, w tym byty `embed` (z adresem właściciela) | 5,2-5,3 tys. tokenów, nie do czytania w całości |
| `index/edges.tsv` | TSV: `from`, `path`, `rel`, `to` | wszystkie krawędzie z pól typowanych i warunków; relacje: `ref`, `child`, `key`, `embed`, `item`, `when`, `unless`, później `goto` (kotwice), `link` (wikilinki), `mention` | 783 wiersze, 12,5 tys. tokenów; jedno zapytanie grepem to zwykle 50-900 tokenów |
| `index/tree.tsv` | TSV: `adres`, `głębokość`, `przodkowie` (`a > b > c`) | każdy węzeł pól `children` | 140 wierszy, 2,9 tys. tokenów |
| `index/impact.tsv` | TSV: `switch`, `grupa`, `cel`, `tekst` | wynik `switchImpact` dla każdego przełącznika, w kolejności pliku `_order.yaml` | 170 wierszy, 5,3 tys. tokenów |
| `FORMAT.md` (odchudzony) | Markdown | zasady wspólne: plik bytu, pola wspólne, warunki, adresy, wikilinki, lista rodzajów z linkami | około 1,5 tys. tokenów (szacunek) |
| `format/<rodzaj>.md` | Markdown | dzisiejsza sekcja rodzaju; przykład wybierany jako najkrótszy kompletny byt albo przycięty do około 60 linii | dziś od 0,3 do 4,2 tys. tokenów per rodzaj; po przycięciu przykładów `migration` około 1 tys. (szacunek) |

Uzasadnienie podziału: każdy plik odpowiada na jedną klasę pytań jednym grepem ("kto wskazuje na X": `grep -P '\ttable/account$' index/edges.tsv`; "od czego zależy X": `grep '^step/login-gate\t' index/edges.tsv`; "gdzie w drzewie": `grep '^step/bulk-summary\t' index/tree.tsv`; "co zmienia przełącznik": `grep '^feature/self-signup\t' index/impact.tsv`). Pierwsza kolumna to zawsze adres, więc wzorzec `^adres\t` jest jednoznaczny.

Odrzucone warianty grafu:

| Wariant | Zalety | Wady | Decyzja |
| --- | --- | --- | --- |
| lista krawędzi w jednym pliku | jeden grep w obie strony, diff lokalny (linia na krawędź), brak dotykania treści | duplikat danych, wymaga bramki świeżości | tak |
| odwołania wsteczne dopisane do plików bytów | odpowiedź przy czytaniu bytu | każda zmiana jednego odwołania zmienia dwa pliki, konflikty przy równoległej pracy, łamie rozdział treści i plików generowanych, test bezstratności, ten sam błąd co w Foam | nie |
| karta na żądanie z CLI | zawsze świeża, bogata (streszczenia sąsiadów, warunki, sprawy otwarte), budżet | wymaga uruchomienia Node i Vite (sekundy), niedostępna przy samym czytaniu repozytorium | tak, jako uzupełnienie |
| plik `index/backlinks/<rodzaj>/<id>.md` per byt | czytanie bez grepa | 234 pliki szumu w diffie, ta sama informacja co `edges.tsv` | nie |

### 4.2 Komendy

Stałe komendy z flagami, bez wyrażeń, warunków i składni zapytań. Ten sam kod w `src/core` posłuży serwerowi MCP (narzędzia o tych samych nazwach z prefiksem `blueprint_`, z adnotacją tylko do odczytu, z `resource_link` do pliku bytu).

| Komenda | Wynik | Domyślne ograniczenia |
| --- | --- | --- |
| `blueprint find <projekt> <tekst> [--kind k]` | wiersze `adres  opis` dla bytów, których id, nazwa, opis albo alias zawiera tekst (bez rozróżniania wielkości liter i polskich znaków) | `--limit 30`, sortowanie: dokładne id, prefiks id, liczba odwołań przychodzących |
| `blueprint show <projekt> <adres> [--sections a,b] [--brief]` | byt (frontmatter i sekcje); `--brief` tylko pola bez prozy | `--budget 12000` znaków |
| `blueprint card <projekt> <adres>` | karta "klucz: wartość": opis, warunek obecności (także dziedziczony po przodku), przodkowie, dzieci, wychodzące i przychodzące odwołania pogrupowane po relacji i rodzaju ze streszczeniem sąsiada, sprawy otwarte, decyzje | `--limit 20` sąsiadów na grupę, `--budget 6000` znaków |
| `blueprint refs <projekt> <adres> [--in] [--out] [--rel r]` | linie krawędzi | `--limit 50` |
| `blueprint path <projekt> <adres>` / `blueprint subtree <projekt> <adres> [--depth n]` | przodkowie z tytułami / poddrzewo wcięte | `--depth 3` |
| `blueprint impact <projekt> <switch> [--cost]` | grupy wpływu z celami, opcjonalnie koszt i wymagane przełączniki | bez limitu (wynik silnika jest krótki), `--budget 6000` |
| `blueprint index <projekt> [--verify]` | zapis albo sprawdzenie plików indeksu | kod 1, gdy nieaktualny |

Zasady wyjścia (wniosek na podstawie 3.12):

- Domyślnie zwięźle, TSV albo "klucz: wartość"; `--full` dla pełnej treści; `--json` dla programów (w MCP jako `structuredContent`).
- Każde obcięcie kończy się stopką `pokazano 30 z 41; dalej: --offset 30` albo `obcięto do 6000 znaków; użyj --budget`.
- Błąd nieznanego adresu podaje 3 najbliższe adresy i przypomina format `rodzaj/id`.
- Domyślne budżety trzymają się poniżej 10 tys. tokenów (próg ostrzeżenia Claude Code); najdłuższa domyślna odpowiedź to około 3,5 tys. tokenów (`show` z 12 tys. znaków).

### 4.3 Zmiany w formacie bytów i rodzajów

1. Pole wspólne `aliases` (lista stringów), opcjonalne.
2. Wikilinki `[[rodzaj/id]]` w sekcjach i polach `text`, walidowane przez `check`; bez migracji istniejących tekstów `accountant-panel`.
3. Kotwice jako odwołania: dziś `ref: landing` w kroku jest stringiem. Propozycja: pole `ref` typu `ref` z opcją `anchor: anchor` (wartość wskazuje byt o danym `anchor`), żeby przejścia trafiły do grafu jako `goto` i do lintu.
4. Cele kolumn migracji: `target: account.email` jako `ref` z `item` (już istniejący mechanizm, `format.md`), zamiast stringa. To wymaga decyzji, bo pole ma też warianty typu `a | b` i komentarze w nawiasach (`account.password_hash (wariant auth-local)`); bez zmiany danych można to wykryć jako `mention`.
5. Szablony streszczeń z wariantami dla `step` i lint streszczeń (puste, za długie, powtórzone).
6. Naturalny klucz elementu listy w definicji rodzaju (np. `key: name` dla `fields`), używany w adresach `#lista.klucz` i w `path` krawędzi.

### 4.4 Koszt trzech pytań po zmianie

| Pytanie | Dziś (najtańsza / pewna) | Po zmianie, same pliki | Po zmianie, CLI |
| --- | --- | --- | --- |
| (a) kto wskazuje na `table/account` | 3,0 tys. tokenów z szumem / 20,8 tys. + 9,5 tys. `FORMAT.md` | 1 grep w `index/edges.tsv`: 41 linii z 33 bytów, około 640 tokenów; bez prozy, z polem źródłowym (`writes.0.table`, `fields.4.fk`) | `refs --in`: około 880 tokenów ze streszczeniami źródeł |
| (b) co zmienia `feature/self-signup` | 2,5 tys. niepełnie / około 4,9 tys. w 18 plikach + interpretacja nakładek | grep w `index/impact.tsv` (około 210 tokenów) + grep `\tfeature/self-signup$` w `edges.tsv` (około 130 tokenów: 4 decyzje, `listing-after-verification`, `signup-form`); razem około 340 | `impact` 169 tokenów + `card` około 400; razem około 570, 2 wywołania |
| (c) gałąź do `step/bulk-summary` | 1,3 tys. w 13 wywołaniach / 13,7 tys. | 1 grep w `index/tree.tsv`: 1 linia, 28 tokenów | `path`: 7 linii z tytułami, około 100 tokenów |

Koszt wejścia: dziś 17,8 tys. tokenów (`INDEX.md` + `FORMAT.md`), po zmianie około 1 tys. (`INDEX.md`), plus `format/<rodzaj>.md` tylko przy edycji danego rodzaju.

## 5. Czego nie robić i ryzyka

Nie robić:

- **Wektorowego RAG ani embeddingów.** Patrz 3.4: mały korpus, pytania o dokładne id i relacje, koszt utrzymania indeksu, nowe zależności.
- **Języka zapytań.** Spec go wyklucza. Komendy mają stałe znaczenie i flagi; adres `rodzaj/id#lista.klucz` nie dostaje filtrów, symboli wieloznacznych ani operatorów. Jeśli pojawi się potrzeba "znajdź wszystkie kroki toru X, które piszą do tabeli Y", odpowiedzią jest grep po TSV albo nowa nazwana komenda, nie składnia.
- **Streszczeń generowanych przez LLM w indeksie.** Niedeterministyczne, szum w diffach, ryzyko błędów. Streszczenia pisze autor bytu albo szablon rodzaju.
- **Dopisywania danych generowanych do plików bytów** (odwołania wsteczne, definicje linków jak w Foam).
- **Tabel Markdown dla spisów maszynowych** i kolumn, które są puste w całym rodzaju.
- **Jednego wielkiego pliku z całym projektem** jako domyślnego wejścia (`export` już istnieje do innych celów).

Ryzyka:

- **Nieaktualny indeks daje pewną siebie, błędną odpowiedź.** Środki: skrót źródeł, `--verify` w `check` i CI, odświeżanie przez serwer, zasada w `INDEX.md`. Ryzyko zostaje, gdy agent edytuje pliki i nie uruchamia CLI.
- **Graf jest tak dobry, jak typowanie pól.** Dziś poza grafem są przejścia przez kotwice (20) i cele migracji (95). Indeks może dawać fałszywe "nic nie wskazuje na X". Karta i `refs` powinny wtedy dopisać liczbę wzmianek w prozie jako ostrzeżenie.
- **Wikilinki a test bezstratności.** Wprowadzenie ich do `accountant-panel` zmienia eksport. Do decyzji: zostawić prozę wzorca bez linków albo przyjąć, że po zakończeniu odwzorowania wzorca test porównuje się z nowym wzorcem.
- **Warunki dziedziczone po przodku.** `index/entities.tsv` pokaże warunek zapisany na bycie; 8 kroków poddrzewa `signup-form` nie ma go w pliku. `card` musi liczyć warunek efektywny, a kolumna w TSV musi mówić, czy warunek jest własny, czy dziedziczony (np. `+feature/self-signup^`).
- **Wpływ zależy od stanu.** `switchImpact` liczy wpływ jednego przełącznika; `requires` i wybory mogą włączać inne. `index/impact.tsv` opisuje przełącznik osobno, a `impact --cost` powinien pokazać kaskadę wymagań.
- **Przybliżenie tokenów.** Liczby w tym dokumencie to znaki / 3,5; proporcje między wariantami są wiarygodniejsze niż wartości bezwzględne.
- **Wyniki badań formatów są niestabilne.** Decyzja TSV opiera się bardziej na pomiarze rozmiaru i sposobie użycia (grep po adresie) niż na rankingu trafności.

## 6. Źródła

Wszystkie dostępne 2026-12-02.

1. llms.txt, propozycja: https://llmstxt.org/
2. Mintlify, The value of llms.txt: https://www.mintlify.com/blog/the-value-of-llms-txt-hype-or-real
3. AGENTS.md: https://agents.md/
4. Claude Code, memory (CLAUDE.md): https://code.claude.com/docs/en/memory
5. Claude Code, MCP (limity wyjścia): https://code.claude.com/docs/en/mcp
6. Anthropic, Effective context engineering for AI agents (29.09.2025): https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
7. Anthropic, Writing effective tools for agents (11.09.2025): https://www.anthropic.com/engineering/writing-tools-for-agents
8. Anthropic, Equipping agents for the real world with Agent Skills (16.10.2025): https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills
9. Anthropic, Contextual Retrieval (19.09.2024): https://www.anthropic.com/news/contextual-retrieval
10. Aider, Repository map: https://aider.chat/docs/repomap.html
11. Aider, Building a better repository map with tree sitter (22.10.2023): https://aider.chat/2023/10/22/repomap.html
12. Universal Ctags, tags(5): https://docs.ctags.io/en/latest/man/tags.5.html
13. Sourcegraph, Announcing SCIP (8.06.2022): https://sourcegraph.com/blog/announcing-scip
14. SCIP, repozytorium: https://github.com/sourcegraph/scip
15. The Pragmatic Engineer, Building Claude Code with Boris Cherny: https://newsletter.pragmaticengineer.com/p/building-claude-code-with-boris-cherny
16. OfficeChai, relacja wypowiedzi o agentic search: https://officechai.com/ai/claude-researcher-explains-how-agentic-search-performed-better-than-rag-for-code-generation/
17. Cursor, Improving agent with semantic search (6.11.2025): https://cursor.com/blog/semsearch
18. Microsoft, GraphRAG: https://microsoft.github.io/graphrag/
19. Microsoft Research, LazyGraphRAG (25.11.2024): https://www.microsoft.com/en-us/research/blog/lazygraphrag-setting-a-new-standard-for-quality-and-cost/
20. Obsidian, Backlinks: https://obsidian.md/help/plugins/backlinks
21. Obsidian, Bases: https://obsidian.md/help/bases
22. Dataview: https://blacksmithgu.github.io/obsidian-dataview/
23. Obsidian Forum, A case for MOCs (2020): https://forum.obsidian.md/t/a-case-for-mocs/2418
24. Foam, link reference definitions: https://github.com/foambubble/foam/blob/master/docs/user/features/link-reference-definitions.md
25. Foam, issue 1339: https://www.github.com/foambubble/foam/issues/1339
26. Dendron wiki, hierarchie: https://wiki.dendron.so/notes/f3a41725-c5e5-4851-a6ed-5f541054d409
27. Backstage, Entity References: https://backstage.io/docs/features/software-catalog/references
28. Backstage, Well-known relations: https://backstage.io/docs/features/software-catalog/well-known-relations
29. Backstage, Descriptor format: https://backstage.io/docs/features/software-catalog/descriptor-format
30. Structurizr DSL: https://docs.structurizr.com/dsl/language
31. ImprovingAgents, Best input data format for LLMs (30.09.2025): https://www.improvingagents.com/blog/best-input-data-format-for-llms
32. ImprovingAgents, Best nested data format (14.10.2025): https://www.improvingagents.com/blog/best-nested-data-format
33. TOON: https://github.com/toon-format/toon
34. Microsoft Research, Improving LLM understanding of structured data (7.03.2024): https://www.microsoft.com/en-us/research/blog/improving-llm-understanding-of-structured-data-and-exploring-advanced-prompting-methods/
35. Microsoft i MIT, Does Prompt Formatting Have Any Impact on LLM Performance? (arXiv 2411.10541): https://arxiv.org/abs/2411.10541
36. Fatemi i in., Talk like a Graph (arXiv 2310.04560): https://arxiv.org/abs/2310.04560
37. Google Research, Talk like a graph (blog): https://research.google/blog/talk-like-a-graph-encoding-graphs-for-large-language-models/
38. Liu i in., Lost in the Middle (arXiv 2307.03172): https://arxiv.org/abs/2307.03172
39. Chroma, Context Rot (14.07.2025): https://www.trychroma.com/research/context-rot
40. MCP, specyfikacja 2025-06-18, Tools: https://modelcontextprotocol.io/specification/2025-06-18/server/tools

Niepotwierdzone w sieci: formalny status `llms-full.txt` w propozycji `llms.txt`; dosłowne wypowiedzi Borisa Cherny'ego (znam je z relacji); definicja kodowania "incident" z treści artykułu Fatemi i in.; definicja MOC w słowach Nicka Milo; opis Dendron w oficjalnej dokumentacji; autorzy arXiv 2411.10541 (podaję tylko afiliacje według wyszukiwarki); współpraca Mintlify z Anthropic przy `llms-full.txt` (znam ją z wyników wyszukiwania, strony Mintlify nie pobrałem w całości); dokładne tabele per kodowanie w "Talk like a Graph" i "Table Meets LLM" (znam liczby zbiorcze z blogów).
