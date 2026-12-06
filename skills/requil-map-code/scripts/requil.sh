#!/bin/sh

STAMP_NAME=.requil-tool
INSTALL_HINT='node <tool>/bin/requil.mjs skills install --user'

script_dir=$(CDPATH= cd -P "$(dirname "$0")" && pwd -P) || exit 3
skill_dir=$(dirname "$script_dir")
stamp_file=$skill_dir/$STAMP_NAME

TOOL=
TOOL_SOURCE=
TOOL_PROBLEM=
PROBLEMS=0

NODE_INFO='
const fs = require("fs");
const path = require("path");
const tool = process.argv[1];
const read = (file) => { try { return JSON.parse(fs.readFileSync(path.join(tool, file), "utf8")); } catch (error) { return null; } };
const own = read("package.json") || {};
const vite = read("node_modules/vite/package.json") || {};
const ownRange = own.engines && own.engines.node;
const viteRange = vite.engines && vite.engines.node;
const range = ownRange || viteRange || "";
const from = ownRange ? "package.json" : viteRange ? "node_modules/vite/package.json" : "";
const parts = (text) => text.split(".").map(Number);
const current = parts(process.versions.node);
const compare = (left, right) => { for (let index = 0; index < 3; index += 1) { const delta = (left[index] || 0) - (right[index] || 0); if (delta) return delta; } return 0; };
const satisfies = (item) => {
  const match = /^(\^|~|>=|>|<=|<|=)?v?(\d+(?:\.\d+){0,2})$/.exec(item);
  if (!match) return true;
  const wanted = parts(match[2]);
  const delta = compare(current, wanted);
  if (match[1] === "^") return delta >= 0 && current[0] === wanted[0];
  if (match[1] === "~") return delta >= 0 && current[0] === wanted[0] && current[1] === wanted[1];
  if (match[1] === ">=") return delta >= 0;
  if (match[1] === ">") return delta > 0;
  if (match[1] === "<=") return delta <= 0;
  if (match[1] === "<") return delta < 0;
  return delta === 0;
};
const ok = range.split("||").some((group) => group.trim().split(/\s+/).filter(Boolean).every(satisfies));
console.log(["v" + process.versions.node, range, from, range ? (ok ? "ok" : "old") : "unknown", own.version || ""].join("\n"));
'

say() {
  printf '%s\n' "$*"
}

fail() {
  printf 'requil.sh: %s\n' "$1" >&2
  exit "$2"
}

problem() {
  PROBLEMS=$((PROBLEMS + 1))
  say "problem: $*"
}

is_tool() {
  [ -n "$1" ] && [ -f "$1/bin/requil.mjs" ]
}

abs_dir() {
  (CDPATH= cd -P "$1" 2>/dev/null && pwd -P)
}

has_node() {
  command -v node >/dev/null 2>&1
}

join_path() {
  if has_node; then
    node -e 'process.stdout.write(require("path").resolve(process.argv[1], process.argv[2]))' "$1" "$2"
  else
    say "$1/$2"
  fi
}

index_hint() {
  [ -f "$1/INDEX.md" ] || return 1
  relative=$(sed -n 's/^## Recipes (`requil` = `node \(.*\)\/bin\/requil\.mjs`.*/\1/p' "$1/INDEX.md" | head -n 1)
  case $relative in
    '' | '<tool>') return 1 ;;
    /* | [A-Za-z]:*) say "$relative" ;;
    *) join_path "$1" "$relative" ;;
  esac
}

in_install_target() {
  case $(basename "$(dirname "$(dirname "$skill_dir")")") in
    .claude | .agents) return 0 ;;
  esac
  return 1
}

project_of() {
  for arg in "$@"; do
    case $arg in -*) continue ;; esac
    if [ -d "$arg" ] && [ -f "$arg/INDEX.md" ]; then
      say "$arg"
      return 0
    fi
  done
  [ -f INDEX.md ] || return 1
  say .
}

resolve_tool() {
  if [ -n "${REQUIL_TOOL_DIR:-}" ]; then
    if is_tool "$REQUIL_TOOL_DIR"; then
      TOOL=$(abs_dir "$REQUIL_TOOL_DIR")
      TOOL_SOURCE='the environment variable REQUIL_TOOL_DIR'
      return 0
    fi
    TOOL_PROBLEM="REQUIL_TOOL_DIR=$REQUIL_TOOL_DIR has no bin/requil.mjs; point it at the requil directory of a Requil checkout"
    return 1
  fi
  if [ -f "$stamp_file" ]; then
    stamped=$(head -n 1 "$stamp_file" | tr -d '\r')
    if is_tool "$stamped"; then
      TOOL=$(abs_dir "$stamped")
      TOOL_SOURCE="the install stamp $stamp_file"
      return 0
    fi
    TOOL_PROBLEM="the install stamp $stamp_file points at $stamped, which has no bin/requil.mjs; rerun the install from the tool ($INSTALL_HINT) or set REQUIL_TOOL_DIR"
    return 1
  fi
  if ! in_install_target && is_tool "$skill_dir/../../requil"; then
    TOOL=$(abs_dir "$skill_dir/../../requil")
    TOOL_SOURCE='the skill folder, which sits in a Requil repository'
    return 0
  fi
  TOOL_PROBLEM="cannot find the Requil tool; set REQUIL_TOOL_DIR to the requil directory of a Requil checkout, or install the skills from the tool: $INSTALL_HINT"
  if project=$(project_of "$@") && hint=$(index_hint "$project"); then
    TOOL_PROBLEM="$TOOL_PROBLEM. $project/INDEX.md points at $hint; if you trust it, set REQUIL_TOOL_DIR=$hint"
  fi
  return 1
}

tool_report() {
  info=$(node -e "$NODE_INFO" "$TOOL")
  node_version=$(say "$info" | sed -n 1p)
  range=$(say "$info" | sed -n 2p)
  range_from=$(say "$info" | sed -n 3p)
  verdict=$(say "$info" | sed -n 4p)
  version=$(say "$info" | sed -n 5p)
  commit=$(git -C "$TOOL" log -1 --format='%h (%cd)' --date=short 2>/dev/null)
  say "tool version: ${version:-unknown}, commit ${commit:-unknown (not a git checkout)}"
  case $verdict in
    ok) say "node: $node_version (the tool needs $range, from $range_from): ok" ;;
    old) problem "node $node_version is older than the tool needs ($range, from $range_from); install a newer Node.js" ;;
    *) say "node: $node_version (requirement unknown until the dependencies are installed)" ;;
  esac
  if [ -d "$TOOL/node_modules/vite" ]; then
    say 'dependencies: installed'
  else
    problem "the dependencies of the tool are not installed; run: cd \"$TOOL\" && npm ci"
  fi
}

project_report() {
  project=$1
  brief=$(node "$TOOL/bin/requil.mjs" map-brief "$project" 2>&1) || {
    problem "cannot read the project $project: $(say "$brief" | head -n 1)"
    return
  }
  say "project: $(say "$brief" | sed -n 's/^# Map brief: //p' | head -n 1) at $(abs_dir "$project")"
  say "check: $(node "$TOOL/bin/requil.mjs" check "$project" --no-write 2>&1 | tail -n 1)"
  repos=$(say "$brief" | awk '/^## Tracked repositories/ { inside = 1; next } /^## / { inside = 0 } inside && /^- /')
  if [ -z "$repos" ]; then
    say 'repositories: none tracked'
    return
  fi
  say 'repositories:'
  say "$repos" | sed 's/^/  /'
}

doctor() {
  [ $# -le 1 ] || fail 'usage: requil.sh doctor [project dir]' 2
  if resolve_tool "$@"; then
    say "tool: $TOOL"
    say "  found through $TOOL_SOURCE"
  else
    problem "$TOOL_PROBLEM"
  fi
  if ! has_node; then
    problem 'node is not on PATH; install Node.js and open a new shell'
  elif [ -n "$TOOL" ]; then
    tool_report
  fi
  if [ $# -eq 1 ] && [ ! -f "$1/project.yaml" ]; then
    problem "$1 is not a Requil project (no project.yaml)"
  elif [ -n "$TOOL" ] && has_node; then
    if [ $# -eq 1 ]; then
      project_report "$1"
    elif [ -f project.yaml ]; then
      project_report .
    else
      say 'project: none checked (run doctor <project dir>)'
    fi
  fi
  if [ "$PROBLEMS" -eq 0 ]; then
    say 'OK: ready'
    return 0
  fi
  say "FAILED: $PROBLEMS problem(s)"
  return 1
}

if [ "${1:-}" = doctor ]; then
  shift
  doctor "$@"
  exit $?
fi

resolve_tool "$@" || fail "$TOOL_PROBLEM" 3
has_node || fail 'node is not on PATH; install Node.js and open a new shell' 4
exec node "$TOOL/bin/requil.mjs" "$@"
