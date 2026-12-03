# Testy porównawcze: wzorzec kontra narzędzie

Harness: `product-blueprint/tests/parity/` (Playwright, Chromium). Porównuje stronę wzorca `reference/accountant-panel/db-playground.html` z widokami narzędzia dla projektu `accountant-panel`.

## Komendy (z katalogu `product-blueprint/`)

- `npm run test:parity`: pełne porównanie wzorca z narzędziem (serwer Vite startuje sam, z tymczasową kopią `projects/`).
- `node tests/parity/run.mjs --tool-url=http://127.0.0.1:4310`: porównanie z już działającym serwerem.
- `node tests/parity/run.mjs --self`: wzorzec porównany sam ze sobą na dwóch niezależnych stronach (dowód deterministyczności ekstraktora).
- `node tests/parity/run.mjs --reference-only`: zapis oczekiwanych migawek do `tests/parity/out/reference/<stan>.json`.
- Flagi: `--only=switches,model,details,flows,migration,nav,overlaps`, `--states=N` (pierwsze N stanów z listy), `--state=default,all-on`, `--tolerance=1`, `--headed`, `--inject-diff` (test negatywny w trybie `--self`), `--theme=classic|minimal|minimal-dark|minimal-system` (narzędzie otwarte z parametrem `?theme=`; domyślnie klasyczny).
- Motyw minimalny ma inną typografię i odstępy, więc nie porównujemy go z wzorcem co do piksela: dla niego liczy się zakres `overlaps`, czyli `node tests/parity/run.mjs --only=overlaps --theme=minimal` i `--theme=minimal-dark` (0 nakładań).
- `node tests/parity/screenshots.mjs [--reference-only] [--tool-url=...] [--theme=minimal|minimal-dark]`: zrzuty do `docs/parity/reference/` i `docs/parity/tool/`, a z `--theme` do `docs/parity/minimal/` albo `docs/parity/minimal-dark/` (bez zrzutów wzorca). Do każdego katalogu narzędzia trafiają też ujęcia projektu `product-model` (`product-model-list.png`, `product-model-canvas.png`, `product-model-new-project.png`).
- `node tests/parity/pixel-diff.mjs`: porównuje piksele par `reference/<nazwa>.png` i `tool/<nazwa>.png` (tolerancja 8 na kanał), wynik w `docs/parity/pixel-diff.json`: liczba i udział różnych pikseli, ramka różnic, liczba różnic poza paskiem zakładek (lewy górny róg 450x52, gdzie narzędzie ma przycisk projektu). `npm run test:screenshots` uruchamia zrzuty i porównanie po kolei.

Wynik: podsumowanie w konsoli i `tests/parity/out/report.md` (pierwsze 50 różnic na zakres). Kod wyjścia 0 tylko przy braku różnic, błędów konsoli po obu stronach i nakładających się węzłów.

## Stany

`default` (pusty zapis), `all-off`, `all-on`, `random-01` do `random-20`. Przełączniki losuje ten sam LCG co `reference/accountant-panel/generators/tests/sweep.mjs` (ziarno 7, ta sama kolejność wywołań), pozostałe pola stanu (zakładka, tryb kart, filtr gałęzi, ekrany, panel, otwarte grupy, pozycje) osobny LCG z ziarnem 17.

## Umowa DOM

Narzędzie renderuje tę samą strukturę elementów co wzorzec. Klasy i id mają prefiks `bp-`, atrybuty `data-*` są bez zmian. Atrybuty `data-bp-*` są ignorowane (przestrzeń na potrzeby narzędzia). Stan steruje `window.blueprint.applyState(...)`, mapowanie stanu wzorca jest w `tests/parity/tool-driver.mjs`.

## Zrzuty

| Plik | Co pokazuje |
| --- | --- |
| `model-default.png` | Model bazy, stan domyślny |
| `model-feature-details.png` | Panel funkcji i szczegóły funkcji `self-signup` |
| `model-all-on-arranged.png` | Wszystkie funkcje włączone, po "Ułóż" i "Dopasuj" |
| `flows-compact-all.png` | Ścieżki, tryb zwarty, cała aplikacja |
| `flows-compact-selected.png` | Tryb zwarty, gałąź `hub`, zaznaczony węzeł `bulk-summary` |
| `flows-full-branch.png` | Tryb pełny, gałąź `login` |
| `migration-top.png` | Migracja, góra strony |
| `migration-filter-partial.png` | Migracja, filtr "Częściowo" |

Katalogi `tool/`, `minimal/` i `minimal-dark/` mają też ujęcia spoza wzorca:

| Plik | Co pokazuje | Skąd |
| --- | --- | --- |
| `product-model-list.png`, `product-model-canvas.png`, `product-model-new-project.png` | lista, plansza po "Ułóż", dialog "Nowy projekt" w projekcie `product-model` | `screenshots.mjs` |
| `product-model-relations.png` | panel szczegółów listy z blokiem "Powiązania" (`table/organizations`) | jednorazowy skrypt Playwright przy przeglądzie motywów |
| `product-model-tree.png` (tylko `tool/`) | drzewo etapów, tryb zwarty | `npm run test:views` |
| `product-model-fundament.png` (tylko `tool/`) | plansza "Fundament (E0)" bez `ui/layout.json`, po automatycznym rozmieszczeniu węzłów bez pozycji, "Dopasuj" | `npm run test:views` |
