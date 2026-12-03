# Requil and Nesvo: pairing ideas

Saved on 2026-12-03 for later. Requil comes first; nothing here is scheduled. The wider tool landscape is in [landscape.md](landscape.md).

## Roles

- **Requil** owns what and why: the product map, features with their impact and cost, concepts, stages, the brief for an agent, and the evidence that scope is built.
- **Nesvo** owns how and when: agent sessions, worktrees, permissions, accepting results, diffs, schedules and spend.

## Ideas

1. **A stage fans out to agents.** A Nesvo workflow step gets the brief with `concept <project dir> <concept id> --selected`, then starts one writable worker per feature in its own worktree, each with a narrowed brief (`--features`). The person reviews each diff in Nesvo. Needs no new code in Requil.
2. **Mapping after a merge as a Nesvo automation.** A Nesvo trigger starts the code mapping skill after a merge in a tracked frontend or backend repository. The proposed map changes, including the "built" marks, land in the Nesvo inbox for approval. This gives the evidence rule a human gate without CI.
3. **The map as a session tool and a gate.** Once the Requil query commands are exposed as MCP tools, a Nesvo session can ask the map for cards, references and impact. `check` can be a reusable Nesvo condition, so a result is not accepted while the map is stale. Nesvo's cost per session could later sit next to a feature's estimated cost.

## Overlaps to watch

- Stages in Requil against workflows in Nesvo: one should reference the other, not copy it.
- Agent instructions and decision records exist on both sides.
- Status: a finished Nesvo session must not mark a concept as done. Only evidence in code does.

## What Requil needs first

- An MCP server over the existing CLI queries (idea 3).
- The code mapping skill and the "built only with evidence" rule (idea 2).
- Stages inside an accepted concept (idea 1 works with concepts alone, stages make it better).
