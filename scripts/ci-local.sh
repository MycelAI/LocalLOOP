#!/usr/bin/env bash
# SPDX-FileCopyrightText: 2025-2026 Alphin Tom / Mycel UG (haftungsbeschränkt)
# SPDX-License-Identifier: MIT

# The static part of the required Gate workflow, which also runs the DB-backed
# backend tests. No Playwright (site.yml). Usage: scripts/ci-local.sh [backend|site|protocol|simulations|conformance|org-profile|reuse|links|domains|notices]...
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
NPM="${NPM:-$(command -v /home/alphin/.volta/bin/npm || command -v npm)}"
source "$ROOT/scripts/lib/install-deps.sh"
targets=("$@")
[[ ${#targets[@]} -eq 0 ]] && targets=(protocol simulations conformance backend site org-profile reuse links domains notices)

step() { printf '\n==> %s\n' "$*"; }

for t in "${targets[@]}"; do
  case "$t" in
    protocol)
      cd "$ROOT/protocol"
      step "protocol: domains + schemas"
      ./scripts/check-domains.sh
      install_deps "$PWD"
      "$NPM" run test
      node scripts/check-claims.js
      # The profile vectors otherwise run only in the path-filtered protocol.yml,
      # which is not a required check: a schema change that breaks a vector
      # could merge through the required gate.
      step "protocol: profile conformance vectors"
      for profile in core-dp battery packaging waste-shipment; do
        "$NPM" run -s "conformance:$profile" >/dev/null || { "$NPM" run -s "conformance:$profile" | tail -40; exit 1; }
        echo "conformance:$profile ok"
      done
      ;;
    simulations)
      install_deps "$ROOT/protocol"
      cd "$ROOT/simulations"
      step "simulations: committed results and page data equal a fresh run"
      "$NPM" run -s check
      node export-site.mjs --check
      ;;
    conformance)
      cd "$ROOT"
      step "conformance: site mirror in sync with protocol/"
      # Fingerprint the mirror's files before and after re-mirroring: any
      # change (an edit, a deletion, or a new file git diff would not see
      # because it is untracked) means protocol/ was not re-mirrored. Comparing
      # contents, not git status, lets an already re-mirrored but uncommitted
      # change pass, so the check also works before committing.
      mirror_state() { (cd apps/site/public/projects && find . -type f -print0 | sort -z | xargs -0 sha256sum); }
      before="$(mirror_state)"
      bash apps/site/scripts/aggregate-docs.sh >/dev/null
      if [[ "$before" != "$(mirror_state)" ]]; then
        diff <(echo "$before") <(mirror_state) | head -20 || true
        echo "Site mirror out of sync: run bash apps/site/scripts/aggregate-docs.sh and add the result" >&2
        exit 1
      fi
      cd "$ROOT/apps/backend"
      install_deps "$PWD"
      bun run check:conformance
      ;;
    backend)
      cd "$ROOT/apps/backend"
      step "backend: domains, typecheck, lint, schema copies"
      ./scripts/check-domains.sh
      install_deps "$PWD"
      bun run typecheck
      bun run lint
      bun run check:schemas
      step "backend: shipped legal files in sync with the root"
      bash "$ROOT/scripts/sync-legal.sh" --check
      step "backend: workflows use the Bun and service images that ship"
      node "$ROOT/scripts/check-ci-versions.mjs"
      ;;
    site)
      cd "$ROOT/apps/site"
      step "site: domains, lint, typecheck"
      node scripts/check-domains.cjs
      install_deps "$PWD"
      bun run lint
      bun run typecheck
      step "site: published legal files (public/licenses) in sync with the root"
      bash "$ROOT/scripts/sync-legal.sh" --check
      ;;
    org-profile)
      cd "$ROOT/ops/org-profile"
      step "org-profile: policy checks"
      bash scripts/check-policy.sh
      bash scripts/check-security-pointer.sh
      ;;
    domains)
      cd "$ROOT"
      step "domains: former hostnames appear only where allowed (repo-wide)"
      # loop.urbnia.com and loop.urbnia.com/api/ are the only canonical hosts.
      # Allowed: changelog history, internal ledger records, domain policies and
      # checks, the Traefik redirect labels, and docs describing those redirects.
      if git grep --untracked -n -E 'localloop\.urbnia\.com|loop-api\.urbnia\.com' -- . \
          ':!*CHANGELOG.md' ':!ops/ledger' ':!*DOMAIN-POLICY.md' ':!*check-domains*' \
          ':!apps/site/docker-compose.yml' ':!scripts/ci-local.sh' ':!CLAUDE.md' ':!AGENTS.md' \
          ':!README.md' ':!SECURITY.md' ':!CONTRIBUTING.md' ':!docs/assets/diagrams'; then
        echo "Former hostnames found: use https://loop.urbnia.com or https://loop.urbnia.com/api/" >&2
        exit 1
      fi
      echo "former hostnames only in allowed places"
      ;;
    links)
      cd "$ROOT"
      step "links: README badges show the released versions"
      node scripts/check-versions.mjs
      step "links: relative links and anchors in Markdown"
      node scripts/check-links.mjs
      ;;
    notices)
      step "notices: THIRD_PARTY_NOTICES.md matches the lockfiles"
      # The listed packages include linux-x64 binaries.
      if [[ "$(uname -sm)" == "Linux x86_64" ]]; then
        install_deps "$ROOT/apps/site"
        install_deps "$ROOT/apps/backend"
        node "$ROOT/scripts/third-party-notices.mjs" --check
      else
        echo "SKIP: only on Linux x86_64"
      fi
      ;;
    reuse)
      cd "$ROOT"
      step "reuse: every file has copyright and licence information (REUSE 3.3)"
      if command -v reuse >/dev/null 2>&1; then
        reuse lint
      elif command -v uvx >/dev/null 2>&1; then
        uvx reuse lint
      else
        echo "SKIP: neither reuse nor uvx is installed (pipx install reuse, or install uv)"
      fi
      ;;
    *) echo "unknown target: $t" >&2; exit 2 ;;
  esac
done
printf '\nAll requested checks passed.\n'
