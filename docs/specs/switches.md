# Switches: the `switches.yaml` schema and the engine

The file `switches.yaml` in the project directory is optional. Without it the engine is off: every entity is present, nothing is overlaid, the switches panel is empty. With it the engine (`@core/switches`) computes from the project data the switch state, the effective state of the entities (overlays), the cost, the balance, the open questions, the panel model and the impact of a switch. The engine knows no domain: the names of fields and kinds and all texts come from this file.

## Top-level keys

| Key | Required | Meaning |
| --- | --- | --- |
| `kind` | yes | The kind of the entities that are switches. The order of the switches is the order of the collection. |
| `fields` | no | Names of the switch fields: `name`, `short`, `group`, `choice`, `default`, `requires` (by default the same as the keys). |
| `choices` | no | Choices: `kind` (the kind of the choice entities, the `id` of the entity is the choice key) and `name` (the field with the name). |
| `defaultChanges` | no | Revisions of the default values: `kind` and the fields `rev`, `enable`, `enableIfAny`. |
| `overlays` | no | The list of overlays (below). The order matters. |
| `cost` | no | Cost counters, the separator and texts. |
| `open` | no | Open questions and decisions. |
| `impact` | no | Impact groups and entity scans. |
| `panel` | no | `groupCounter: auto` or `enabled`. |

## State

The state is `{ values: { <switch id>: boolean }, defaultsRev: number }`.

- `restore(saved)`: the value from the saved state, and when it is missing, the `default` of the switch. Then every revision from `defaultChanges` with a `rev` greater than the saved `defaultsRev` turns on the switches from `enable` (when it has `enableIfAny`, only if one of the listed ones is on) and bumps `defaultsRev`. Then in every choice without an enabled option the first option is turned on, and finally `requires` is closed (an enabled switch turns on the required ones until nothing changes).
- `set(state, id, on)`: does not change its input. Turning on recursively turns on the required ones and turns off the other options of the same choice. Turning off recursively turns off the switches that require the one being turned off. Turning off a choice option does not turn on another option (the panel only lets you pick an option). One call visits every pair (switch, value) at most once, so a cycle in `requires` does not hang the engine: turning on an element of the cycle turns on the whole cycle, turning it off turns off the whole cycle. Lint (`checkProject`) reports every cycle as the error `requires-cycle`.
- `isOn(state, item)`: presence conditions from `bundle.conditions` (in this project `when: feature`, `unless: hiddenBy`). It works on an entity and on any nested object.

## Overlays

Every overlay has `id`, `op`, `source` (the field of the switch with the overlay data) and `kind` (the kind of the entities it acts on).

| `op` | `source` in the switch | Additional keys | Effect |
| --- | --- | --- | --- |
| `add` | a list of embedded entities | `lists`, `stamp` | The embedded entities become entities of the kind `kind` with `addedBy`. The items of the lists from `stamp` get the origin `by`. |
| `merge` | a list of embedded entities | `lists` | An entity with the same `id` is merged: the lists from `lists` are appended, every item with `by`. Base entities go through the merge too (without `by`). The data of the entity comes from the first source. |
| `extend` | a map `entity id -> items` | `list` | The items are appended to the end of the list `list` of the given entity, with `by`. |
| `remove` | a map `entity id -> values` | `list`, `match` | The list items whose `match` field is among the values get `removedBy`. They do not disappear. |

Order: first `add` and `merge` for all enabled switches (in the order of the switches, and within a switch in the order of the overlays), then `extend` and `remove` in the same way.

The result `effective(state, kind)` is a list of `EffectiveEntity`: `id`, `kind`, `data` (the data of the entity or of the embedded object), `entity` (the entity from the project, when there is one), `addedBy` and `lists` (every list covered by overlays of this kind as `{ value, by?, removedBy? }[]`). Lists not named in the overlays are read from `data`.

## Cost and balance

```yaml
cost:
  counters:
    - { overlay: new-tables, sign: "+", forms: [tabela, tabele, tabel] }
  separator: " · "
  empty: bez zmian w bazie
  nothingEnabled: nic
```

A counter counts the items in the `source` field of the given overlay: the length of a list or the sum of the lengths of the lists in a map. The label is the non-zero counters as `<sign><number> <form>` joined with the separator, with Polish plural forms (1 tabela, 2-4 tabele except 12-14, tabel for the rest). When all of them are zero: `empty`. The balance sums the costs of the enabled switches, and when none is enabled, it returns `nothingEnabled`.

## Open questions

```yaml
open:
  field: details.open
  decisions:
    kind: decision
    related: related
    line: "Decyzja: {question}"
    foundationLine: "{question}"
  labels:
    title: Do ustalenia
```

- `openCount(id)`: the decisions whose `related` contains the switch, plus the length of the `field` list.
- `openTotal()`: the sum of the `field` lists of all switches plus the number of decisions.
- `openQuestions()`: decisions without `related` (`foundation`, text from `foundationLine`), then groups: one per choice or switch with a non-empty `field` list (lines without repeats, the name of the choice or switch), then groups of the switches that are first in the `related` of some decision. Every group has `decisionLines` (the decisions with this switch in the first place of `related`, text from `line`) and `lines`. `total` is the sum of all lines.
- `labels` are texts for the panel (the engine does not use them).

## Panel

`panel(state)` returns the groups in the order of the first occurrence of the `group` field. A row is a switch (`name`, `on`, `cost`, `openCount`) or a choice (one row per choice in the place of the first option: the choice name, the active option, the options with the label `short` or `name`, the cost and the open questions of the active option). The group counter is `enabled/all`, and with `groupCounter: auto` a group that consists only of choice options shows the number of choices.

## Impact

```yaml
impact:
  groups:
    - { id: flows, title: Co zmienia w ścieżkach }
    - { id: database, title: Co zmienia w bazie, empty: Bez zmian w bazie }
  scans:
    - kind: step
      skipIf: ref
      scopes: [effects]
      rules:
        - group: flows
          when: "Dochodzi krok „{title}” ({lane.name})"
          unless: "Znika krok „{title}” ({lane.name})"
        - group: flows
          items: [reads, writes]
          when:
            - "Krok „{^title}”: dochodzi {table} ({what})"
            - "Krok „{^title}”: dochodzi {sys.name}: {what}"
```

A scan walks the entities of the kind `kind` depth-first from the roots (the entities that nobody has in a field of type `children`), in the order of the collection, without repeats and without filtering by conditions. An entity with a non-empty `skipIf` field is skipped. The scopes are the entity itself and the items of the lists from `scopes`. In every scope the rules run in order: a rule without `items` checks the scope itself, a rule with `items` checks the items of the given lists (dotted paths, several lists one after another). When the `when` condition of an element points to the switch, a line is made from the `when` template, and when `unless` does, from the `unless` template. The line has a target: the kind and `id` of the scanned entity.

An overlay can have `impact: { group, text, per }`. For `add` and `merge` a line is made for every embedded entity (`{$entity}` is its `id`). For `extend` and `remove` a line is made for every item (`per: item`, `{$item}` is the item, `{$entity}` is the `id` of the target entity) or once per entity (`per: entity`). The target is the target entity. The overlay lines come after the scan lines, in the order of the overlays.

In every group a line whose text is already there is skipped. An empty group with `empty` gets one line with that text, without a target.

## Templates (`@core/template`)

- `{path}` reads fields along the dots. A field of type `ref` in the kind definition jumps to the entity it points to (`{lane.name}`). The `id` of the entity is available as `{lane.id}`.
- `^` at the beginning is the parent scope (`{^title}`, `{^^title}`).
- `{$entity}`, `{$item}`: overlay variables.
- `{areas|join}` joins a list with a comma and a space, `{fields|count}` gives the length.
- `{genre|label}` gives the label of a field of type `enum` (`label` from `values`, and when there is none, the value itself). For a field of type `ref` it gives the summary of the target entity from the `summary` template of its kind (inside that summary, references with `|label` give only the `id`), and when the kind has no template or the result is empty, the `id` of the entity. It also works on lists (`{tags|label}`, every item separately) and combines with other filters (`{tags|label|count}`). Without a field definition (for example when assembling JSON) the value stays unchanged. A plain `{field}` always gives the raw value.
- A list of templates is variants: the first one in which every path has a non-empty value wins. When none does, the last one.
- There are no conditions, loops or functions.

## Minimal example

```yaml
kind: feature
choices: { kind: choice, name: name }
overlays:
  - { id: new-tables, op: add, source: tables, kind: table, lists: [fields], stamp: [fields] }
cost:
  counters:
    - { overlay: new-tables, sign: "+", forms: [tabela, tabele, tabel] }
  empty: bez zmian
  nothingEnabled: nic
```

Full example: `projects/reference-project/switches.yaml`.

## Verification

`npm run test:engine` compares the engine with the code of the reference page cut on the fly from `reference/reference-project/db-playground.html` (the state after start, `set` cascades, overlays with origin, costs, balance, open questions, panel, the impact of every switch) for the default state, the extreme ones and 48 random ones. The test also checks that a deliberately broken configuration gives differences.
