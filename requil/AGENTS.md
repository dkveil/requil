# Requil: instrukcja dla agenta

Lokalne narzędzie do mapowania produktów. Pliki projektów są dla agentów, UI dla ludzi. Narzędzie nie zna żadnej domeny: rodzaje bytów, widoki i teksty pochodzą z danych projektu.

## Najpierw

- Kontrakt: `../docs/specs/requil-spec.md` (i dokumenty obok: `format.md`, `switches.md`, `details.md`, `agent-index.md`, `ui-theme.md`, `views/*.md`). Zmiana zachowania = zmiana dokumentu w tym samym kroku.
- Skille w `.claude/skills/` (format Agent Skills; inny agent czyta `SKILL.md` wprost):
  - `requil-dev`: zmiany kodu narzędzia, warstwy, konwencje, przepisy, bramka testów.
  - `requil-read`, `requil-edit`: czytanie i zmiany bytów projektu.
  - `requil-new-project`, `requil-views`, `requil-plugin`, `requil-map-code`: nowe projekty, widoki i przełączniki, pluginy, mapowanie kodu.
- Projekty leżą poza tym repo (`../projects/`, rejestr `../projects/registry.yaml` albo zmienna `REQUIL_REGISTRY`).

## Komendy

```
npm run dev                                  # aplikacja, http://127.0.0.1:4310/?project=<id>
node bin/requil.mjs check <katalog>       # walidacja projektu, odświeża INDEX.md, FORMAT.md, index/
node bin/requil.mjs                       # lista komend CLI
npm run typecheck && npm run build
npm run test:roundtrip && npm run test:engine && npm run test:core && npm run test:index && npm run test:editor && npm run test:views
npm run test:parity                          # Playwright, wzorzec kontra narzędzie (długie)
```

## Twarde zasady

- Zero komentarzy w kodzie. Pliki kebab-case, named exports, strzałki, `type`, bez `enum` i `any`, bez `=== undefined`. Dane z zewnątrz przez zod z `@shared/lib/zod-setup`. Importy przez aliasy warstw (`@core`, `@server`, `@cli`, `@widgets`, `@features`, `@entities`, `@shared`).
- Komponenty wielokrotnego użytku żyją w `src/shared/components` i są reużywane, nie kopiowane: okna przez `Dialog`, `DialogActions`, `DialogError`, menu przez `PopoverMenu`, zachowanie nakładek przez hooki z `@shared/lib/overlay`. Zanim napiszesz nowy komponent powłoki, sprawdź, czy taki już jest; gdy drugi raz potrzebujesz tego samego układu, przenieś go do `shared` i użyj w obu miejscach.
- `src/core` to czyste funkcje bez Reacta i DOM. W `src/` nie ma słów domeny projektów.
- `src/app/styles/classic.css` i `../reference/` są nietykalne. `projects/reference-project` jest fixture testów 1:1: nie zmieniaj jego treści.
- Bez nowych zależności i zmian `package.json` bez zgody usera. Git: commity prosto na `main` bez pytania (conventional commits po angielsku, bez stopek AI), bez PR-ów; push tylko na prośbę usera.
- Dokumenty po polsku, bez em dash i en dash. Teksty UI i domyślne etykiety widoków po angielsku; projekt nadpisuje etykiety w swoim YAML.
- Wynik pracy raportuj liczbami z uruchomionych komend.
