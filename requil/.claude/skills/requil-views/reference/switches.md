# `switches.yaml` in short

Full description: `docs/specs/switches.md`. Schema: `src/core/switches/switches-config.schema.ts`. A full example: `projects/reference-project/switches.yaml`. A minimal working one: `../examples/switches.yaml`.

## Keys

| Key | Meaning |
| --- | --- |
| `kind` (required) | the kind of the switch entities; collection order = order in the panel |
| `fields` | names of the switch fields: `name`, `short`, `group`, `choice`, `default`, `requires` (by default the same names) |
| `choices` | `{ kind, name }`: the kind of the choices; a switch with a `choice` field is an option, and exactly one is always on |
| `defaultChanges` | revisions of the default values for saved states |
| `overlays` | overlays (below); the order matters |
| `cost` | `counters: [{ overlay, sign, forms: [1, 2-4, 5+] }]`, `separator`, `empty`, `nothingEnabled` |
| `open` | open questions: `field` (a list in the switch), `decisions`, `labels` |
| `impact` | `groups: [{ id, title, empty }]`, `scans: [{ kind, skipIf, scopes, rules }]` |
| `panel` | `groupCounter: auto | enabled` |

## Overlays

| `op` | `source` in the switch | Keys | Effect |
| --- | --- | --- | --- |
| `add` | a list of embedded entities (`embed`) | `lists`, `stamp` | new entities of kind `kind` |
| `merge` | a list of embedded entities | `lists` (required) | merges into the entity with the same id, appends the lists |
| `extend` | a map `entity id -> items` (`map` with `keys`) | `list` | appends items to a list of the entity |
| `remove` | a map `entity id -> values` | `list`, `match` | marks items as removed |

Every overlay can have `impact: { group, text, per: item | entity }`; in the text `{$entity}` and `{$item}`.

## The kind of the switches

Fields that the engine reads: `name` (required), `group`, `default` (boolean), `requires` (a list of `ref` to the same kind), `choice` (a `ref` to the kind of the choices), `short`. You add the `source` fields of the overlays (for example `screens: { type: list, of: { type: embed, kind: screen } }` or `fields: { type: map, keys: { kind: table }, of: ... }`) to the kind yourself. Models: `../examples/kinds/option.yaml`, `projects/reference-project/kinds/feature.yaml`.

## Conditions on entities

`when: <id>` (exists only with the switch on), `unless: <id>` (disappears with it), also on nested objects. The key names are changed by `conditions` in `project.yaml`. The scan `impact.scans` turns conditions into impact lines:

```yaml
impact:
  groups:
    - { id: screens, title: What changes in screens, empty: No changes in screens }
  scans:
    - kind: screen
      rules:
        - { group: screens, when: "Adds screen {name}", unless: "Removes screen {name}" }
```

Checking: `requil check .`, then `requil impact . <switch id>`.
