# Repository-backed projects

A team can keep a project (the map) in a git repository. The tool clones such a repository into the registry, shows whether the repository changed, and offers the git actions a map editor needs: check, pull, commit and push. Everything runs locally through `git` and, for GitHub, the GitHub CLI (`gh`); there is no CI and no background job outside the open app.

## What is supported

- Any project directory inside a git working tree: the project may be the repository root or a subdirectory (for example `examples/demo` inside the tool's own repository). The repository root is found with `git rev-parse --show-toplevel`.
- A project directory that git ignores (for example a git-ignored fixture inside a repository) counts as "not in a repository".
- A project outside any repository, or a machine without `git`, gets `{ isRepo: false }` and no repository UI at all.
- Creating projects from a repository URL:
  - `https://host/owner/repo(.git)`, `ssh://user@host/owner/repo`, `user@host:owner/repo(.git)` (scp style),
  - the GitHub shorthand `owner/repo`,
  - `file://` URLs (a repository on this machine or on a network share).
  - Rejected: an empty value, a value that starts with `-`, any whitespace or control character, `http://`, `git://`, `ext::` and other transports, a host or user that starts with `-`, plain local paths.

## Server functions (`requil/src/server/git/`)

All git calls go through `runGit` and `runGitHubCli` (`run-git.ts`): no shell, prompts disabled (`GIT_TERMINAL_PROMPT=0`), and network commands get `-c credential.interactive=never` so a credential manager never opens a window. Every user-supplied value is a separate argument and paths come after `--`. Actions on one repository root run one at a time; `status` uses `--no-optional-locks`.

| Function | What it does |
| --- | --- |
| `repoStatus(projectDir)` | The status below. No network: `ahead` and `behind` come from the last fetched state. |
| `fetchRepo(projectDir)` | `git fetch` (30 s timeout), then the status. A failed fetch (offline, no remote, unreachable remote) returns the status plus a readable `fetchError`, not an HTTP failure. |
| `commitProject(projectDir, message)` | `git add -A -- .` and `git commit -m <message> -- .` run in the project directory. Refuses an empty message (400) and "nothing to commit" (409). Adds no trailers or footers. |
| `pullRepo(projectDir)` | `git pull --ff-only`. A diverged branch or a conflicting local change is refused with git's message (409). |
| `pushRepo(projectDir)` | `git push` of the current branch to its upstream. A branch without an upstream or a rejected push gives git's message (409). |
| `cloneProjects(url, targetParentDir)` | Validates the URL, clones into a directory named after the repository (made unique: `map`, `map-2`, ...), then finds the projects. |

Clone details: with a GitHub URL or shorthand and a working `gh`, the clone uses `gh repo clone`; otherwise, or when `gh` fails, `git clone -- <url> <dir>`. Projects are found as `project.yaml` at the repository root, otherwise every `project.yaml` one or two levels deep (directories starting with `.` and `node_modules` are skipped). No project found: the clone is removed and the result is a 409. A failed clone is a 502 and leaves nothing behind.

## Status shape

```ts
type RepoStatus =
  | { isRepo: false }
  | {
      isRepo: true;
      branch: string | null;          // null on a detached HEAD
      upstream: string | null;        // for example "origin/main"
      remoteUrl: string | null;       // the remote of the branch (or "origin"), without credentials
      ahead: number;                  // commits to push, from the last fetched state
      behind: number;                 // commits to pull, from the last fetched state
      changed: { path: string; status: 'added' | 'modified' | 'deleted' | 'renamed' | 'untracked' | 'conflict' }[];
      changedTotal: number;           // all changed files under the project directory
      lastCommit: { hash: string; subject: string; date: string } | null; // the last commit that touched the project directory
      fetchError?: string;            // only in the answer of a fetch
    };
```

`changed` lists only files under the project directory, with paths relative to it, and is capped at 50 entries (`MAX_LISTED_CHANGES`); `changedTotal` is the full count. The types live in `requil/src/core/model/repo.types.ts`.

## Routes

| Route | Answer |
| --- | --- |
| `GET /api/projects/:id/repo` | the status |
| `POST /api/projects/:id/repo/fetch` | the status after the fetch, with `fetchError` when the fetch failed |
| `POST /api/projects/:id/repo/commit` with `{ "message": "..." }` | the status after the commit; 400 empty message, 409 nothing to commit or git error |
| `POST /api/projects/:id/repo/pull` | the status after the pull; 409 with git's message |
| `POST /api/projects/:id/repo/push` | the status after the push; 409 with git's message |
| `POST /api/projects` with `{ "mode": "repository", "url": "..." }` | 201 `{ projects: RegistryEntry[], errors: string[] }` |

All POST requests need `Content-Type: application/json` (an empty `{}` body for fetch, pull and push), like the rest of the API. Actions on a project outside a repository are a 409, an unknown project a 404.

Creating from a repository clones into the directory where new projects go (`projects/` by default, next to the registry file with `REQUIL_REGISTRY`), registers every project found through the registry helper (into `projects/registry.local.yaml` by default; with `REQUIL_REGISTRY` into its `registry.local.yaml` sibling when that file exists) and refreshes the watched directories. Id and name come from each `project.yaml`. A project whose id is already in the registry, or whose `project.yaml` has no valid id and name, is reported in `errors` and not registered. When nothing could be registered the clone is removed and the answer is a 409. The agent files (`AGENTS.md`, `INDEX.md`) of a cloned project are not rewritten, so a fresh clone stays clean.

## UI

- New project dialog: a fourth card "From a repository" with a URL field (placeholder `https://github.com/owner/map or owner/map`). The name and id fields disappear in this mode. After the clone the first created project opens; projects that were not registered are listed in the error line at the bottom.
- Project menu, only when the open project is in a repository: a "Repository" section with one status line (`branch · N changed · N to pull · N to push`, the remote URL and the last project commit in its tooltip, a fetch error below it) and the items:
  - "Check for changes": fetch; the menu stays open and the status line updates.
  - "Pull": `pull --ff-only`, then the registry and the project reload.
  - "Commit…": a dialog with the number of changed project files, the first 8 of them, and a message prefilled with `docs: update <project name> map`. The commit happens only when the user confirms with the "Commit" button.
  - "Push…": a confirmation dialog with the number of commits, the branch, the upstream and the remote URL.
  - An item that makes no sense in the current state is disabled and its second line says why (no remote, no upstream, nothing to pull, no changes, nothing to push, pull first).
  - Errors of the dialogs show inside the dialog; errors of the menu actions in the error line at the bottom of the app (`reportSaveError`).
- Project switcher button: next to the error badge a quiet `↓N` badge when there is something to pull and a small dot when the project directory has uncommitted changes.
- Notice: when the open project has commits to pull, a small notice at the bottom right says "The map changed in the repository: N new commits" with a "Pull" button and a dismiss button. A dismissed notice comes back only when more commits arrive.
- None of this renders when `isRepo` is false, so the browser tests (run on copies outside any repository) see no repository parts. Styles: `requil/src/features/repository/repository.css`, the minimal layer under `[data-bp-theme=minimal]` with `--m-*` variables.

## Monitor

While a project in a repository is open, the app fetches when the project opens, every 5 minutes (`REPO_CHECK_INTERVAL_MS` in `requil/src/features/repository/hooks/use-repo-monitor.ts`) and when the window regains focus, at most once a minute (`REPO_FOCUS_CHECK_GAP_MS`). Every reload of the project (a file change on disk, an edit in the UI) also refreshes the local status without the network. A failed background fetch is silent apart from the fetch error under the status line.

## Safety rules

- Nothing is ever committed, pulled or pushed automatically. The monitor only fetches, which changes no file in the working tree.
- A commit stages and commits only the project directory: changes elsewhere in the repository, staged or not, stay out of the commit.
- Everything inside the project directory that git does not ignore is staged, including `ui/layout.json` and `ui/state.json`. A team that does not want to share the viewer state adds `ui/state.json` to the repository's `.gitignore`.
- Pull is fast-forward only; push never forces. A push sends every local commit of the branch, which the push dialog says.
- The remote URL shown in the UI has its user name and password removed.
- After a pull the file watcher and the store reload the project, so the map on screen matches the files.
