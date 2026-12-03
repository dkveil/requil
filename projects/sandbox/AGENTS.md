# Projekt Product Blueprint: instrukcja dla agenta

Dane projektu Product Blueprint. Narzędzie to katalog `product-blueprint` z `bin/blueprint.mjs`; w domyślnym układzie (projekt obok rejestru `projects/registry.yaml`) leży pod `../../product-blueprint`. Gdy go tam nie ma, zapytaj usera o ścieżkę. `bp` = `node <narzędzie>/bin/blueprint.mjs`, uruchamiane z tego katalogu z `.` jako projektem.

- Projekt powstał z szablonu: dopasuj `project.yaml` (`id` równe nazwie katalogu, `name`, `description`) i rodzaje w `kinds/` do produktu, zanim dodasz byty (skill `blueprint-new-project`).
- Ten plik możesz uzupełnić o zasady konkretnego projektu (np. czego nie zmieniać, kto decyduje).

## Zasady

- Ścieżkę narzędzia (skrót `bp`) podaje też `INDEX.md` w nagłówku "Przepisy". Aplikacja dla człowieka: w katalogu narzędzia `npm run dev`, potem `http://127.0.0.1:4310/?project=<id>` (projekt musi być w rejestrze); widoki wymienia `INDEX.md`.
- Najpierw `INDEX.md` (mapa projektu i przepisy), potem jedna komenda `bp` albo grep w `index/*.tsv`, plik bytu na końcu. Nie czytaj plików TSV w całości.
- Edytuj tylko treść: `entities/`, `kinds/`, `views/`, `project.yaml`, `switches.yaml`, `details.yaml`, `exports/`. Nie edytuj `INDEX.md`, `FORMAT.md`, `index/` (generowane) ani `ui/` (stan aplikacji).
- Przed pierwszą edycją przeczytaj `FORMAT.md` i `index/format/<rodzaj>.md`. Zmieniaj tylko to, o co proszono.
- Po każdej edycji `bp check .`: kod 0, potem przeczytaj ostrzeżenia dotyczące Twoich plików. `check` odświeża indeks (także po zmianie tego pliku).

## Skille

`<narzędzie>/.claude/skills/blueprint-*/SKILL.md`: `blueprint-read` (czytanie), `blueprint-edit` (zmiany bytów), `blueprint-new-project` (rodzaje), `blueprint-views` (widoki, szczegóły, przełączniki), `blueprint-plugin`, `blueprint-map-code`. Agent bez obsługi skilli czyta `SKILL.md` wprost.
