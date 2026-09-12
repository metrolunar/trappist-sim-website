#!/usr/bin/env bash
#
# rollback-site.sh — restore a previously-built, known-good artifact.
#
# Because deploy-site.sh never deletes assets, every prior release's
# fingerprinted assets remain in the bucket. Rolling back re-publishes a
# known-good build directory: its index.html/release.json still reference
# hashed assets that are present.
#
# Usage:
#   AWS_PROFILE=metrolunar scripts/rollback-site.sh <path-to-known-good-dist> [expected-sha]
#
# <dist> must contain a release.json whose artifactSha256 matches its contents
# (as written by deploy-site.sh / scripts/release.cjs). If [expected-sha] is
# given, the artifact's recorded sourceSha must match it. Preserve artifacts:
#   mkdir -p artifacts/<sha> && cp -R dist artifacts/<sha>/dist
# then roll back to artifacts/<sha>/dist.
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"
# shellcheck source=scripts/lib.sh
source "$REPO_ROOT/scripts/lib.sh"

GOOD_DIST="${1:-}"
EXPECTED_SHA="${2:-}"
if [[ -z "$GOOD_DIST" || ! -d "$GOOD_DIST" ]]; then
  echo "Usage: $0 <path-to-known-good-dist> [expected-sha]" >&2
  exit 1
fi

STACK_NAME="${STACK_NAME:-TrappistSiteStack}"
AWS_REGION="${AWS_REGION:-us-east-1}"
RELEASE_TOOL="$REPO_ROOT/scripts/release.cjs"

# Validate integrity/identity (and expected SHA, if given) before touching AWS.
echo "==> Validating artifact $GOOD_DIST"
node "$RELEASE_TOOL" verify "$GOOD_DIST" "$EXPECTED_SHA"

require_account

BUCKET="$(stack_output BucketName)"
DIST_ID="$(stack_output DistributionId)"
echo "    rolling back to $GOOD_DIST -> s3://$BUCKET"

# Re-assert assets first (idempotent; prior hashed assets already present),
# then unconditionally overwrite mutable files (cp + byte-verify).
publish_manifest "$GOOD_DIST"
invalidate_html

echo "==> Rolled back. Verify: https://trappist.lewalabs.com"
node "$RELEASE_TOOL" verify "$GOOD_DIST" "$EXPECTED_SHA" | sed 's/^/    /'
