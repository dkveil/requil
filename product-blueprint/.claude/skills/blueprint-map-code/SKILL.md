---
name: blueprint-map-code
description: Mapuje istniejący kod albo działającą produkcję na byty projektu Product Blueprint ze stanem zbudowane i dowodami evidence (plik, commit, endpoint), porcjami z check po każdej porcji, bez zgadywania i z jawnym oznaczaniem niepewności; prowadzi osobny projekt mapy produkcji, do którego projekt konceptów odwołuje się przez uses. Używaj, gdy user chce odwzorować kod, bazę, trasy albo API w blueprincie, np. "zmapuj kod", "co jest zbudowane", "przenieś schemat bazy do mapy", "mapa produkcji", "map the codebase", "document what is built", "import routes into blueprint".
---

# blueprint-map-code: kod i produkcja jako byty

`bp` = `node <narzędzie>/bin/blueprint.mjs`. Edycję bytów prowadzi skill `blueprint-edit`, czytanie `blueprint-read`. Ten skill mówi, skąd brać fakty i jak je zapisać.

## Układ projektów

- Mapa produkcji to osobny projekt (np. `mapa-produkcji`): tylko to, co istnieje w kodzie, każdy byt `state: built` z `evidence`.
- Koncepty i plany to drugi projekt z `uses: [{ as: prod, path: ../mapa-produkcji }]` w `project.yaml`. Odwołanie do bytu produkcji: `prod:id` w polu `ref` (rodzaj z definicji pola). Projekt z `uses` czyta cudzy katalog tylko do odczytu.
- Mapa produkcji może leżeć w repo kodu (np. `docs/mapa-produkcji/`) i trafić do rejestru ścieżką względną.
- Rodzaje mapy produkcji projektuj według skilla `blueprint-new-project`; wzór tabeli z kolumnami i kluczami obcymi: `projects/accountant-panel/kinds/table.yaml`.

## Skąd brać fakty (od najpewniejszego)

| Rzecz | Źródło |
| --- | --- |
| Tabele, kolumny, klucze obce | migracje i changelogi (Liquibase, Rails `db/schema.rb`, Prisma `schema.prisma`), nie modele ORM |
| Ekrany i trasy | definicje tras (Next.js `app/**/page.tsx`, `routes.rb`, router) |
| Endpointy i kontrakty | kontrolery, specyfikacja OpenAPI, testy kontraktowe |
| Integracje | klienci HTTP, kolejki, zmienne środowiskowe z adresami |
| Uprawnienia, flagi | polityki, konfiguracja flag |

Komentarze w kodzie, README i nazwy plików to wskazówki, nie dowody.

## Zapis jednego bytu

```yaml
state: built
evidence:
  - { file: db/changelog/2024-03-account.xml, note: createTable account }
  - { commit: 9f2c1ab }
  - { endpoint: POST /api/v1/accounts }
```

- `evidence` to lista; każdy wpis ma `file`, `commit` albo `endpoint`, opcjonalnie `note`. Ścieżka `file` względna do katalogu głównego repo kodu (napisz w `description` projektu, którego repo dotyczy).
- `state: built` bez `evidence` to ostrzeżenie: nie zostawiaj go.
- Pola wspólne działają też na zagnieżdżonych obiektach: kolumna dodana później może mieć własne `evidence`.

## Niepewność

- Nie zgaduj typów, relacji, nazw biznesowych ani przeznaczenia. Czego nie ma w źródle, tego nie wpisuj.
- Gdy fakt jest niepewny: pomiń pole i dopisz punkt w sekcji typu "Do ustalenia" (jeśli rodzaj ją ma) albo w wolnej notatce przed pierwszą sekcją: `Niepewne: ... (źródło: plik)`.
- Gdy byt może już nie istnieć w kodzie: nie usuwaj go sam; zgłoś userowi listę z dowodem braku.
- `state: planned` / `concept` tylko w projekcie konceptów, nie w mapie produkcji.

## Praca porcjami

1. Uzgodnij z userem zakres (np. "tabele modułu X") i rodzaje.
2. Porcja to jeden obszar, do ok. 10-20 bytów. Najpierw byty, do których inne się odwołują (np. tabele bez kluczy obcych), potem te, które je wskazują.
3. Po każdej porcji `bp check .`: kod 0, zero `ref-missing`, zero `state-without-evidence`. Dopiero wtedy następna porcja.
4. Odwołanie do bytu z przyszłej porcji: zapisz porcje w takiej kolejności, żeby go nie potrzebować, albo dodaj byt docelowy jako zaślepkę z `state: built` i `evidence` (nigdy bez dowodu).
5. Po całości: `bp check .`, przegląd `index/entities.tsv` (czy streszczenia odróżniają byty) i raport dla usera: ile bytów, co pominięto i dlaczego, lista "Do ustalenia".

## Importery

Interfejs importera istnieje (skill `blueprint-plugin`), ale nic go nie uruchamia. Mapowanie robisz ręcznie według tej procedury. Gdy powtarzasz to samo mapowanie wiele razy, zaproponuj userowi importer w pluginie.

## Projekt konceptów kontra produkcja

- Zmiana w koncepcie, która dotyczy istniejącej rzeczy, odwołuje się do niej (`counterpart: prod:account`), zamiast ją kopiować.
- Awans konceptu do produkcji (kopia bytu, zmiana `state`, zamiana `prod:id` na lokalne id, wpis w `evidence`) robisz tylko na wyraźną prośbę, z podglądem zmian.
- Projekt produkcji nie zna konceptów, a `bp refs`/`card` z adresem `prod:...` kończy się kodem 1 ("uruchom komendę na katalogu tego projektu"). Kto w konceptach wskazuje byt produkcji: grep `\tprod:table/account$` w `index/edges.tsv` projektu konceptów (krawędź `ref` z adresem `alias:rodzaj/id`).
