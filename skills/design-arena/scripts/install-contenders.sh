#!/usr/bin/env bash
# Downloads (or updates) every contender skill listed in contenders.json.
# Only the skill folder is checked out (sparse checkout), so this stays small.
# Usage: install-contenders.sh [--all] [id ...]
#   no args : enabled contenders     --all : every contender     ids : just those
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONFIG="$HERE/../contenders.json"
ARENA_HOME="${DESIGN_ARENA_HOME:-$HOME/.design-arena}"
DEST="$ARENA_HOME/contenders"
mkdir -p "$DEST"

command -v git >/dev/null || { echo "git is required" >&2; exit 1; }
command -v node >/dev/null || { echo "node is required" >&2; exit 1; }

# Print "id<TAB>repo<TAB>skillPath" for the contenders to install.
list=$(node -e '
  const cfg = require(process.argv[1]);
  const args = process.argv.slice(2);
  const all = args.includes("--all");
  const ids = args.filter(a => a !== "--all");
  for (const c of cfg.contenders) {
    if (c.builtin) continue;
    if (ids.length ? ids.includes(c.id) : (all || c.enabled)) console.log([c.id, c.repo, c.skillPath].join("\t"));
  }' "$CONFIG" "$@")

[ -n "$list" ] || { echo "Nothing to install."; exit 0; }

while IFS=$'\t' read -r id repo path; do
  dir="$DEST/$id"
  if [ -d "$dir/.git" ] && [ -f "$dir/$path/SKILL.md" ]; then
    echo "↻ updating $id"
    git -C "$dir" pull -q --depth 1 || echo "  (could not update $id, keeping the installed copy)"
  else
    echo "↓ installing $id from $repo"
    rm -rf "$dir"
    git clone -q --depth 1 --filter=blob:none --sparse "$repo" "$dir"
    # MSYS_NO_PATHCONV: stop Git Bash on Windows from turning "/path/" into "C:/Program Files/Git/path/"
    (cd "$dir" && MSYS_NO_PATHCONV=1 git sparse-checkout set --no-cone "/$path/" "/LICENSE*" "/README*")
  fi
  if [ -f "$dir/$path/SKILL.md" ]; then
    echo "  ✓ $id → $dir/$path"
  else
    echo "  ✗ $id: SKILL.md not found at $path (the upstream repo may have moved it; fix skillPath in contenders.json)" >&2
  fi
done <<< "$list"
