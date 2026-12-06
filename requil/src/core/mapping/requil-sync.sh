#!/bin/sh

REPO_ID=@@REPO_ID@@
PROJECT_ID=@@PROJECT_ID@@
DEFAULT_MAP_DIR=@@MAP_DIR@@
DEFAULT_TOOL_DIR=@@TOOL_DIR@@
LOCAL_FILE_NAME=.requil.local
USAGE='usage: requil-sync.sh doctor | init | brief [--since <rev>] | check | requil <command> [arguments]'

script_dir=$(CDPATH= cd -P "$(dirname "$0")" && pwd -P) || exit 3
cr=$(printf '\r')

APP_ROOT=
LOCAL_FILE=
MAP=
MAP_SOURCE=
MAP_PROBLEM=
TOOL=
TOOL_SOURCE=
TOOL_PROBLEM=
LOCAL_TRACKED=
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
  printf 'requil-sync.sh: %s\n' "$1" >&2
  exit "$2"
}

problem() {
  PROBLEMS=$((PROBLEMS + 1))
  say "problem: $*"
}

has_node() {
  command -v node >/dev/null 2>&1
}

abs_dir() {
  (CDPATH= cd -P "$1" 2>/dev/null && pwd -P)
}

join_path() {
  if has_node; then
    node -e 'process.stdout.write(require("path").resolve(process.argv[1], process.argv[2]))' "$1" "$2"
  else
    say "$1/$2"
  fi
}

expand_path() {
  case $1 in
    '~') say "$HOME" ;;
    '~/'*) say "$HOME/${1#??}" ;;
    /* | [A-Za-z]:*) say "$1" ;;
    *) join_path "$2" "$1" ;;
  esac
}

find_app_root() {
  if [ -n "${REQUIL_APP_ROOT:-}" ]; then
    APP_ROOT=$(abs_dir "$REQUIL_APP_ROOT") || return 1
  else
    command -v git >/dev/null 2>&1 || return 1
    APP_ROOT=$(git -C "$script_dir" rev-parse --show-toplevel 2>/dev/null) || return 1
  fi
  LOCAL_FILE=$APP_ROOT/$LOCAL_FILE_NAME
  LOCAL_TRACKED=
  if [ -f "$LOCAL_FILE" ] && git -C "$APP_ROOT" ls-files --error-unmatch -- "$LOCAL_FILE_NAME" >/dev/null 2>&1; then
    LOCAL_TRACKED=yes
  fi
}

app_root_problem() {
  if [ -n "${REQUIL_APP_ROOT:-}" ]; then
    say "REQUIL_APP_ROOT=$REQUIL_APP_ROOT is not a directory; set it to the root of the application repository"
    return
  fi
  say "no git repository around $script_dir; keep the requil-sync folder inside the application repository, or set REQUIL_APP_ROOT to its root"
}

tracked_warning() {
  say "$LOCAL_FILE is tracked by git, so it is ignored; untrack it: git -C \"$APP_ROOT\" rm --cached $LOCAL_FILE_NAME, then run: sh $0 init"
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

local_value() {
  [ -f "$LOCAL_FILE" ] && [ -z "$LOCAL_TRACKED" ] || return 0
  found=
  while IFS= read -r line || [ -n "$line" ]; do
    line=${line%"$cr"}
    line=${line#export }
    case $line in
      "$1="*) found=${line#*=} ;;
    esac
  done < "$LOCAL_FILE"
  case $found in
    \"*\" | \'*\')
      found=${found#?}
      found=${found%?}
      ;;
  esac
  say "$found"
}

pick() {
  eval "value=\${$1:-}"
  if [ -n "$value" ]; then
    PICKED=$(expand_path "$value" "$PWD")
    PICKED_FROM="the environment variable $1"
    PICKED_KIND=explicit
    return 0
  fi
  value=$(local_value "$1")
  if [ -n "$value" ]; then
    PICKED=$(expand_path "$value" "$APP_ROOT")
    PICKED_FROM="$1 in $LOCAL_FILE"
    PICKED_KIND=explicit
    return 0
  fi
  if [ -n "$2" ]; then
    PICKED=$(expand_path "$2" "$APP_ROOT")
    PICKED_FROM="the default written at generation ($2 from the repository root)"
    PICKED_KIND=default
    return 0
  fi
  return 1
}

resolve_map() {
  fix="set REQUIL_MAP_DIR in $LOCAL_FILE (sh $0 init creates it) or export REQUIL_MAP_DIR=<path to the map project>"
  if ! pick REQUIL_MAP_DIR "$DEFAULT_MAP_DIR"; then
    MAP_PROBLEM="no map project is set; $fix"
    return 1
  fi
  if [ -f "$PICKED/project.yaml" ]; then
    MAP=$(abs_dir "$PICKED")
    MAP_SOURCE=$PICKED_FROM
    return 0
  fi
  MAP_PROBLEM="$PICKED (from $PICKED_FROM) is not a Requil project, it has no project.yaml; $fix"
  return 1
}

resolve_tool() {
  fix="set REQUIL_TOOL_DIR in $LOCAL_FILE (sh $0 init creates it) or export REQUIL_TOOL_DIR=<requil directory of a Requil checkout>"
  if pick REQUIL_TOOL_DIR "$DEFAULT_TOOL_DIR"; then
    if [ -f "$PICKED/bin/requil.mjs" ]; then
      TOOL=$(abs_dir "$PICKED")
      TOOL_SOURCE=$PICKED_FROM
      return 0
    fi
    TOOL_PROBLEM="$PICKED (from $PICKED_FROM) has no bin/requil.mjs; $fix"
  else
    TOOL_PROBLEM="no Requil tool is set; $fix"
  fi
  if [ -n "$MAP" ] && hint=$(index_hint "$MAP"); then
    TOOL_PROBLEM="$TOOL_PROBLEM. $MAP/INDEX.md points at $hint; if you trust it, set REQUIL_TOOL_DIR=$hint"
  fi
  return 1
}

resolve_all() {
  find_app_root || fail "$(app_root_problem)" 3
  [ -z "$LOCAL_TRACKED" ] || printf 'requil-sync.sh: warning: %s\n' "$(tracked_warning)" >&2
  resolve_map || fail "$MAP_PROBLEM" 3
  resolve_tool || fail "$TOOL_PROBLEM" 3
  has_node || fail 'node is not on PATH; install Node.js and open a new shell' 4
}

local_file_state() {
  if [ ! -f "$LOCAL_FILE" ]; then
    say "local file: $LOCAL_FILE (absent)"
  elif [ -n "$LOCAL_TRACKED" ]; then
    problem "$(tracked_warning)"
  elif git -C "$APP_ROOT" check-ignore -q "$LOCAL_FILE_NAME"; then
    say "local file: $LOCAL_FILE (present, git-ignored)"
  else
    problem "$LOCAL_FILE is not git-ignored; run: sh $0 init"
  fi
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

map_report() {
  brief=$(node "$TOOL/bin/requil.mjs" map-brief "$MAP" --repo "$REPO_ID" 2>&1) || {
    problem "the map at $MAP does not track the repository $REPO_ID ($(say "$brief" | head -n 1)); point REQUIL_MAP_DIR at the map of project $PROJECT_ID"
    return
  }
  title=$(say "$brief" | sed -n 's/^# Map brief: //p' | head -n 1)
  say "map project: $title"
  case $title in
    *"($PROJECT_ID)") ;;
    *) problem "this skill was generated for the project $PROJECT_ID, but the map at $MAP is $title; point REQUIL_MAP_DIR at the right map" ;;
  esac
  say "check: $(node "$TOOL/bin/requil.mjs" check "$MAP" --no-write 2>&1 | tail -n 1)"
  entry=$(say "$brief" | awk '/^## Tracked repositories/ { inside = 1; next } /^## / { inside = 0 } inside && /^- /' | grep -F "\`$REPO_ID\`" | head -n 1)
  say "repository: ${entry#- }"
  case $entry in
    *'local checkout `'*) ;;
    *) problem "the map does not know where $REPO_ID is checked out on this machine, so brief cannot list its commits; add the line '$REPO_ID: { path: $APP_ROOT }' to $MAP/repos.local.yaml (keep that file git-ignored in the map repository)" ;;
  esac
}

doctor() {
  [ $# -eq 0 ] || fail "$USAGE" 2
  if ! find_app_root; then
    problem "$(app_root_problem)"
    say "FAILED: $PROBLEMS problem(s)"
    return 1
  fi
  say "application repository: $APP_ROOT (tracked as $REPO_ID in the map project $PROJECT_ID)"
  if [ -n "${REQUIL_APP_ROOT:-}" ]; then
    say '  from the environment variable REQUIL_APP_ROOT'
  else
    say '  the git repository that holds this script'
  fi
  local_file_state
  if resolve_map; then
    say "map: $MAP"
    say "  from $MAP_SOURCE"
  else
    problem "$MAP_PROBLEM"
  fi
  if resolve_tool; then
    say "tool: $TOOL"
    say "  from $TOOL_SOURCE"
  else
    problem "$TOOL_PROBLEM"
  fi
  if ! has_node; then
    problem 'node is not on PATH; install Node.js and open a new shell'
  elif [ -n "$TOOL" ]; then
    tool_report
    [ -z "$MAP" ] || map_report
  fi
  if [ "$PROBLEMS" -eq 0 ]; then
    say 'OK: ready'
    return 0
  fi
  say "FAILED: $PROBLEMS problem(s)"
  return 1
}

init() {
  [ $# -eq 0 ] || fail "$USAGE" 2
  find_app_root || fail "$(app_root_problem)" 3
  if [ -f "$LOCAL_FILE" ]; then
    say "kept $LOCAL_FILE (it exists)"
  else
    printf 'REQUIL_MAP_DIR=\nREQUIL_TOOL_DIR=\n' > "$LOCAL_FILE" || fail "cannot write $LOCAL_FILE" 1
    say "wrote $LOCAL_FILE"
  fi
  if git -C "$APP_ROOT" check-ignore -q "$LOCAL_FILE_NAME"; then
    say "$LOCAL_FILE_NAME is git-ignored"
  else
    ignore_file=$APP_ROOT/.gitignore
    if [ -s "$ignore_file" ] && [ -n "$(tail -c 1 "$ignore_file")" ]; then
      printf '\n' >> "$ignore_file"
    fi
    printf '/%s\n' "$LOCAL_FILE_NAME" >> "$ignore_file" || fail "cannot write $ignore_file" 1
    say "added /$LOCAL_FILE_NAME to $ignore_file"
  fi
  say "next: set REQUIL_MAP_DIR and REQUIL_TOOL_DIR in $LOCAL_FILE (absolute, or relative to $APP_ROOT), then run: sh $0 doctor"
}

action=${1:-}
[ $# -eq 0 ] || shift
case $action in
  doctor)
    doctor "$@"
    exit $?
    ;;
  init)
    init "$@"
    exit $?
    ;;
  brief)
    resolve_all
    exec node "$TOOL/bin/requil.mjs" map-brief "$MAP" --repo "$REPO_ID" "$@"
    ;;
  check)
    resolve_all
    exec node "$TOOL/bin/requil.mjs" check "$MAP" "$@"
    ;;
  requil)
    [ $# -gt 0 ] || fail "$USAGE" 2
    resolve_all
    cd "$MAP" || fail "cannot enter $MAP" 3
    exec node "$TOOL/bin/requil.mjs" "$@"
    ;;
  *)
    fail "$USAGE" 2
    ;;
esac
