# The `tree` view in short

Full description: `docs/specs/views/tree.md`. Schema: `src/core/views/tree-view.schema.ts`.

## Minimum

```yaml
id: tree
name: Tree
type: tree
kind: node            # or kinds: [area, screen]
children: children    # or parent: area (a ref field in the child)
title: "{name}"
```

Required: the kind (`kind` or `kinds`), the hierarchy source (`children` or `parent`, exactly one) and `title`.

## Most common keys

| Key | Meaning |
| --- | --- |
| `kinds` | a list of kinds; an entry is a name or `{ kind, title, text, caption, index }` |
| `text`, `caption`, `heading`, `edgeLabel` | templates of the card, the caption, the root heading, the edge label |
| `variant` | `{ field, diamond }`: the node shape according to an `enum` field |
| `anchors` | `{ field, goto, aliases }`: anchors, jumps and their variants from a switch |
| `group` | a group (for example a lane) with a color and a name |
| `screen` | a mockup: `field`, `renderer` from a plugin, `title` |
| `notes`, `chips`, `effects`, `touches` | lists under the node |
| `labels`, `home`, `compact`, `full`, `index`, `viewport`, `defaults` | texts, canvas, layout constants, index, initial state |

## The hierarchy and the index for agents

The view and the index (`index/tree.tsv`, `requil path`, `requil subtree`) compute the hierarchy independently. The index sees `children` fields and `ref` fields with `parent: true` in the kind definition. When the view uses `parent: <field>`, also set `parent: true` on that field in `kinds/<kind>.yaml`, so that an agent sees the same tree.

Working examples: `projects/reference-project/views/flows.yaml` (full configuration), `projects/product-model/views/plan.yaml` (several kinds, the parent through a `ref`), `examples/views/tree.yaml`.
