#!/usr/bin/env bash
#
# deploy-site.sh — build the Vite site and publish it to the CDK-provisioned
# S3 origin, then invalidate the short-lived HTML at CloudFront.
#
# Infrastructure (bucket, distribution, cert, DNS) is created by the CDK app in
# infra/. This script only uploads content. It never reads or writes creds:
# authentication is external (AWS_PROFILE / SSO env) and the target account is
# a fixed authorized literal (see scripts/lib.sh).
#
# Usage:
#   AWS_PROFILE=metrolunar scripts/deploy-site.sh
#       Build the current (clean) checkout into dist/ and publish it.
#   scripts/deploy-site.sh --prepare-only
#       Build + write metadata + verify, then STOP before any AWS access, so
#       the exact artifact can be tested and retained. No credentials needed.
#   AWS_PROFILE=metrolunar scripts/deploy-site.sh --skip-build [--expected-sha <sha>]
#       Publish an already-built dist/ AS-IS (no rebuild, metadata untouched).
#   DIST_DIR=artifacts/<sha>/dist scripts/deploy-site.sh --skip-build
#       Publish a preserved artifact directory (skip-build only).
#
# Provenance: a fresh deploy REFUSES a dirty checkout (set ALLOW_DIRTY=1 to
# override) and always outputs to ./dist (Vite outDir); a fresh build into an
# alternate DIST_DIR is rejected. The artifact is VERIFIED before any upload.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"
# shellcheck source=scripts/lib.sh
source "$REPO_ROOT/scripts/lib.sh"

STACK_NAME="${STACK_NAME:-TrappistSiteStack}"
AWS_REGION="${AWS_REGION:-us-east-1}"
DIST_DIR="${DIST_DIR:-dist}"
RELEASE_TOOL="$REPO_ROOT/scripts/release.cjs"

SKIP_BUILD=0
PREPARE_ONLY=0
EXPECTED_SHA=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --skip-build) SKIP_BUILD=1; shift ;;
    --prepare-only) PREPARE_ONLY=1; shift ;;
    --expected-sha) EXPECTED_SHA="${2:-}"; shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 1 ;;
  esac
done

# Argument sanity.
if [[ "$SKIP_BUILD" -eq 0 && "$DIST_DIR" != "dist" ]]; then
  echo "ERROR: a fresh build always outputs to ./dist. To publish '$DIST_DIR', use --skip-build." >&2
  exit 1
fi
if [[ -n "$EXPECTED_SHA" && "$SKIP_BUILD" -eq 0 ]]; then
  echo "ERROR: --expected-sha applies only to --skip-build (a fresh build defines its own SHA)." >&2
  exit 1
fi
if [[ "$PREPARE_ONLY" -eq 1 && "$SKIP_BUILD" -eq 1 ]]; then
  echo "ERROR: --prepare-only builds a fresh artifact; it cannot combine with --skip-build." >&2
  exit 1
fi

# --- Fresh build: refuse a dirty checkout BEFORE building/publishing ---------
if [[ "$SKIP_BUILD" -eq 0 ]]; then
  SOURCE_SHA="$(git rev-parse HEAD)"
  if [[ -n "$(git status --porcelain)" ]]; then
    GIT_DIRTY=true
    if [[ "${ALLOW_DIRTY:-}" != "1" ]]; then
      echo "ERROR: working tree is dirty; refuse to build a deployable artifact. Commit/stash, or set ALLOW_DIRTY=1." >&2
      exit 1
    fi
    echo "WARNING: building from a DIRTY checkout (ALLOW_DIRTY=1)."
  else
    GIT_DIRTY=false
  fi

  echo "==> Building site (npm ci && npm run build)"
  npm ci
  npm run build

  echo "==> Writing release metadata (dist/release.json)"
  APP_VERSION="$(node -p "require('./package.json').version")"
  node "$RELEASE_TOOL" write "$DIST_DIR" "$SOURCE_SHA" "$GIT_DIRTY" "$APP_VERSION" >/dev/null
fi

# --- Verify the artifact BEFORE any AWS access or upload ---------------------
echo "==> Verifying artifact BEFORE publish"
node "$RELEASE_TOOL" verify "$DIST_DIR" "$EXPECTED_SHA"
cat "$DIST_DIR/release.json"

if [[ "$PREPARE_ONLY" -eq 1 ]]; then
  echo "==> --prepare-only: artifact built and verified at $DIST_DIR. Not published."
  echo "    Retain it, e.g.: mkdir -p artifacts/\$(git rev-parse --short HEAD) && cp -R $DIST_DIR artifacts/\$(git rev-parse --short HEAD)/dist"
  exit 0
fi

require_account

echo "==> Reading stack outputs from $STACK_NAME ($AWS_REGION)"
BUCKET="$(stack_output BucketName)"
DIST_ID="$(stack_output DistributionId)"
if [[ -z "$BUCKET" || "$BUCKET" == "None" ]]; then
  echo "ERROR: could not resolve BucketName. Is the infra stack deployed?" >&2
  exit 1
fi
echo "    bucket=$BUCKET distribution=$DIST_ID"

publish_manifest "$DIST_DIR"
invalidate_html

echo "==> Done. Verify: https://trappist.lewalabs.com"
node "$RELEASE_TOOL" verify "$DIST_DIR" "$EXPECTED_SHA" | sed 's/^/    /'
