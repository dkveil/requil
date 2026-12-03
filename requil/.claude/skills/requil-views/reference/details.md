# `details.yaml` w skrócie

Pełny opis: `docs/specs/details.md`. Schemat: `src/core/views/details-config.schema.ts` (lista typów bloków w `DetailsBlockSchema`; gdy dokument i schemat się różnią, wygrywa schemat). Duży przykład: `projects/reference-project/details.yaml`.

## Klucze najwyższego poziomu

| Klucz | Znaczenie |
| --- | --- |
| `kinds` | `rodzaj -> { title, subtitle, close, blocks }` |
| `links` | `rodzaj -> { view, attribute (data-...), label, hidden }`: przycisk w szczegółach prowadzi do bytu w widoku |
| `close`, `hidden`, `scalarsTitle` | teksty panelu |
| `switches`, `openQuestions` | teksty panelu przełączników i spraw otwartych |

`title`, `subtitle` i teksty bloków to szablony liczone na bycie. Zmienne: `{$id}`, `{$kind}`, `{$cost}` (koszt przełącznika).

## Bloki (`kinds.<rodzaj>.blocks`)

| `type` | Klucze |
| --- | --- |
| `text` | `text`, `title`, `tag` (`p`/`div`), `className`, `hideEmpty` |
| `list` | `field`, `title`, `item: { bold, text }`, `className`, `hideEmpty` |
| `sections` | sekcje opisowe z definicji rodzaju |
| `scalars` | `title`, `exclude`: pola proste |
| `impact` | `groups`: wpływ przełącznika (tylko rodzaj przełączników) |
| `backrefs` | `kind`, `field`, `title`, `blocks` (`text`, `list`): byty, które wskazują ten byt |
| `links` | `title`, `sources: [{ field, kind, mode: details | go, text }]` |
| `relations` | `title`, `limit` (12), `mentions` (true): odwołania wychodzące i przychodzące z indeksu; teksty w kluczu najwyższego poziomu `relations` |

Klasy (`className`) bez prefiksu `bp-`. Rodzaj bez wpisu w `kinds` dostaje układ domyślny.
