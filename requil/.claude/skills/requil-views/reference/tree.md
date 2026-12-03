# Widok `tree` w skrócie

Pełny opis: `docs/specs/views/tree.md`. Schemat: `src/core/views/tree-view.schema.ts`.

## Minimum

```yaml
id: drzewo
name: Drzewo
type: tree
kind: node            # albo kinds: [area, screen]
children: children    # albo parent: area (pole ref w dziecku)
title: "{name}"
```

Wymagane: rodzaj (`kind` albo `kinds`), źródło hierarchii (`children` albo `parent`, dokładnie jedno) i `title`.

## Najczęstsze klucze

| Klucz | Znaczenie |
| --- | --- |
| `kinds` | lista rodzajów; wpis to nazwa albo `{ kind, title, text, caption, index }` |
| `text`, `caption`, `heading`, `edgeLabel` | szablony karty, podpisu, nagłówka korzenia, etykiety krawędzi |
| `variant` | `{ field, diamond }`: kształt węzła według pola `enum` |
| `anchors` | `{ field, goto, aliases }`: kotwice, przejścia i ich warianty z przełącznika |
| `group` | grupa (np. tor) z kolorem i nazwą |
| `screen` | makieta: `field`, `renderer` z pluginu, `title` |
| `notes`, `chips`, `effects`, `touches` | listy pod węzłem |
| `labels`, `home`, `compact`, `full`, `index`, `viewport`, `defaults` | teksty, płótno, stałe układu, indeks, stan początkowy |

## Hierarchia a indeks dla agentów

Widok i indeks (`index/tree.tsv`, `bp path`, `bp subtree`) liczą hierarchię niezależnie. Indeks widzi pola `children` i pola `ref` z `parent: true` w definicji rodzaju. Gdy widok używa `parent: <pole>`, ustaw też `parent: true` na tym polu w `kinds/<rodzaj>.yaml`, żeby agent widział to samo drzewo.

Działające przykłady: `projects/reference-project/views/flows.yaml` (pełna konfiguracja), `projects/product-model/views/plan.yaml` (kilka rodzajów, rodzic przez `ref`), `examples/views/drzewo.yaml`.
