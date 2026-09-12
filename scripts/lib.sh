#!/usr/bin/env bash
#
# lib.sh — shared helpers for site publish/rollback. Source it; do not execute.
#
# Callers must set (before calling): STACK_NAME, AWS_REGION, and BUCKET / DIST_ID
# (BUCKET/DIST_ID via `stack_output`). Authentication is external (AWS_PROFILE
# or SSO env); nothing here reads or writes credentials.

# The infrastructure target account is a FIXED, authorized literal. It is NOT
# overridable by environment: reusing this implementation for another account
# must be a reviewed change to this line (and to infra/bin/trappist-site.ts).
readonly AUTHORIZED_ACCOUNT="280415439178"

REPO_ROOT_LIB="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RELEASE_TOOL="$REPO_ROOT_LIB/scripts/release.cjs"

# Fail unless the caller's credentials resolve to the authorized account.
require_account() {
  echo "==> Verifying AWS identity"
  local acct
  acct="$(aws sts get-caller-identity --query Account --output text)"
  aws sts get-caller-identity --output table
  if [[ "$acct" != "$AUTHORIZED_ACCOUNT" ]]; then
    echo "ERROR: credentials target account '$acct' but the authorized target is '$AUTHORIZED_ACCOUNT'. Aborting." >&2
    exit 1
  fi
}

# Print one CloudFormation stack output value.
stack_output() {
  aws cloudformation describe-stacks --region "$AWS_REGION" --stack-name "$STACK_NAME" \
    --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text
}

# Publish the artifact from a single manifest (scripts/release.cjs), so hash
# coverage == upload coverage. `assets/*` upload with a 1-year immutable cache;
# everything else with no-cache. EVERY file is uploaded with `cp` (never
# `sync` — which skips equal-size files) and byte-verified by re-download. No
# --delete: prior hashed assets are retained for rollback.
publish_manifest() { # $1 = dist dir
  local dist="$1" mode rel tmp cache manifest
  # Capture the manifest up front: if release.cjs rejects the artifact (missing
  # index.html, symlink, unsupported type, …) the command substitution fails
  # under `set -e` and no upload happens. The manifest is already emitted in
  # PUBLICATION ORDER: assets, then other deps, then release.json, then
  # index.html LAST — so a newly-visible homepage never precedes its deps or
  # metadata. Each cp is byte-verified; the first failure exits immediately.
  manifest="$(node "$RELEASE_TOOL" manifest "$dist")"
  echo "==> Publishing artifact (assets → deps → release.json → index.html)"
  while IFS=$'\t' read -r mode rel; do
    [[ -n "$rel" ]] || continue
    if [[ "$mode" == "immutable" ]]; then
      cache="public, max-age=31536000, immutable"
    else
      cache="no-cache"
    fi
    echo "    cp $rel ($mode)"
    aws s3 cp "$dist/$rel" "s3://$BUCKET/$rel" \
      --region "$AWS_REGION" \
      --cache-control "$cache" \
      --no-progress
    tmp="$(mktemp)"
    aws s3api get-object --region "$AWS_REGION" --bucket "$BUCKET" --key "$rel" "$tmp" >/dev/null
    if ! cmp -s "$dist/$rel" "$tmp"; then
      rm -f "$tmp"
      echo "ERROR: stored object '$rel' does not match local bytes after upload. Aborting." >&2
      exit 1
    fi
    rm -f "$tmp"
  done <<< "$manifest"
}

# Invalidate only the short-lived paths (assets are immutable, never invalidated).
invalidate_html() {
  if [[ -n "${DIST_ID:-}" && "$DIST_ID" != "None" ]]; then
    echo "==> Invalidating CloudFront short-lived paths"
    aws cloudfront create-invalidation --distribution-id "$DIST_ID" \
      --paths "/" "/index.html" "/release.json" "/favicon.svg" --output table
  fi
}
