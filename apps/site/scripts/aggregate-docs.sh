#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

set -euo pipefail

REPOS_INPUT="${DOCS_REPOS:-loop-protocol}"

IFS=',' read -r -a REPOS <<< "$REPOS_INPUT"

# apps/site, regardless of the caller's working directory
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MONOREPO_ROOT="$(cd "$ROOT_DIR/../.." && pwd)"

sync_file() {
  local src="$1"
  local dest="$2"
  if [[ -f "$src" ]]; then
    mkdir -p "$(dirname "$dest")"
    cp "$src" "$dest"
  fi
}

sync_dir() {
  local src="$1"
  local dest="$2"
  if [[ -d "$src" ]]; then
    rm -rf "$dest"
    mkdir -p "$dest"
    cp -R "$src"/. "$dest/"
  fi
}

# The current schemas are served under /schemas/v0.3.0/ (their canonical $id).
# The folders v0.1.1/, v0.2.0/ and v1/ in protocol/schemas are frozen copies of
# what was published; sync_dir mirrors them unchanged.
publish_current_schemas() {
  local schemas_dir="$1"
  local current_dir="$schemas_dir/v0.3.0"

  rm -rf "$current_dir"
  mkdir -p "$current_dir"
  cp "$schemas_dir"/*.schema.json "$current_dir/"
}

# Mirrored repo name -> path of its source tree inside the LocalLOOP monorepo.
# The mirror keeps its historical public URL (/projects/loop-protocol/...).
monorepo_path() {
  case "$1" in
    loop-protocol) printf '%s\n' "$MONOREPO_ROOT/protocol" ;;
    *) printf '%s\n' "$MONOREPO_ROOT/$1" ;;
  esac
}

resolve_local_source() {
  local repo_name="$1"
  local configured_root="${DOCS_LOCAL_ROOT:-}"
  local candidate=""

  if [[ -n "$configured_root" ]]; then
    candidate="${configured_root%/}/$repo_name"
    if [[ -d "$candidate" && -f "$candidate/README.md" ]]; then
      printf '%s\n' "$candidate"
      return 0
    fi
  fi

  candidate="$(monorepo_path "$repo_name")"
  if [[ -d "$candidate" && -f "$candidate/README.md" ]]; then
    printf '%s\n' "$candidate"
    return 0
  fi

  return 1
}

for repo in "${REPOS[@]}"; do
  repo_trimmed="$(echo "$repo" | xargs)"
  if [[ -z "$repo_trimmed" ]]; then
    continue
  fi

  if ! SRC="$(resolve_local_source "$repo_trimmed")"; then
    echo "Cannot find the source for $repo_trimmed in the monorepo ($(monorepo_path "$repo_trimmed")) or DOCS_LOCAL_ROOT." >&2
    exit 1
  fi
  echo "Syncing $repo_trimmed from $SRC"
  DEST="$ROOT_DIR/public/projects/$repo_trimmed"
  mkdir -p "$DEST"

  sync_file "$SRC/README.md" "$DEST/README.md"
  sync_file "$SRC/SPECIFICATION.md" "$DEST/SPECIFICATION.md"
  sync_file "$SRC/CHANGELOG.md" "$DEST/CHANGELOG.md"
  sync_file "$SRC/CONTRIBUTING.md" "$DEST/CONTRIBUTING.md"
  sync_file "$SRC/CODE_OF_CONDUCT.md" "$DEST/CODE_OF_CONDUCT.md"
  sync_file "$SRC/SECURITY.md" "$DEST/SECURITY.md"
  sync_file "$SRC/DOMAIN-POLICY.md" "$DEST/DOMAIN-POLICY.md"
  sync_file "$SRC/LICENSE" "$DEST/LICENSE"
  # LICENSE points at LICENSES/ for the full texts, so ship them together.
  sync_dir "$SRC/LICENSES" "$DEST/LICENSES"
  sync_file "$SRC/PROJECT_STRUCTURE.md" "$DEST/PROJECT_STRUCTURE.md"
  sync_file "$SRC/openapi.json" "$DEST/openapi.json"

  sync_dir "$SRC/docs" "$DEST/docs"
  sync_dir "$SRC/contexts" "$DEST/contexts"
  sync_dir "$SRC/schemas" "$DEST/schemas"
  sync_dir "$SRC/examples" "$DEST/examples"
  sync_dir "$SRC/rfcs" "$DEST/rfcs"
  sync_dir "$SRC/profiles" "$DEST/profiles"
  publish_current_schemas "$DEST/schemas"

done

echo "Documentation sync complete."
