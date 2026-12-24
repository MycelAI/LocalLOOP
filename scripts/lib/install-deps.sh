#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

# Source this file, then call `install_deps <dir>`: installs the tree's
# dependencies from its lockfile when node_modules is missing or was installed
# from a different lockfile. The reinstall starts from an empty node_modules,
# because installing over an old tree can leave removed packages behind.
install_deps() {
  local dir="$1" lock tool stamp want
  if [[ -f "$dir/bun.lock" ]]; then lock="$dir/bun.lock" tool=bun; else lock="$dir/package-lock.json" tool=npm; fi
  stamp="$dir/node_modules/.lock-sha256"
  want="$(sha256sum "$lock" | cut -d' ' -f1)"
  [[ -f "$stamp" && "$(<"$stamp")" == "$want" ]] && return 0
  rm -rf "$dir/node_modules"
  if [[ "$tool" == bun ]]; then
    (cd "$dir" && bun install --frozen-lockfile)
  else
    (cd "$dir" && "${NPM:-npm}" ci)
  fi
  echo "$want" > "$stamp"
}
