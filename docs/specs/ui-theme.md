# Wygląd: motyw klasyczny i minimalny

Narzędzie ma dwa motywy, a motyw minimalny ma wariant jasny i ciemny. Wszystkie renderują ten sam DOM i te same teksty, różnią się wyłącznie arkuszem stylów.

- **klasyczny** (domyślny): styl wzorca 1:1 (`src/app/styles/classic.css`, nie zmieniamy go). Pilnuje go `npm run test:parity`.
- **minimalny**: nakładka `src/app/styles/theme-minimal.css`. Wszystkie reguły są pod atrybutem `data-bp-theme="minimal"` na `<html>`, więc w motywie klasycznym nie działa żadna z nich. Wariant wybiera drugi atrybut, `data-bp-scheme="light"` albo `"dark"`: ciemny wariant to wyłącznie inne wartości tych samych tokenów (blok `:root[data-bp-theme=minimal][data-bp-scheme=dark]`). Motyw klasyczny nie ma trybu ciemnego i nie dostaje atrybutu `data-bp-scheme`.

## Przełączanie

- Menu projektu (przycisk z nazwą projektu w pasku zakładek), sekcja "Wygląd": `klasyczny` / `minimalny jasny` / `minimalny ciemny` / `minimalny wg systemu`. Ostatni czyta `prefers-color-scheme` i przełącza wariant na bieżąco, gdy system zmieni tryb.
- Wybór zapisuje się w `localStorage` przeglądarki (klucz `blueprint.theme`). To preferencja oglądającego, nie treść projektu: nie trafia do `projects/*/ui/`.
- Parametr adresu `?theme=minimal`, `?theme=minimal-dark`, `?theme=minimal-system` albo `?theme=classic` ma pierwszeństwo przed zapisaną preferencją i jest stosowany przed pierwszym renderem (`src/app/main.tsx`). Wybór w menu usuwa parametr z adresu.
- Kod: `src/shared/lib/theme/` (`resolveInitialTheme`, `applyTheme`, `setTheme`, hook `useTheme`).
- Testy: `node tests/parity/run.mjs --theme=minimal|minimal-dark ...` i `node tests/parity/screenshots.mjs --theme=minimal|minimal-dark` otwierają narzędzie z tym parametrem. Zrzuty trafiają do `docs/parity/minimal/` i `docs/parity/minimal-dark/`.

## Kierunek motywu minimalnego

Mniej szumu, ta sama informacja. Nic nie jest ukrywane, żaden tekst nie jest zmieniany, brak grafik i fontów z sieci (fonty systemowe jak w motywie klasycznym).

### Tokeny (zmienne CSS na górze `theme-minimal.css`)

| Grupa | Tokeny | Wartości |
| --- | --- | --- |
| Powierzchnie | `--m-bg`, `--m-surface`, `--m-surface-hover`, `--m-surface-selected` | ciepła biel płótna `#f7f7f5`, panele `#fff`, najechanie `#f4f4f1`, zaznaczenie `#ecebe7` |
| Linie | `--m-line`, `--m-line-soft`, `--m-line-strong` | obramowania `#e6e5e1`, podziały wewnątrz paneli `#efeeeb`, najechanie `#cfcdc7` |
| Tekst | `--m-text`, `--m-text-2`, `--m-text-3` | `#1c1c1a` (17:1), `#45443f` (9.8:1), `#67665f` (5.8:1 na bieli, 5.0:1 na zaznaczeniu): każdy poziom spełnia WCAG AA |
| Akcent | `--m-accent`, `--m-accent-soft`, `--m-accent-bg`, `--m-accent-line` | jeden fiolet tylko dla elementów wniesionych przez przełącznik: `#6d3fd6` (6.3:1), usunięte `#7e5fd0` (4.7:1), tło podświetlenia `#f4f1fd` |
| Stany i statusy | `--m-amber-*`, `--m-green-*`, `--m-blue-*`, `--m-red-*` | wyblakłe pastele z ciemnym tekstem (każda para co najmniej 4.9:1): sprawy otwarte i decyzje, migracja i stan "built", stan "planned", błędy |
| Typografia | `--m-fs-micro`, `--m-fs-meta`, `--m-fs-small`, `--m-fs-body`, `--m-fs-title`, `--m-fs-page` | jedna skala 10 / 11 / 12 / 13 / 15 / 20 px zamiast kilkunastu rozmiarów wzorca (9, 9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13, 14, 15, 16, 20) |
| Odstępy i kształt | `--m-space-1..4`, `--m-radius-sm`, `--m-radius`, `--m-radius-lg` | 4 / 8 / 12 / 16 px, promienie 4 / 6 / 8 px |
| Fokus | `--m-focus` | 2 px ciemnego obrysu na każdym elemencie klikalnym (`:focus-visible`) |

Kolory aplikacji i systemów (`--app` z danych projektu) zostają bez zmian, bo niosą informację (pasy, chipy, nagłówki kart zewnętrznych, efekty).

### Co zmienia się względem klasycznego

- Płótno: tło `#f7f7f5`, kropki siatki ledwo widoczne; wyraźniejsze tylko podczas przesuwania płótna albo przeciągania karty.
- Powierzchnie płaskie: bez cieni pod ekranami i ekranami głównymi (zamiast cienia cieńszy górny pasek), cieńsze obramowania węzłów (1 px, ekran główny 1.5 px), zaznaczenie węzła jako obrys z odstępem.
- Krawędzie i linie łączące jaśniejsze (`--m-edge`), podświetlone ciemne.
- Panele (funkcje, szczegóły, mapa ekranów, panel węzła, znaleziska, menu) mają te same promienie, linie i hierarchię: tytuł 15 px albo 13 px pogrubiony, nagłówki sekcji 10 px wersalikami w kolorze `--m-text-3`, treść 12-13 px.
- Przyciski nawigacji w panelach ("dokąd", "skąd", odwołania, zmiany w bazie) to płaskie kafle na tle `--m-surface-hover` zamiast ramek; odznaki PK/FK/UQ bez ramek, na tle.
- Każdy element klikalny ma stan `:hover` (tło albo linia) i `:focus-visible` (obrys 2 px).
- Panel funkcji: pola wyboru przełączników wyglądają jak przełącznik (tor 26x15 px, kciuk `--m-switch-knob`, włączony w `--m-accent`); to wciąż `input type=checkbox`, więc DOM i klawiatura bez zmian. Nagłówek otwartej grupy przykleja się do góry przy przewijaniu, a licznik grupy z co najmniej jednym włączonym przełącznikiem jest ciemny i pogrubiony.
- Pasek zoomu: procent cyframi o stałej szerokości, cienka podziałka między "+" i "Reset".
- Dokument migracji: akapity i opisy kroków do 72 znaków szerokości, numery kroków w `--m-text-3`, wiersz "Sprawdzenie" jako wcięcie z zieloną linią po lewej. Plakietki statusu (`.bp-badge`) to kropka w kolorze statusu i słowo, bez tła.
- Tryb ciemny: linie (`--m-line`) o stopień jaśniejsze (`#383733`), żeby karty i węzły nie ginęły na tle; zaznaczony węzeł dostaje tło `--m-surface-selected` oprócz obrysu.
- `prefers-reduced-motion: reduce` wyłącza przejścia i animacje (w obu motywach, `shell.css`).

### Kolory aplikacji (`--app`)

Arkusz klasyczny miesza kolor aplikacji z bielą (`color-mix(... var(--app) 8%, #fff)`), co na ciemnym tle dałoby jasne plamy. Motyw minimalny przelicza te mieszanki tokenami: tło i linie to `--app` zmieszany z `--m-app-base` (biel w jasnym, powierzchnia `#1b1b19` w ciemnym), tekst to `--app` zmieszany z `--m-app-ink` (czerń w jasnym, biel w ciemnym, więc ciemne kolory aplikacji jaśnieją). Proporcje to też tokeny (`--m-app-bg-mix`, `--m-app-band-mix`, `--m-app-line-mix`, `--m-app-text-mix`, `--m-app-solid-mix`). Dotyczy kart systemów zewnętrznych, węzłów i kroków spoza naszej aplikacji, pasów, chipów aplikacji, efektów, górnych pasków i krawędzi przechodzących między aplikacjami. Kropki aplikacji mają kolor z danych w stylu inline, więc w ciemnym wariancie dostają cienki jasny obrys (`--m-dot-ring`), żeby kolor "naszej" aplikacji (prawie czarny) był widoczny.

### Tryb ciemny

| Grupa | Wartości ciemne |
| --- | --- |
| Powierzchnie | tło `#121211`, panele `#1b1b19`, najechanie `#242421`, zaznaczenie `#2f2e2b` |
| Linie, siatka, krawędzie | `#383733` / `#252422` / `#4a4944`, kropki siatki `#2b2a27` (przy przesuwaniu `#4d4c46`), krawędzie SVG `#77766e` |
| Tekst | `#ecebe6` (14.5:1), `#c8c7c0` (10:1), `#a09f97` (6.5:1 na panelu, 5.1:1 na zaznaczeniu): AA na każdym poziomie |
| Akcent przełącznika | `#b49cff` (7.5:1), usunięte `#a08ad8` (5.9:1), tło podświetlenia `#2a2440` |
| Sprawy otwarte, decyzje | tło `#352a10`, tekst `#f2c96f` (karty "Do ustalenia", odznaki, karta decyzji) |
| Rekomendacja, "built", migracja | tło `#1b2f1f`, tekst `#97d6a1` |
| Błędy | tło `#3b1d1e`, tekst `#f4a7a7` |
| Węzły "menu" | odwrócone: jasna płytka `#d9d8d1` z ciemnym tekstem, żeby zostały odróżnialne od zwykłych ekranów |
| Przyciski główne | jasne (`--m-text`) z ciemnym tekstem |

`color-scheme: dark` przełącza natywne kontrolki (pola wyboru, listy rozwijane, paski przewijania). Makiety ekranów z pluginu projektu (`.bp-screen`) zostają jasnym "papierem", lekko przygaszonym filtrem (`--m-mockup-filter`); CSS pluginu w katalogu projektu nie jest zmieniany.

### Geometria

Układy planszy i drzewa mierzą DOM. Motyw zmienia wysokości kart tylko w dół albo o ułamki piksela (karty tabel: 11 px zamiast 11.5 px przy tej samej wysokości wiersza), dlatego nic nie zaczyna na siebie nachodzić. Sprawdzian: `node tests/parity/run.mjs --only=overlaps --theme=minimal` i `--theme=minimal-dark` (0 nakładań). Tryb ciemny nie zmienia żadnej miary.

## Części spoza wzorca (oba motywy)

Widok listy, formularz edycji, przełącznik projektów, dialog "Nowy projekt", lista znalezisk i komunikaty o błędach widoku nie mają odpowiednika we wzorcu. W motywie klasycznym używają palety i miar wzorca, w minimalnym tokenów motywu.

- Klawiatura: menu projektu otwiera się z fokusem na bieżącym projekcie, strzałki, Home i End przechodzą po pozycjach, Escape zamyka i oddaje fokus przyciskowi projektu, Tab zamyka menu. Dialog "Nowy projekt" zamyka się Escape, trzyma fokus w sobie (Tab, Shift+Tab) i oddaje go przyciskowi projektu. Lista znalezisk zamyka się Escape. Wiersze listy są osiągalne Tabem, Enter i spacja zaznaczają.
- Stany pustki i błędu: pusta lista, brak zaznaczenia, brak znalezisk, błąd wczytania, błąd konfiguracji widoku (nagłówek na czerwono, gdy komunikat ma rolę `alert`).
- Okno 1000x700: panel szczegółów listy zajmuje najwyżej 48% szerokości, pasek narzędzi listy się zawija, menu i dialog mieszczą się z marginesem 16 px.
- Lista: filtr z wartością inną niż "Wszystkie" jest wyróżniony (etykieta i pole w kolorze akcentu); gdy aktywny jest jakikolwiek filtr albo tekst szukania, w pasku pojawia się "Wyczyść filtry", a pusty wynik ma pod komunikatem ten sam przycisk. Krótkie kolumny mieszczą się w jednej linii (wielokropek, pełna treść w `title`), kolumny szerokie (`wide`) do dwóch linii. Kolumna stanu (pole `common.state`) i stan w nagłówku szczegółów to kropka w kolorze stanu i słowo. Nagłówek kolumny bez sortowania pokazuje "↕" przy najechaniu.
- Szczegóły listy: krótkie wartości (do 60 znaków, bez nowych linii, nie `text`) w siatce etykieta / wartość, długie, listy i tabele pod nią jak dotąd. Pod tytułem: "Kopiuj adres" (kopiuje `rodzaj/id`) i strzałki do poprzedniej i następnej pozycji widocznej listy.
- Nowy projekt: tryby "Pusty", "Z szablonu", "Kopia" jako karty z jednym zdaniem opisu; wybór źródła pojawia się wewnątrz zaznaczonej karty.
- Znaleziska wczytania: liczniki "Błędy" i "Ostrzeżenia" na górze, potem grupy według poziomu. Pozycja z plikiem ma "Kopiuj ścieżkę", pozycja z `kind` i `id` ma "Pokaż rodzaj/id" (przejście do widoku z bytem). Pusty stan podpowiada komendę `check`.

## Powłoka: paleta poleceń i skróty (oba motywy)

Nowe okna powłoki są montowane portalem do `body`, poza kontenerami porównywanymi z wzorcem, i nie istnieją w DOM, dopóki użytkownik ich nie wywoła. Stan "które okno jest otwarte" trzyma `src/features/shortcuts/model/shell-overlays.ts` (jedno okno naraz: paleta, skróty, znaleziska, nowy projekt).

- **Paleta** (`src/features/command-palette/`): `Ctrl+K` / `⌘K` (także z pola tekstowego; przełącza) albo `/` poza polem tekstowym. Bez zapytania pokazuje widoki, projekty i polecenia; z zapytaniem dodatkowo byty z indeksu projektu (`findEntities`, do 40 wyników) pogrupowane według rodzaju. Każda grupa ma licznik, wynik ma tytuł z podświetlonym dopasowaniem, opis i dopisek (rodzaj, "dopasowano: pole", stan). Strzałki zmieniają wynik, Enter otwiera, Escape zamyka; fokus wraca do elementu sprzed otwarcia. Wybór bytu woła `navigate` (widok, który pokazuje rodzaj; dla przełącznika dodatkowo panel szczegółów).
- **Skróty** (`?` poza polem tekstowym, menu projektu, paleta): okno z listą w kolumnach; lista jest w `src/features/shortcuts/constants/shortcut-groups.ts`.
- Skróty globalne nie działają w polach tekstowych (poza `Ctrl+K`), przy otwartym oknie modalnym ani menu projektu i nie zajmują klawiszy płótna (`+`, `=`, `-`, `0`). `J` / `K` działają tylko w widoku listy.
- Menu projektu ma pozycje "Szukaj…" i "Skróty klawiszowe" z podpowiedzią klawiszy; przy co najmniej 8 projektach nad listą pojawia się pole filtra.
