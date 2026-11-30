#!/usr/bin/env bash
# Installs the design-arena skill and downloads its contender skills.
#
#   bash install.sh             # for you, in ~/.claude/skills (every project)
#   bash install.sh --project   # only this project, in ./.claude/skills
#   bash install.sh --all       # also download the benched contenders
#
# One-liner:
#   curl -fsSL https://raw.githubusercontent.com/Luis-lhgdf/design-arena/main/install.sh | bash
set -euo pipefail

REPO="https://github.com/Luis-lhgdf/design-arena"
TARGET="$HOME/.claude/skills"
EXTRA=()
for a in "$@"; do
  case "$a" in
    --project) TARGET="$PWD/.claude/skills" ;;
    --all) EXTRA+=(--all) ;;
    *) echo "unknown option: $a" >&2; exit 1 ;;
  esac
done

SRC=""
if [ -n "${BASH_SOURCE[0]:-}" ] && [ -f "$(dirname "${BASH_SOURCE[0]}")/skills/design-arena/SKILL.md" ]; then
  SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/skills/design-arena"
else
  TMP="$(mktemp -d)"
  trap 'rm -rf "$TMP"' EXIT
  git clone -q --depth 1 "$REPO" "$TMP/design-arena"
  SRC="$TMP/design-arena/skills/design-arena"
fi

mkdir -p "$TARGET"
rm -rf "$TARGET/design-arena"
cp -R "$SRC" "$TARGET/design-arena"
chmod +x "$TARGET/design-arena/scripts/"*.sh
echo "✓ design-arena skill installed in $TARGET/design-arena"

bash "$TARGET/design-arena/scripts/install-contenders.sh" "${EXTRA[@]}"

echo
echo "Done. In Claude Code, try:"
echo '  /design-arena landing page for a specialty coffee subscription'
