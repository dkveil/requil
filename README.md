# Product Blueprint

A local tool for mapping a product: files for agents, a UI for people. A project is a folder of Markdown and YAML files that describe what the product is made of (screens, endpoints, tables, features, decisions) and how the parts relate. The UI renders those files as boards, trees, lists and documents; agents read and edit the same files through a token-cheap index and a CLI.

Status: early, private, not yet ready for outside use.

## Layout

- `product-blueprint/` is the tool (Vite, React, TypeScript). See `product-blueprint/README.md` and `product-blueprint/AGENTS.md`.
- `projects/` holds the projects and `registry.yaml`, the list the tool opens.
- `docs/` holds the specification, research notes and agent instructions (mostly Polish for now).

## Run

```
cd product-blueprint
npm install
npm run dev
```

Then open http://127.0.0.1:4310.

## Local-only material

The reference page, the two original projects and the comparison screenshots contain company data and are ignored by git. The byte-for-byte and 1:1 comparison tests need them, so those tests only run on a machine that has them.
