# Parity tests: the reference page against the tool

Harness: `requil/tests/parity/` (Playwright, Chromium). It compares the reference page `reference/reference-project/db-playground.html` with the views of the tool for the project `reference-project`.

## Commands (from the `requil/` directory)

- `npm run test:parity`: a full comparison of the reference page with the tool (the Vite server starts by itself, with a temporary copy of `projects/`).
- `node tests/parity/run.mjs --tool-url=http://127.0.0.1:4310`: a comparison against an already running server.
- `node tests/parity/run.mjs --self`: the reference page compared with itself on two independent pages (proof that the extractor is deterministic).
- `node tests/parity/run.mjs --reference-only`: writes the expected snapshots to `tests/parity/out/reference/<state>.json`.
- Flags: `--only=switches,model,details,flows,migration,nav,overlaps`, `--states=N` (the first N states from the list), `--state=default,all-on`, `--tolerance=1`, `--headed`, `--inject-diff` (a negative test in `--self` mode), `--theme=classic|minimal|minimal-dark|minimal-system` (the tool opened with the `?theme=` parameter; classic by default).
- The minimal theme has different typography and spacing, so we do not compare it with the reference page pixel by pixel: for it the scope `overlaps` counts, that is `node tests/parity/run.mjs --only=overlaps --theme=minimal` and `--theme=minimal-dark` (0 overlaps).
- `node tests/parity/screenshots.mjs [--reference-only] [--tool-url=...] [--theme=minimal|minimal-dark]`: screenshots to `docs/parity/reference/` and `docs/parity/tool/`, and with `--theme` to `docs/parity/minimal/` or `docs/parity/minimal-dark/` (without screenshots of the reference page). Every tool directory also gets shots of the project `product-model` (`product-model-list.png`, `product-model-canvas.png`, `product-model-new-project.png`).
- `node tests/parity/pixel-diff.mjs`: compares the pixels of the pairs `reference/<name>.png` and `tool/<name>.png` (a tolerance of 8 per channel), the result is in `docs/parity/pixel-diff.json`: the number and share of different pixels, the bounding box of the differences, the number of differences outside the tab bar (the top left corner 450x52, where the tool has the project button). `npm run test:screenshots` runs the screenshots and the comparison in turn.

Result: a summary in the console and `tests/parity/out/report.md` (the first 50 differences per scope). Exit code 0 only when there are no differences, no console errors on either side and no overlapping nodes.

## States

`default` (an empty saved state), `all-off`, `all-on`, `random-01` to `random-20`. The switches are drawn by the same LCG as `reference/reference-project/generators/tests/sweep.mjs` (seed 7, the same order of calls), the other state fields (tab, card mode, branch filter, screens, panel, open groups, positions) by a separate LCG with seed 17.

## DOM contract

The tool renders the same element structure as the reference page. Classes and ids have the `bp-` prefix, `data-*` attributes are unchanged. `data-bp-*` attributes are ignored (a namespace for the tool's own needs). The state is driven by `window.blueprint.applyState(...)`, the mapping of the reference page state is in `tests/parity/tool-driver.mjs`.

## Screenshots

| File | What it shows |
| --- | --- |
| `model-default.png` | Database model, default state |
| `model-feature-details.png` | The features panel and the details of the feature `self-signup` |
| `model-all-on-arranged.png` | All features enabled, after "Arrange" and "Fit" |
| `flows-compact-all.png` | Flows, compact mode, the whole app |
| `flows-compact-selected.png` | Compact mode, the branch `hub`, the node `bulk-summary` selected |
| `flows-full-branch.png` | Full mode, the branch `login` |
| `migration-top.png` | Migration, the top of the page |
| `migration-filter-partial.png` | Migration, the filter "Częściowo" |

The directories `tool/`, `minimal/` and `minimal-dark/` also have shots from outside the reference page:

| File | What it shows | Where from |
| --- | --- | --- |
| `product-model-list.png`, `product-model-canvas.png`, `product-model-new-project.png` | the list, a board after "Arrange", the "New project" dialog in the project `product-model` | `screenshots.mjs` |
| `product-model-relations.png` | the details panel of the list with the "Relations" block (`table/organizations`) | a one-off Playwright script during the theme review |
| `product-model-tree.png` (only `tool/`) | the tree of stages, compact mode | `npm run test:views` |
| `product-model-fundament.png` (only `tool/`) | the board "Fundament (E0)" without `ui/layout.json`, after the automatic placement of nodes without a position, "Fit" | `npm run test:views` |
