# Wzorce UI z Mobbin dla Product Blueprint

Data: 2026-12-03. Źródło: Mobbin (platforma web), 16 zapytań, 128 obejrzanych ekranów. Punkt odniesienia: zrzuty `docs/parity/tool/`, `docs/parity/minimal/`, `docs/parity/minimal-dark/` oraz `docs/specs/ui-theme.md`. Przenosimy wzorce i zasady, nie wygląd marek, logotypy ani treści.

## 1. Streszczenie: wzorce warte przeniesienia

1. **Paleta poleceń z grupami i stopką skrótów** (Vapi, StackAI, Juicebox). U nas: jedno miejsce, z którego da się skoczyć do dowolnego bytu, widoku, projektu i motywu bez szukania po zakładkach i drzewie.
2. **Filtry jako "pigułki" z wartością i krzyżykiem** (Twenty, Navattic, Airtable). U nas: na liście od razu widać, które z czterech filtrów są aktywne, i jednym kliknięciem się je zdejmuje.
3. **Pusty wynik filtra z przyciskiem "Wyczyść filtry"** (Delphi, OpenSea, Grain). U nas: "0 pozycji" przestaje być ślepym zaułkiem.
4. **Panel szczegółów jako siatka etykieta / wartość** (Twenty, Origin, OpenAI Platform). U nas: pola bytu w panelu listy czytają się jak karta, a nie jak strumień nagłówków.
5. **Powiązania pogrupowane kierunkiem z licznikiem** (Tana "Mentioned in", Unify "Linked records", Twenty relacje). U nas: sekcja powiązań mówi wprost "wskazuje" i "wskazywany przez", z liczbą i rodzajem przy każdej pozycji.
6. **Przełączniki funkcji: tytuł, opis, stan po lewej, grupy z nagłówkiem** (Braintrust, Retool, 15Five). U nas: panel funkcji w motywie minimalnym czyta się szybciej, stan jest widoczny na pierwszy rzut oka.
7. **Zwarta grupa kontrolek płótna z odczytem procentu** (WRITER, Asana, n8n). U nas: pasek zoomu wygląda jak jedna kontrolka, procent nie skacze przy zmianie cyfr.
8. **Statusy jako kropka plus etykieta** (Gusto, Remote, Slite). U nas: kolumna stanu na liście i plakietki w dokumencie migracji dają się skanować kolorem, bez krzykliwych teł.
9. **Pasek liczników na górze dokumentu** (Slite, Workable, Searchable). U nas: dokument migracji i lista znalezisk zaczynają od podsumowania liczbowego.
10. **Lista problemów pogrupowana poziomem z licznikami w zakładkach** (Supabase Security Advisor, Semrush). U nas: znaleziska wczytania dzielą się na błędy i ostrzeżenia, każde z odnośnikiem do pliku lub bytu.
11. **Dialog skrótów klawiszowych w kolumnach z klawiszami w ramkach** (Subframe, Fabric, Mercury). U nas: skróty narzędzia (płótno, panele, paleta) są odkrywalne pod `?`.
12. **Tworzenie projektu: opcje źródła jako karty z opisem** (Frame.io, Motion, Maze). U nas: "Pusty / Z szablonu / Kopia" przestaje być trzema gołymi radiami bez wyjaśnienia.
13. **Wiersze tabeli o stałej wysokości, tekst ucinany wielokropkiem** (Attio, Twenty, Toggl Track). U nas: lista bytów nie łamie "System zewnętrzny" na dwie linie i mieści dwa razy więcej wierszy.
14. **Ciemny motyw z warstwami powierzchni zamiast cieni** (Quo, Vapi, Neon). U nas: potwierdza obrany kierunek `minimal-dark`; dopracowujemy tylko kontrast linii i stan zaznaczenia.
15. **Drzewo z chevronami i liniami wcięć** (hilos, Fibery). U nas: lista spoza wzorca (tryb drzewa w widoku listy) zyskuje czytelną hierarchię.

## 2. Obszary

### 2.1 Wizualizator schematu bazy (ERD na płótnie)

- [Supabase, Schema Visualizer](https://mobbin.com/screens/c85a4e1b-6afe-431f-843f-fa561d034234?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): ciemne płótno w kropki, karty tabel z paskiem tytułu i menu, wiersz kolumny = ikona klucza, nazwa, typ wyrównany do prawej monospace. Legenda ikon (Primary key, Identity, Unique, Nullable) przypięta na dole płótna, minimapa w prawym dolnym rogu, przycisk "Auto layout" w prawym górnym.
- [Vercel, Neon schema](https://mobbin.com/screens/817a3207-0185-423e-9313-37472ef382f9?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): jasna wersja tego samego: czarny pasek nagłówka karty, typy szare, krawędzie ortogonalne kończą się kropką przy kolumnie.
- [Twenty, Data model](https://mobbin.com/screens/5cef3d3f-8af5-4353-9da9-e2d955a6ebb1?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): karty obiektów z licznikiem rekordów, długie listy pól zwinięte do "7 fields" z chevronem; zoom +/-, dopasuj, blokada w małej grupie w lewym dolnym rogu.

Zasada: typ kolumny i znaczniki kluczy to drugi plan (szary, mono, wyrównany do prawej), nazwa to pierwszy plan; legenda znaczników żyje na płótnie, nie w głowie użytkownika.

U nas (`model-default`, `model-feature-details`): karty tabel już mają ten układ (nazwa, typ po prawej, odznaki PK/FK/UQ), a motyw minimalny zdjął z odznak ramki. Brakuje legendy odznak i stylu "dopasowane do krawędzi" dla kolumn FK.

Decyzja: **przenosimy** spójność drugiego planu (typy i opisy kolumn w `--m-text-3`, mono jak dziś) w koszyku A. **Nie przenosimy** legendy ani zwijania pól: zmieniłyby DOM `#bp-viewport` i wysokości kart, które mierzy układ planszy.

### 2.2 Edytor przepływów i diagram węzłów z panelem bocznym

- [Twenty, Workflow](https://mobbin.com/screens/539342b6-0804-4bdb-ac10-719181d348a3?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): węzły to małe karty z mikro etykietą rodzaju ("Trigger", "Action") nad tytułem; zaznaczony węzeł ma niebieską ramkę i tło; panel po prawej z nagłówkiem (ikona, nazwa, rodzaj) i zakładkami.
- [Attio, Workflow runs](https://mobbin.com/screens/2f19fa4d-3b46-4a97-89f8-2b75fe045848?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): status kroku jako mała pigułka nad kartą ("Triggered", "Completed"), łączniki z kropkami na końcach, zoom jako jedna pigułka na dole środka.
- [Flodesk, Design workflow](https://mobbin.com/screens/daf1786d-d41f-4cfd-8cf4-4ee3b9c45519?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): gałęzie oznaczone kolorowymi pigułkami "Yes"/"No" na linii, zaznaczony węzeł z przerywanym obrysem, panel bez ozdobników.
- [Quo, Call flow](https://mobbin.com/screens/e444f1f6-e296-4b8f-a60b-f1618b0ee627?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) (ciemny): etykiety przejść jako pigułki na liniach ("During hours", "Fallback"), karty kroków o jednym poziomie tła.

Zasada: etykieta przejścia czyta się jako pigułka na linii, a nie luźny tekst; rodzaj węzła to mikro nagłówek wersalikami nad tytułem; zaznaczenie to obrys, nie cień.

U nas (`flows-compact-selected`): nasze węzły mają już mikro nagłówek ("EKRAN · NOWY PANEL"), zaznaczenie jako obrys z odstępem, a panel węzła ma ten sam układ nagłówka. Etykiety przejść ("Zapłać", "Zaznacz i zapłać") są gołym tekstem na linii, w motywie minimalnym jasnoszarym i trudnym do odczytania przy 67%.

Decyzja: **przenosimy** etykiety przejść jako pigułki (tło `--m-surface`, linia `--m-line`, promień pełny) w koszyku A, o ile etykiety są elementami HTML, a nie tekstem SVG (do sprawdzenia przed wdrożeniem; w SVG wystarczy `paint-order: stroke` z kolorem tła jako obwódką). **Nie przenosimy** kropek na końcach krawędzi (zmiana markerów SVG wzorca).

### 2.3 Lista flag funkcji z przełącznikami i grupami

- [Braintrust, Feature flags](https://mobbin.com/screens/12f141bb-d3ff-4d6f-b6cb-0df4cc845489?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): przełącznik po lewej, obok pogrubiony tytuł i jedna linia opisu szarym; grupa ma nagłówek z opisem; bez ramek wokół wierszy, rytm z odstępów.
- [Retool, Beta](https://mobbin.com/screens/0aa5dd2e-64ec-435a-a894-6899c8733680?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): ten sam układ, bardzo gęsty (ok. 32 px na wiersz), włączone przełączniki wyróżnione kolorem, wyłączone prawie niewidoczne.
- [15Five, Features](https://mobbin.com/screens/f9e5b8f3-f0c3-4337-b83f-a8f97470d4cf?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): grupy z nagłówkiem i kolumną "Status", akcja "Configure" po prawej w każdym wierszu.
- [Buffer, Beta Features](https://mobbin.com/screens/4b741547-5691-479c-a314-e484131f7426?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): przełącznik grupy nad listą przełączników pozycji.

Zasada: stan jest pierwszą rzeczą w wierszu (po lewej), tytuł drugą, opis trzecią; akcja szczegółów to tekstowy link po prawej; grupy oddziela nagłówek, nie ramka.

U nas (`model-feature-details`, panel "Funkcje"): wiersz ma pole wyboru po lewej, tytuł, opis "+4 kolumny", plakietkę "6 do ustalenia" i link "Szczegóły" po prawej, czyli dokładnie ten wzorzec. Grupy są zwijane z licznikiem "3/7". Różnica: pole wyboru 13 px jest drobne, a liczniki grup są szare jak opisy.

Decyzja: **przenosimy** w koszyku A: pole wyboru w `#bp-features` jako przełącznik (`appearance: none`, 26x15 px, kciuk przez `::before`, kolor włączenia `--m-accent`), licznik grupy z włączonymi > 0 w `--m-text` i grubszy, nagłówek otwartej grupy przyklejony (`position: sticky`) przy przewijaniu. **Nie przenosimy** przełącznika grupy (Buffer): wymaga nowego DOM i zmienia semantykę wyborów.

### 2.4 Panel boczny szczegółów rekordu

- [Twenty, Tasks z panelem](https://mobbin.com/screens/ededb987-eca2-4c04-b352-545c2b874c02?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): nagłówek panelu (ikona, nazwa, "Created about 2 hours ago"), zakładki Home / Timeline / Files, sekcje "General" i "System" zwijane, pola jako siatka: ikona i etykieta szarym w lewej kolumnie, wartość w prawej. Stopka z "Options" i "Open" plus skróty klawiszowe.
- [Origin, Transaction](https://mobbin.com/screens/a6bd5cdc-2251-4231-9cd4-c459aa708dfa?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): pola w jednej karcie z podziałkami, etykieta po lewej, wartość po prawej z chevronem, gdy prowadzi dalej.
- [Unify, Person details](https://mobbin.com/screens/f7fd6d02-9f27-44eb-95d7-1bee6e223df0?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): strzałki góra / dół w nagłówku panelu do przechodzenia po rekordach listy bez zamykania.
- [Airwallex, Invoice](https://mobbin.com/screens/29229f34-803e-4eb1-9f93-e385d9a42632?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): status jako plakietki obok tytułu, ikona kopiowania przy identyfikatorze.

Zasada: panel to karta rekordu: nagłówek z nazwą i rodzajem, potem siatka etykieta / wartość, długie teksty pod siatką; nawigacja po sąsiednich rekordach bez zamykania panelu.

U nas: panel funkcji i panel szczegółów płótna są we wzorcu (nie ruszamy DOM). Panel listy (`product-model-list`, część spoza wzorca) układa pola jako nagłówek wersalikami nad wartością ("NAME / organizations", "SUMMARY / ..."), co przy kilku polach daje długi słup; identyfikator nie ma kopiowania.

Decyzja: **przenosimy** do koszyka C: siatka etykieta / wartość w `features/list-view/components/details-fields.tsx` (krótkie wartości w dwóch kolumnach, długie i tabele pod spodem pełną szerokością), przycisk kopiowania identyfikatora w nagłówku, skróty `J` / `K` (albo strzałki przy fokusie na liście) przechodzące do poprzedniego i następnego wiersza. **Nie przenosimy** zakładek w panelu: nasz panel ma mało sekcji, zakładki ukryłyby powiązania.

### 2.5 Tabela danych z filtrami, sortowaniem i panelem

- [Twenty, Companies](https://mobbin.com/screens/b403408e-b983-4cd2-898c-708a2e962ad2?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): aktywne filtry jako pigułki "Address: United States ×" nad tabelą, "+ Add filter", sortowanie w rozwijanym menu z wyszukiwarką pól; wiersze 32 px, liczniki "Count all 3" pod kolumnami.
- [Navattic, Visitors](https://mobbin.com/screens/ec4931ac-c3ca-46cd-8d07-39ffd02e22a9?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): pasek filtrów z pigułką "Events: Engaged ×", "+ Add filter", "Clear"; stopka "1-6 of 6".
- [Airtable, Projects](https://mobbin.com/screens/094fb0f9-a0ce-4c53-abc4-a9a25c2a4644?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): filtr wielokrotnego wyboru z polami wyboru i kolorowymi pigułkami statusu w samej liście opcji.
- [Attio, Companies](https://mobbin.com/screens/3c2d207c-037e-495b-b6c8-50fe3045ed0c?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): menu nagłówka kolumny (sortuj rosnąco, malejąco, ukryj), wiersze jednej linii z wielokropkiem.

Zasada: aktywny filtr ma być widoczny jako stan (inne tło, wartość w etykiecie, krzyżyk), nieaktywny ma znikać w tle; wiersz to jedna linia o stałej wysokości; licznik wyników żyje przy filtrach.

U nas (`product-model-list`): cztery natywne `select` z etykietami RODZAJ / STAN / ETAP / KONCEPT i licznik "36 / 36 pozycji". Aktywny filtr wygląda identycznie jak nieaktywny. Kolumny RODZAJ i STAN łamią "System zewnętrzny" na dwie linie, więc wiersze mają różną wysokość i ekran mieści ok. 20 pozycji. Stan to goły tekst.

Decyzja: **przenosimy** do koszyka C: (a) `select` z wartością inną niż "Wszystkie" dostaje klasę aktywną (tło `--m-accent-bg` albo pastel, pogrubiona wartość) i obok przycisk "Wyczyść filtry", gdy cokolwiek jest aktywne; (b) `white-space: nowrap` plus `text-overflow: ellipsis` z `title` dla kolumn krótkich (nazwa, rodzaj, stan, etap), opis może się zawijać do dwóch linii (`-webkit-line-clamp: 2`); (c) stan jako kropka plus etykieta (patrz 2.12); (d) wskaźnik sortowania w nagłówku, jeśli `sort-rows.ts` jest już podpięty pod kliknięcie nagłówka. **Nie przenosimy** pigułek zamiast `select` ani konstruktora warunków (Calendly): cztery stałe filtry z konfiguracji widoku wystarczą, a natywne `select` są dostępne z klawiatury za darmo.

### 2.6 Paleta poleceń (Ctrl+K)

- [Vapi, Search pages](https://mobbin.com/screens/593d7acd-2e16-4365-bcd6-02ce52f48f3b?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) (ciemny): grupy "Actions", "Recent", "All Pages"; wynik = ikona, nazwa, szary dopisek z nazwą sekcji ("Build"); stopka "↑↓ to navigate, ↵ to select" i licznik "14 results".
- [StackAI, Search](https://mobbin.com/screens/bbcc94bb-f535-4dca-8532-56b135fce5c3?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): wynik w dwóch liniach (nazwa i opis), rodzaj ("Tab") wyrównany do prawej, stopka z akcjami "Select / Open / Copy link".
- [Juicebox, Search](https://mobbin.com/screens/84169c57-5cd6-4495-bb71-93d37266f4c4?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): aktywny wynik z paskiem akcentu po lewej, nagłówki grup wersalikami, "Tab to jump sections".
- [Hex, Search](https://mobbin.com/screens/884a0de0-54eb-4fec-a6a1-6746a6fcc0ef?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): podświetlenie dopasowanego fragmentu w tytule, filtry rodzaju jako pigułki pod polem.
- [Mintlify, Search](https://mobbin.com/screens/7c7ad31f-9dfe-4be7-83d7-6002fe31d4d0?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "ESC" jako klawisz w polu, wynik z okruszkiem ścieżki pod nazwą.

Zasada: jedno pole, wyniki w grupach po rodzaju, wynik ma nazwę, rodzaj i kontekst (okruszek), aktywny wiersz wyraźny, stopka uczy klawiszy; Escape zamyka i oddaje fokus.

U nas: nie ma globalnego wyszukiwania. Narzędzie ma już indeks projektu w przeglądarce (`entities/project/model/load-actions.ts` buduje `buildProjectIndex`) i zapytanie `findEntities(index, text, kind)` w `core/index/queries/find-entities.ts` (używane przez CLI `find`) oraz `fold-text.ts` do porównań bez polskich znaków. Nawigację do bytu robi już `resolveGo` w `features/details/model/resolve-go.ts`.

Decyzja: **przenosimy** jako główny punkt koszyka B. Grupy: byty (po rodzaju z definicji rodzajów projektu), widoki (zakładki), projekty z rejestru, polecenia (motyw, "Pokaż znaleziska", "Nowy projekt", "Skróty klawiszowe"). Dopasowanie podświetlone, licznik wyników, stopka z klawiszami. Element montowany w `Workspace` obok `FindingsPanel`, poza `#bp-viewport` i pozostałymi kontenerami porównywanymi, renderowany tylko po Ctrl+K / Cmd+K albo `/`.

### 2.7 Przełącznik obszaru roboczego / projektu

- [Braintrust, Project menu](https://mobbin.com/screens/bfa1ccd9-b5d6-4159-a207-6db65cb7b350?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): pole "Find project" na górze listy, bieżący projekt z ptaszkiem, podmenu akcji (Edit, Pin, Copy project ID, Delete), "+ Create project" na dole za linią.
- [Obvious, Workspace menu](https://mobbin.com/screens/8769cfea-eb2d-4a66-b3da-c7efaeb78ead?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): menu konta z sekcjami rozdzielonymi liniami, "Switch Workspace" jako podmenu, "Keyboard Shortcuts" jako pozycja menu.
- [[untitled], Projects](https://mobbin.com/screens/8bcc95c5-66df-47bc-9891-ade7e7898672?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): okno z wyszukiwarką i "Create new project" jako pierwszą pozycją listy.

Zasada: lista projektów ma filtr, gdy jest ich więcej niż kilka; bieżący oznaczony ptaszkiem; tworzenie na końcu za separatorem; skróty i ustawienia jako zwykłe pozycje tego samego menu.

U nas: menu projektu ma projekty, "Nowy projekt" i sekcję "Wygląd", obsługę klawiatury z `ui-theme.md`. Brak pola filtra i pozycji "Skróty klawiszowe".

Decyzja: **przenosimy** do koszyka B pozycje "Szukaj... Ctrl+K" i "Skróty klawiszowe ?" w menu projektu (z podpowiedzią klawisza po prawej) oraz pole filtra pokazywane dopiero przy więcej niż 7 projektach. Menu leży w pasku zakładek: pozycje dopisujemy wewnątrz rozwijanego menu (`project-menu.tsx`), które nie jest czytane przez test, przycisk projektu bez zmian.

### 2.8 Modal tworzenia projektu z szablonem

- [Frame.io, Create New Project](https://mobbin.com/screens/bc873666-007d-4367-9bca-f9cba55064f2?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): lista kart szablonów (miniatura, nazwa, jedno zdanie opisu), zaznaczona karta z obrysem akcentu; "Blank, Start from scratch" jako pierwsza karta; po prawej podgląd i ustawienia.
- [Motion, Create project](https://mobbin.com/screens/eea2e5b7-d3fa-40f6-8c43-858cb9e5f232?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): wyszukiwarka szablonów, przycisk "Create project from scratch" obok, szablony w grupach z nagłówkami.
- [Maze, Create a new maze](https://mobbin.com/screens/583f1e14-e8df-40a3-bcca-9475b14246f4?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "Start from scratch" jako szeroki wiersz nad siatką szablonów, kategorie z licznikami w lewej kolumnie.
- [Wrike, Create project](https://mobbin.com/screens/ea5fc0aa-217d-4e26-82db-5aae7b0836a7?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): nazwa projektu jako pierwsze pole z fokusem, wybór widoku domyślnego jako karty z ikoną i jednym zdaniem.

Zasada: każda opcja źródła mówi jednym zdaniem, co powstanie; wybór źródła i jego parametr (który szablon, który projekt) są blisko siebie; przycisk główny opisuje wynik.

U nas (`product-model-new-project`): pola Nazwa i Identyfikator katalogu (identyfikator wylicza się z nazwy, `use-new-project-form.ts`), grupa "Zawartość" z trzema radiami bez opisów, lista źródeł pojawia się po wyborze trybu, przyciski Anuluj / Utwórz.

Decyzja: **przenosimy** do koszyka B: radia jako karty (cały wiersz klikalny, tytuł plus jedno zdanie: "Pusty: same pliki startowe, bez rodzajów i widoków", "Z szablonu: rodzaje, widoki i przykładowe byty z wybranego szablonu", "Kopia: rodzaje i widoki innego projektu, bez bytów"), pole źródła wewnątrz zaznaczonej karty, identyfikator jako podgląd "katalog: `projects/<id>`" z przyciskiem "Zmień" zamiast drugiego pustego pola na starcie. **Nie przenosimy** galerii z miniaturami: szablonów jest kilka, a obrazki trzeba by utrzymywać.

### 2.9 Tryb ciemny w narzędziach na płótnie i panelach danych

- [Quo, Call flow](https://mobbin.com/screens/e444f1f6-e296-4b8f-a60b-f1618b0ee627?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): trzy poziomy powierzchni (tło, panel, karta), linie ledwo jaśniejsze od panelu, akcent tylko na etykietach przejść.
- [Vapi, Chat Details](https://mobbin.com/screens/99887a60-dc99-45e3-bfca-ff6788010578?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): panel ze stosem kafli o obramowaniu 1 px, identyfikatory w mono, wyróżnienie statusu cienką ramką w kolorze ("Streaming").
- [Neon, Tables](https://mobbin.com/screens/34783332-c355-4ce4-9047-69af04f9124f?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) i [Supabase, Schema Visualizer](https://mobbin.com/screens/c85a4e1b-6afe-431f-843f-fa561d034234?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): typy kolumn w ciemnym motywie są przygaszone, nazwy jasne; zaznaczony element listy ma wyraźnie jaśniejsze tło, nie tylko ramkę.
- [Toggl Track, Projects](https://mobbin.com/screens/f3a21e0d-2958-4cab-80cc-c80522e7c65a?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): tabela w ciemnym motywie bez pasków zebry, podziałki 1 px, nagłówek wersalikami mniejszym stopniem.

Zasada: głębia z poziomów tła, nie z cieni; jeden akcent; zaznaczenie to jaśniejsza powierzchnia plus obrys, bo w ciemnym sam obrys ginie.

U nas (`minimal-dark/*`): tokeny już idą tą drogą (tło `#121211`, panel `#1b1b19`, zaznaczenie `#2f2e2b`). Na zrzucie `flows-full-branch` przy 15% węzły zlewają się z tłem, bo obramowanie `#2e2d2a` jest prawie równe panelowi. Zaznaczony wiersz drzewa ("Logowanie") jest czytelny.

Decyzja: **przenosimy** do koszyka A: obramowanie kart i węzłów w ciemnym o jeden stopień jaśniejsze (`--m-line` w stronę `#3a3935`) przy zachowaniu 1 px, zaznaczony węzeł dostaje dodatkowo tło `--m-surface-selected`. Wymaga sprawdzenia kontrastu (linia nie niesie tekstu, wymóg 3:1 dla elementów graficznych względem tła płótna).

### 2.10 Kontrolki płótna (zoom, dopasuj, minimapa, legenda)

- [WRITER, Blueprints](https://mobbin.com/screens/38c59932-46a7-49a6-a7a2-d9ae9759fb65?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): minimapa i pasek zoomu w jednym kafelku w lewym dolnym rogu: siatka, minus, "63%", plus, cofnij, dopasuj; ikony, nie słowa.
- [Asana, Strategy map](https://mobbin.com/screens/964142d0-5d67-4ff1-a9dd-3dca5288099f?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): grupa ikon w prawym dolnym rogu w jednym obramowaniu z podziałkami.
- [n8n, Editor](https://mobbin.com/screens/5b9c4929-8739-45e6-9e90-71a37264845f?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): kwadratowe przyciski ikon z osobnymi ramkami, główna akcja jako duży przycisk na środku.
- [Luma, menu ustawień](https://mobbin.com/screens/0364836a-c410-4447-9cd2-450d4063fe31?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "Show Minimap" i "Keyboard Shortcuts" jako przełączniki w menu.

Zasada: kontrolki płótna to jedna zwarta grupa z podziałkami; odczyt procentu ma stałą szerokość; minimapa jest opcjonalna i włączana z menu.

U nas: pasek "- 100% + Reset Dopasuj Ułóż" w lewym dolnym rogu, przyciski tekstowe; w minimalnym jedna karta z cienką linią.

Decyzja: **przenosimy** do koszyka A: `font-variant-numeric: tabular-nums` i minimalna szerokość dla procentu, cienkie podziałki między przyciskami (`border-left: 1px solid var(--m-line-soft)`), wyrównana wysokość przycisków. **Nie robimy** ikon zamiast słów (zmiana tekstów, a teksty są porównywane 1:1). Minimapa: patrz rozdział 4.

### 2.11 Powiązania i odwołania wsteczne

- [Tana, dokument z panelem Backlinks](https://mobbin.com/screens/667840c0-0cf6-4ee7-92b7-af4f52f1c979?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): sekcja "Backlinks" zwijana, pozycja "Mentioned in" z nazwą dokumentu, datą i ikoną; pusty stan zmian jako ikona i jedno zdanie.
- [Notion, ustawienia strony](https://mobbin.com/screens/5e7e723d-8a09-4a0b-ac77-58cd66bce4e5?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): "Backlinks: Show on hover", czyli odwołania wsteczne jako licznik przy tytule rozwijany na żądanie.
- [Unify, Linked records](https://mobbin.com/screens/f7fd6d02-9f27-44eb-95d7-1bee6e223df0?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): powiązania jako mała tabela (rekord, typ, źródło), pusty stan "No linked records to show" z wyjaśnieniem skąd biorą się powiązania.
- [Twenty, rekord z relacjami](https://mobbin.com/screens/ededb987-eca2-4c04-b352-545c2b874c02?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): pole "Relations" z chipem rekordu i ołówkiem.

Zasada: kierunek (wychodzące / przychodzące) jest nagłówkiem grupy, każda pozycja ma rodzaj, grupa ma licznik; przy wielu pozycjach pokazujemy kilka i "pokaż wszystkie"; pusty stan mówi, skąd biorą się powiązania.

U nas: panel listy ma "ODWOŁUJĄ SIĘ TUTAJ 2" z kaflami i rodzajem po prawej (`product-model-list`); panel płótna architektury ma "POWIĄZANIA: Wskazuje / Wskazywany przez" z grupami po rodzaju i licznikiem (`product-model-relations`). To już ten wzorzec. Słabsze miejsca: rodzaj "odwołanie" stoi obok nazwy grupy tym samym szarym, kafle w klasycznym motywie mają ramki jak pola formularza, przy dziesiątkach odwołań lista nie ma limitu.

Decyzja: **przenosimy** do koszyka C (`features/details/components/relations-block.tsx`, `relations-group.tsx`, `features/list-view/hooks/use-list-relations.ts`): jedna nazwa sekcji dla obu paneli ("Powiązania" z podsekcjami "Wskazuje" i "Wskazywany przez"), limit 5 pozycji na grupę z przyciskiem "Pokaż wszystkie (n)", strzałka "→" przy najechaniu na pozycję, pusty stan "Nic tu nie wskazuje. Powiązania powstają z pól odwołań w plikach bytów.". W motywie klasycznym kafle bez ramek formularza (tło `#f6f6f6`, jak przyciski "dokąd" wzorca).

### 2.12 Strona dokumentu z tabelami i plakietkami statusu

- [Slite, Knowledge Management](https://mobbin.com/screens/02f1e2bb-d14e-4568-9863-40a08a42c598?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): rząd kafli liczników nad tabelą ("0 My outdated docs"), status w tabeli jako obrysowana pigułka z ikoną ("Verified", "Not verified").
- [Gusto, Documents](https://mobbin.com/screens/2a4319d4-c9f9-40df-84ee-3a9023c180bd?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): status jako kolorowa kropka plus słowo, data pod spodem szarym.
- [Remote, Templates](https://mobbin.com/screens/40eba2e1-b5b9-411c-89e6-ee3907c646e4?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): rodzaj jako mała pigułka wersalikami w pastelu, stan jako kropka "Live".
- [Workable, dokument z postępem](https://mobbin.com/screens/f75adf90-0afa-4ba5-bded-69b762d28fbd?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): cztery kafle liczników (postęp, oczekujące, zakończone, razem) nad listą.

Zasada: rodzaj = pigułka (kategoria), stan = kropka plus słowo (cykl życia); liczniki zbiorcze nad treścią; tekst ciągły ma ograniczoną szerokość wiersza.

U nas (`migration-top`): tytuł, opis, chipy źródeł, karta "Kolejność migracji" z numerowaną listą; każda pozycja ma tytuł, opis i wiersz "Sprawdzenie: ..." mniejszym stopniem. Wiersze ciągną się na całą szerokość 1100 px (ok. 180 znaków), "Sprawdzenie" jest tylko mniejsze, nie wyodrębnione.

Decyzja: **przenosimy** do koszyka A (pod `#bp-migration-layer`, sam CSS): `max-width: 72ch` dla akapitów i opisów kroków przy zostawieniu tabel na pełnej szerokości, wiersz "Sprawdzenie" jako cytat z lewą linią 2 px `--m-line-strong` i wcięciem, numery listy `tabular-nums` w kolorze `--m-text-3`, plakietki statusu w stylu kropka plus słowo tam, gdzie wzorzec ma już osobną klasę statusu. **Nie przenosimy** kafli liczników do dokumentu migracji (nowy DOM w porównywanym kontenerze). Kropka plus słowo trafia też do kolumny stanu listy (koszyk C).

### 2.13 Stany pustki i błędy walidacji

- [Supabase, Security Advisor](https://mobbin.com/screens/e3ac7f2c-bdd0-42a4-ac13-76fb893fd06d?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): zakładki "Errors 2 / Warnings 7 / Info 8" z kolorową flagą, tabela: rodzaj problemu, obiekt, opis; przycisk "Rerun linter" i link "How are these suggestions generated?".
- [Semrush, Site Audit Issues](https://mobbin.com/screens/0f5eb2f2-aa33-4170-998c-0754c86f0b82?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): grupy Errors / Warnings / Notices z kolorową linią nad grupą i licznikiem, każda pozycja to link do miejsca i "How to fix".
- [Copy.ai, Workflow z błędem](https://mobbin.com/screens/9b4cd410-9651-469d-8983-92019219bd75?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): węzeł z błędem ma czerwoną ramkę i kropkę, panel zaczyna od czerwonej karty z listą braków.
- [Delphi, Audience pusty](https://mobbin.com/screens/14f1556c-eba4-427e-aa8d-8bb7c20008c8?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [OpenSea, No results](https://mobbin.com/screens/45a834a8-d95b-43fe-8420-7f0660bb528b?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [Grain, No data](https://mobbin.com/screens/2566e9b2-62bf-458b-b492-b925b45a6c23?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): ikona, jedno zdanie co się stało, jedno co zrobić, przycisk "Clear filters".

Zasada: problemy grupujemy poziomem z licznikiem, każdy prowadzi do miejsca (plik, ścieżka, byt); pusty wynik nazywa przyczynę i daje akcję cofającą ją.

U nas: `widgets/workspace/findings-panel.tsx` pokazuje płaską listę: poziom słowem, komunikat, plik i ścieżka; pusty stan "Brak błędów i ostrzeżeń.". Lista bytów przy zerze wyników: do sprawdzenia, czy jest komunikat z akcją.

Decyzja: **przenosimy** do koszyka B: znaleziska w dwóch grupach (Błędy n, Ostrzeżenia n) z kolorowym znacznikiem poziomu, plik i ścieżka w mono z przyciskiem kopiowania ścieżki (agent albo człowiek wkleja ją do edytora), pozycja z bytem jako link przez `resolveGo`, pusty stan z ikoną ptaszka i zdaniem "Projekt wczytał się bez uwag. Pełną walidację uruchomisz komendą `node bin/blueprint.mjs check <katalog>`.". Do koszyka C: pusty wynik filtrów listy "Żadna pozycja nie pasuje do filtrów." z przyciskiem "Wyczyść filtry". **Nie przenosimy** czerwonych ramek na węzłach płótna (zmiana DOM porównywanych widoków).

### 2.14 Drzewo / outline z rozwijaniem i filtrem gałęzi

- [hilos, Docs](https://mobbin.com/screens/1f2a4f64-13aa-46b5-8769-53a7159c18b5?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): chevron przy folderach, wcięcie 12 px na poziom, ikony rodzaju, licznik "Docs 6" przy tytule.
- [Fibery, Workspace tree](https://mobbin.com/screens/e8c02f4c-3991-4a96-aaaf-38ed64b1a891?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): gęste drzewo z chevronami i kolorowymi ikonami typów, obok wyniki "Recent items" z okruszkiem "Product Design > Clients".
- [Productboard, Initiatives](https://mobbin.com/screens/ad3122b5-8ffb-4926-95ba-8a08255c325b?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): grupy z licznikiem "(2)", chevron zwijania, "Create initiative" na końcu.

Zasada: hierarchię niesie chevron i stałe wcięcie, a nie tylko odstęp; wynik wyszukiwania pokazuje ścieżkę w drzewie jako okruszek.

U nas (`flows-compact-selected`, "Mapa ekranów"): drzewo z wcięciami 10 px na poziom, bez chevronów i linii; zaznaczona gałąź na szarym tle. To kontener `#bp-flow-index` (porównywany), więc DOM zostaje.

Decyzja: **przenosimy** do koszyka A delikatne linie wcięć, o ile poziom jest odczytywalny z klasy albo stylu inline (np. `background-image: linear-gradient` w kolorze `--m-line-soft` na szerokości wcięcia); jeśli nie, rezygnujemy. Filtr gałęzi realizuje paleta poleceń (koszyk B): wynik ekranu ma okruszek gałęzi i po wyborze zaznacza go na mapie. W widoku drzewa spoza wzorca (`product-model-tree`, koszyk C) chevron i licznik dzieci przy węźle.

## 3. Plan wdrożenia

Szacunek: S do 30 min, M 30-90 min, L powyżej 90 min. Ryzyko dotyczy zgodności 1:1 z wzorcem (`npm run test:parity`) i sprawdzianu nakładań (`--only=overlaps --theme=minimal|minimal-dark`).

### Koszyk A: tylko motyw minimalny, czysty CSS w `TOOL/src/app/styles/theme-minimal.css`

Wszystko pod `:root[data-bp-theme=minimal]`, motyw klasyczny nietknięty, więc ryzyko dla parytetu klasycznego: zero. Ryzyko dla sprawdzianu nakładań wymienione przy punktach.

| # | Zmiana | Praca | Ryzyko | Miejsce |
| --- | --- | --- | --- | --- |
| A1 | Przełącznik zamiast pola wyboru w panelu funkcji (`appearance: none`, kciuk `::before`, stan `:checked`, `:focus-visible`, wariant ciemny) | S | niskie: panel funkcji to nakładka, nie mierzona przez układ; sprawdzić, że wiersz nie rośnie | `#bp-features input[type=checkbox]` |
| A2 | Licznik grupy funkcji z włączonymi pozycjami mocniejszy, nagłówek otwartej grupy przyklejony | S | niskie | nagłówki grup w `#bp-features` |
| A3 | Pasek zoomu: `tabular-nums`, stała szerokość procentu, podziałki między przyciskami, równe wysokości | S | brak | pasek kontrolek płótna |
| A4 | Dokument migracji: `max-width: 72ch` dla tekstu, "Sprawdzenie" jako cytat z lewą linią, numery `tabular-nums` | S | niskie: dokument nie jest układem mierzonym; wysokość strony może wzrosnąć, zrzuty `migration-*` do odświeżenia | `#bp-migration-layer` |
| A5 | Ciemny: jaśniejsze obramowanie kart i węzłów, zaznaczony węzeł z tłem `--m-surface-selected` | S | niskie: 1 px bez zmiany, tylko kolor | blok `[data-bp-scheme=dark]` |
| A6 | Etykiety przejść na ścieżkach jako pigułki albo obwódka `paint-order` w SVG | M | średnie: pigułka z paddingiem może zwiększyć pole etykiety; sprawdzić `overlaps` | etykiety krawędzi drzewa przepływów |
| A7 | Linie wcięć w "Mapie ekranów" | M | niskie, ale zależne od tego, czy poziom jest w DOM; bez tego punkt odpada | `#bp-flow-index` |
| A8 | Plakietki statusu jako kropka plus słowo tam, gdzie wzorzec ma klasę statusu | S | niskie | klasy statusów we wzorcu |

### Koszyk B: elementy powłoki wspólne dla wszystkich motywów, bez zmian DOM porównywanych widoków

Wszystko montowane w `widgets/workspace/workspace.tsx` obok `FindingsPanel` albo w rozwijanym menu projektu, poza `#bp-viewport`, `#bp-tabs [data-tab]`, `#bp-features`, `#bp-details`, `#bp-flow-index`, `#bp-node-detail`, `#bp-migration-layer`, `#bp-bar`, i renderowane dopiero po wywołaniu. Style w nowym pliku CSS funkcji, z wariantem tokenów minimalnych i palety wzorca dla klasycznego (jak `ui-theme.md`, "Części spoza wzorca").

| # | Zmiana | Praca | Ryzyko | Miejsce |
| --- | --- | --- | --- | --- |
| B1 | Paleta poleceń Ctrl+K / Cmd+K / `/`: grupy byty (po rodzaju), widoki, projekty, polecenia; podświetlenie dopasowania; strzałki, Enter, Escape, pułapka fokusu; nawigacja przez `resolveGo` i zmianę zakładki | L (rdzeń M: byty i widoki; projekty i polecenia S) | niskie: nic nie renderuje się, dopóki nie wywołana; skrót `/` nie może łapać się w polach tekstowych | nowy `features/command-palette/` (hook `use-command-palette.ts`, model wyników nad `findEntities` i `foldText`), montaż w `Workspace` |
| B2 | Dialog skrótów klawiszowych pod `?` i z menu projektu: kolumny Ogólne / Płótno / Panele, klawisze w ramkach `kbd` | S | brak | nowy komponent w `widgets/workspace/`, dane skrótów jako stała |
| B3 | Menu projektu: pozycje "Szukaj... Ctrl+K" i "Skróty klawiszowe ?" z podpowiedzią klawisza, pole filtra przy więcej niż 7 projektach | S | niskie: menu nie jest porównywane, przycisk projektu bez zmian | `features/project-switcher/components/project-menu.tsx` |
| B4 | Dialog "Nowy projekt": tryby jako karty z jednym zdaniem opisu, źródło wewnątrz zaznaczonej karty, identyfikator jako podgląd z "Zmień" | M | brak (dialog spoza wzorca); zachować obsługę klawiatury i pułapkę fokusu z `ui-theme.md` | `new-project-dialog.tsx`, `project-source-field.tsx` |
| B5 | Znaleziska: grupy Błędy / Ostrzeżenia z licznikami, plik i ścieżka mono z kopiowaniem, link do bytu, lepszy pusty stan | M | brak | `widgets/workspace/findings-panel.tsx` |

### Koszyk C: części spoza wzorca (lista, edytor, powiązania), oba motywy

| # | Zmiana | Praca | Ryzyko | Miejsce |
| --- | --- | --- | --- | --- |
| C1 | Aktywny filtr listy wyróżniony, przycisk "Wyczyść filtry", pusty wynik filtrów z tą samą akcją | S | brak | `list-toolbar.tsx`, `list-select.tsx`, `list-table.tsx`, `list-view.css` |
| C2 | Wiersze listy jednej linii dla krótkich kolumn (`nowrap`, wielokropek, `title`), opis do dwóch linii | S | niskie: zrzuty `product-model-list` do odświeżenia | `list-view.css` |
| C3 | Stan jako kropka plus słowo w tabeli i w panelu | S | brak | `field-value.tsx` albo `display-value.ts` plus CSS |
| C4 | Panel szczegółów listy: siatka etykieta / wartość dla krótkich pól, kopiowanie identyfikatora, przejście do poprzedniego / następnego wiersza | M | niskie: panel ma limit 48% szerokości przy 1000x700, siatka musi się zwinąć do jednej kolumny poniżej ok. 360 px | `details-fields.tsx`, `list-details.tsx`, `use-list-details.ts` |
| C5 | Powiązania: wspólna nazwa sekcji, limit 5 z "Pokaż wszystkie (n)", strzałka przy najechaniu, pusty stan z wyjaśnieniem | M | średnie dla panelu płótna, jeśli `relations-block.tsx` renderuje się w `#bp-details` porównywanym z wzorcem; wtedy ograniczyć się do listy i widoków spoza wzorca | `features/details/components/relations-*.tsx`, `details-relations.css`, `use-list-relations.ts` |
| C6 | Widok drzewa spoza wzorca: chevron i licznik dzieci przy węźle | S | brak | `features/tree-view/` |
| C7 | Wskaźnik sortowania w nagłówku kolumny listy | S | brak, jeśli sortowanie już działa na kliknięcie | `list-table.tsx`, `sort-rows.ts` |

## 4. Czego świadomie nie robimy

- **Zmian DOM w kontenerach porównywanych** (`#bp-viewport`, `#bp-features`, `#bp-details`, `#bp-flow-index`, `#bp-node-detail`, `#bp-migration-layer`, `#bp-bar`, zakładki): legenda odznak na płótnie, zwijanie pól kart, czerwone ramki błędów na węzłach, kafle liczników w dokumencie migracji, ikony zamiast słów w pasku zoomu. Każde z nich psuje 1:1 albo teksty porównywane z wzorcem.
- **Minimapy**: wymaga drugiego renderu płótna albo canvasu, nowego elementu na płótnie i zarządzania wydajnością przy ponad 100 węzłach. Duży koszt (L), mały zysk przy działającym "Dopasuj". Wrócić, gdy pojawi się projekt ze 100+ kartami.
- **Wyglądu marek**: gradientów, ilustracji pustych stanów, kolorowych ikon typów (Fibery, Expensify), fioletowych przycisków głównych. Motyw minimalny ma jeden akcent zarezerwowany dla elementów wniesionych przez przełącznik i tak zostaje.
- **Zakładek w panelach szczegółów** (Twenty, Unify): nasze panele są krótkie, zakładki ukryłyby powiązania i "Do ustalenia".
- **Konstruktora filtrów z warunkami** (Calendly, Hex) i pigułek zamiast `select`: cztery stałe filtry z konfiguracji widoku wystarczą, natywne `select` daje dostępność.
- **Galerii szablonów z miniaturami** (Coda, Canva, Dovetail): szablonów jest kilka, miniatury trzeba by generować i utrzymywać.
- **Paneli asystenta AI na płótnie** (Miro, Higgsfield, AirOps): agent pracuje na plikach projektu, nie w UI.
- **Fontów z sieci**: zostają fonty systemowe (`ui-theme.md`).

## 5. Komunikaty dostępu Mobbin

Każde z 15 wywołań `search_screens` w trybie `deep` zwróciło pole `ai_usage_notice` o tej samej treści (zmieniał się tylko licznik `credits_used`: od 860 do 935). Wywołanie w trybie `standard` (dialog skrótów) nie zwróciło komunikatu. Treść dosłownie:

---

**Your Mobbin AI usage is high this month**

Usage is unlimited during beta. If your usage stays at this level, you may need to purchase more credits once limits take effect. [View usage and plan options](https://mobbin.com/settings/billing-and-usage?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp)

---

Żadne wywołanie nie zostało odrzucone (brak błędów limitu, planu ani kredytów).

## 6. Co wdrożono (etap 2, 2026-12-03)

Zakres zatwierdzony przez koordynatora. Odłożone bez zmian: A6, A7, C5, C6, minimapa.

| Punkt | Wzorzec z Mobbin | Wdrożenie |
| --- | --- | --- |
| A1, A2 | Braintrust, Retool (przełącznik po lewej, grupy z nagłówkiem) | pola wyboru panelu funkcji wyglądają jak przełącznik; nagłówek otwartej grupy przyklejony; licznik grupy z włączonym przełącznikiem pogrubiony (`theme-minimal.css`) |
| A3 | WRITER, Asana (zwarta grupa kontrolek) | procent o stałej szerokości, podziałka przed "Reset" |
| A4 | Slite, Gusto (czytelny dokument) | tekst kroków do 72 znaków, "Sprawdzenie" jako wcięcie z linią |
| A5 | Quo, Neon (warstwy w ciemnym) | `--m-line` `#383733`, zaznaczony węzeł z tłem |
| A8, C3 | Gusto, Remote (kropka plus słowo) | plakietki migracji, kolumna stanu i stan w szczegółach listy |
| C1 | Twenty, Navattic, Delphi (widoczny filtr, czyszczenie) | wyróżniony aktywny filtr, "Wyczyść filtry" w pasku i w pustym wyniku |
| C2 | Attio, Twenty (wiersz w jednej linii) | krótkie kolumny w jednej linii z `title`, szerokie do dwóch linii |
| C7 | Attio (menu nagłówka) | "↕" przy najechaniu na nagłówek bez sortowania (strzałka kierunku była) |
| C4 | Twenty, Origin, Unify | siatka etykieta / wartość dla krótkich pól, "Kopiuj adres" (`rodzaj/id`), strzałki i `J` / `K` do sąsiednich pozycji |
| B1 | Vapi, StackAI, Juicebox, Hex | paleta `Ctrl+K` / `/`: byty z indeksu, widoki, projekty, polecenia; grupy z licznikami, podświetlenie dopasowania, stopka z klawiszami |
| B2 | Subframe, Fabric, Mercury | okno skrótów pod `?` |
| B3 | Braintrust, Obvious | "Szukaj…" i "Skróty klawiszowe" w menu projektu, filtr przy co najmniej 8 projektach |
| B5 | Supabase Advisor, Semrush | znaleziska z licznikami błędów i ostrzeżeń, grupy, "Kopiuj ścieżkę", "Pokaż rodzaj/id" |
| B4 | Frame.io, Maze | tryby nowego projektu jako karty z opisem, wybór źródła w karcie |

Opis zachowania: `docs/specs/ui-theme.md` (sekcje "Co zmienia się względem klasycznego", "Części spoza wzorca", "Powłoka"). Zrzuty: `docs/parity/{tool,minimal,minimal-dark}/product-model-{palette,shortcuts,findings,list-empty}.png`.
