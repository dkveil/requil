# Definicja rodzaju (`kinds/<rodzaj>.yaml`)

Schemat w kodzie: `src/core/schema/kind-def.schema.ts`, `field-def.schema.ts`. Pełny opis: `docs/specs/product-blueprint-spec.md` rozdział 5 i `docs/specs/format.md`.

## Klucze rodzaju

| Klucz | Domyślnie | Znaczenie |
| --- | --- | --- |
| `id` | wymagane | równe nazwie pliku |
| `name` | wymagane | nazwa w liczbie pojedynczej |
| `plural` | brak | nazwa mnoga (w `INDEX.md`) |
| `description` | brak | pierwsze zdanie trafia do `INDEX.md` |
| `idField` | `id` | klucz z id w danych; `false` = id tylko w nazwie pliku |
| `idFrom` | brak | szablon id przy `import-json` dla `idField: false` |
| `summary` | brak | szablon opisu w `index/entities.tsv` (string albo lista wariantów) |
| `fields` | `{}` | mapa `nazwa -> pole` |
| `sections` | brak | lista `{ field, heading, type: list | text }`: pola zapisywane jako `## heading` |
| `open` | brak | `true` = nieznane klucze bez ostrzeżeń |

## Typy pól

Każde pole może mieć `required: true` i `description`.

| `type` | Dodatkowe klucze | Wartość w bycie |
| --- | --- | --- |
| `string` | | tekst w jednej linii |
| `text` | | dłuższy tekst; wikilinki działają |
| `number`, `boolean` | | liczba, `true`/`false` |
| `enum` | `values: [{ value, label }]` | jedna z `value` |
| `ref` | `kind` albo `kinds: [..]`, opcje niżej | `id`, `alias:id` |
| `list` | `of: <pole>` | lista YAML |
| `object` | `fields`, opcjonalnie `open: true` | mapa |
| `map` | `of: <pole>`, opcjonalnie `keys: { kind }` | mapa `klucz -> wartość`; z `keys` klucze to id bytów |
| `children` | `kind` | lista id bytów podrzędnych (hierarchia, `index/tree.tsv`) |
| `embed` | `kind` | cały byt innego rodzaju w środku |
| `any` | | bez walidacji (unikaj) |

## Opcje pola `ref`

- `item: lista.klucz`: wartość to klucz elementu listy w bycie z sąsiedniego pola `ref` tego samego rodzaju; krawędź `item` do `rodzaj/id#lista.klucz`.
- `by: pole`: wartość wskazuje byt po wartości jego pola zamiast `id` (np. kotwica); wartość powtórzona w kilku bytach to błąd `ref-by-ambiguous`.
- `also: [a, b]`: wartości dozwolone, które nie są bytem; bez znaleziska i bez krawędzi.
- `separator: "."` (z `item`): wartość `id.element` w jednym tekście; krawędź `item` do elementu, sam `id` daje `ref`.
- `loose: true`: dopuszcza zwykły tekst; wartość `słowo.słowo`, której początek nie jest id bytu, daje ostrzeżenie `ref-loose-suspect`.
- `parent: true`: pole wskazuje rodzica; indeks buduje z niego hierarchię (`index/tree.tsv`, `bp path`, `bp subtree`), tak jak z pola `children`. Ustaw je na polu, którego widok `tree` używa jako `parent`.

Pola wspólne `state`, `evidence`, `aliases` i warunki `when`/`unless` działają bez deklaracji (nie dodawaj ich do `fields`).

## Szablony (`summary`, tytuły widoków)

- `{pole}`, `{pole.podpole}`; pole `ref` przeskakuje do wskazanego bytu: `{area.name}`, `{lane.id}`.
- `{lista|join}` łączy przecinkiem, `{lista|count}` daje długość, `{pole|cut:120}` ucina tekst do 120 znaków na granicy słowa i dopisuje `...` (filtry można łączyć: `{areas|join|cut:130}`).
- `^` to zakres nadrzędny (`{^title}`) w szablonach liczonych na elemencie listy.
- Lista szablonów to warianty: wygrywa pierwszy, w którym każda ścieżka ma wartość; gdy żaden, ostatni.
- Bez warunków, pętli i funkcji.
- Pole `enum` w szablonie: `{pole}` daje surową wartość (`novel`), `{pole|label}` etykietę (`Powieść`); kolumny `list` z `field:` pokazują etykietę. `{odwołanie|label}` daje streszczenie bytu docelowego (szablon `summary` jego rodzaju) albo jego `id`. Wikilink w polu użytym w szablonie zostaje w opisie jako `[[rodzaj/id]]`.

## Dobre `summary`

- Jedno zdanie, 40-140 znaków, z kontekstem odróżniającym byt od sąsiadów: `"{name} ({area.name}): {purpose|cut:100}"`, nie samo `"{name}"`. `check` ostrzega: `summary-short` (poniżej 20 znaków), `summary-long` (powyżej 160), `summary-duplicate` (ten sam opis w dwóch bytach rodzaju).
- Ostatni wariant bez pól opcjonalnych, żeby każdy byt miał opis (inaczej `summary-empty`).
- Nie wstawiaj długich sekcji: opis ma się mieścić w linii `entities.tsv`.

## Wzory z działających projektów

- Kolumny z kluczem obcym: `projects/accountant-panel/kinds/table.yaml` (lista obiektów, `fk: { type: ref, kind: table }`).
- Decyzja z sekcjami: `projects/accountant-panel/kinds/decision.yaml`.
- Hierarchia przez `children`: `projects/accountant-panel/kinds/step.yaml` (`kids`).
- Hierarchia przez odwołanie do rodzica (`stage: { type: ref, kind: stage, parent: true }`) i odwołania do wielu rodzajów (`kinds`): `projects/product-model/kinds/*.yaml`.
- Przełączniki z nakładkami (`embed`, `map` z `keys`): `projects/accountant-panel/kinds/feature.yaml`.
