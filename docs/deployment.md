# Deployment — TRAPPIST-1 static site

Repeatable AWS hosting for **https://trappist.lewalabs.com**, defined as an AWS
CDK (TypeScript) app in [`../infra`](../infra) plus content scripts in
[`../scripts`](../scripts).

- **Infrastructure** (bucket, CloudFront, cert, DNS): `infra/` CDK app.
- **Content** (build → upload → invalidate): `scripts/deploy-site.sh`.
- **Rollback**: `scripts/rollback-site.sh`.

> **Gate D status: DEFINED, NOT APPLIED.** This document and the CDK app are
> prepared for review. `cdk synth` and a read-only `cdk diff` have been run; no
> AWS mutation has been performed. Apply only after Gate D review + commit.

---

## 1. Target architecture

| Concern | Decision |
| --- | --- |
| Origin | Private S3 bucket, **Block Public Access = all on**, SSE-S3, **versioned**, `DeletionPolicy: Retain` |
| Origin access | CloudFront **Origin Access Control (OAC)**; bucket policy allows `s3:GetObject` only from this distribution's ARN |
| CDN | CloudFront, `index.html` default root, **HTTPS redirect**, HTTP/2+3, TLS 1.2_2021, PriceClass 100 |
| TLS | ACM certificate for `trappist.lewalabs.com`, **DNS-validated in us-east-1** (required for CloudFront) |
| DNS | Route53 **A + AAAA alias** records for `trappist` only — created **only at cutover** (`trappist:createAliasRecords=true`); disabled during Gate D provisioning |
| HTML / `release.json` | `Cache-Control: no-cache`; CloudFront `CachingDisabled` (always revalidate) |
| `assets/*` (fingerprinted) | `Cache-Control: public, max-age=31536000, immutable`; CloudFront `CachingOptimized` |
| Missing asset | Surfaces an error status (OAC → 403), **never** 200 HTML — no catch-all rewrite |

**Account / environment (discovered read-only):**

| Item | Value |
| --- | --- |
| AWS account | `280415439178` |
| Local profile | `metrolunar` (IAM user; region `us-west-2`) — *the prompt assumed SSO env vars; none were exported, so use this profile or export SSO creds* |
| Stack region | **us-east-1** (cert + bucket + distribution + records in one region) |
| Route53 zone | `lewalabs.com.` → `Z1023830PMM34IK45VB5` |
| Preserved apex site | CloudFront `EKJ9XJKIVAZXF` + bucket `lewalabs-website-websitebucket-yfliwzylrhhw` + cert `ade943d6…` (**not touched**) |
| CDK bootstrap | **Not present** in us-east-1 — bootstrap required before first deploy |

The existing `lewalabs.com` cert only covers `lewalabs.com` / `www`, so this
app requests a **new** certificate for the subdomain. The parent zone is
imported, never recreated; no existing DNS record (apex A/AAAA, `www`, MX, TXT,
NS, SOA, ACM validation CNAMEs) is modified.

---

## 2. Prerequisites

```bash
# Node 18.18 (see .nvmrc). Node 18 is EOL — the CDK CLI warns but works.
node --version
aws --version

# Authenticate. Either export SSO creds, or use the profile:
export AWS_PROFILE=metrolunar

# MUST print account 280415439178 before anything else:
aws sts get-caller-identity

cd infra && npm ci   # installs aws-cdk-lib + local cdk CLI
```

Credentials are never stored in the repo. The **account is pinned** to
`280415439178` (context `trappist:awsAccountId`) and the region to `us-east-1`
in code: the CDK app aborts if ambient credentials resolve to another account,
and both scripts abort on an STS account mismatch. Supply credentials
externally (profile or SSO env) only.

---

## 3. Plan — synth & diff (no mutation)

```bash
cd infra

# Compile the CloudFormation template (works with NO credentials):
npm run synth        # → cdk synth

# Show the proposed resource diff against the account (read-only):
npm run diff         # → cdk diff --no-change-set
```

> **`--no-change-set` is required.** The pinned CDK CLI (2.162.1) defaults to
> *creating* a CloudFormation change set to compute the diff once the stack
> exists — a mutation. `npm run diff` pins `--no-change-set` so the diff is a
> pure template comparison with no AWS mutation. The runbook's "no mutation"
> claim depends on this flag; do not run a bare `cdk diff`.

Expected `cdk diff` **before cutover** (default `trappist:createAliasRecords=false`):
**6 resources, all additions** (`[+]`), nothing modified or deleted —

```
[+] AWS::S3::Bucket                        SiteBucket
[+] AWS::S3::BucketPolicy                   SiteBucket/Policy
[+] AWS::CertificateManager::Certificate    SiteCertificate
[+] AWS::CloudFront::ResponseHeadersPolicy  SecurityHeaders
[+] AWS::CloudFront::OriginAccessControl    SiteDistribution/Origin1/S3OriginAccessControl
[+] AWS::CloudFront::Distribution           SiteDistribution
```

The two `AWS::Route53::RecordSet` alias records appear **only** with
`-c trappist:createAliasRecords=true` (the Gate F cutover, §5a). Only IAM change
is the bucket policy (SSL-only deny + OAC read for this distribution). A
`BootstrapVersion` SSM parameter reference confirms bootstrap is required.

---

## 4. Bootstrap (one-time per account+region)

Required because no `CDKToolkit` stack exists in us-east-1:

```bash
cd infra
export AWS_PROFILE=metrolunar
npm run bootstrap -- aws://280415439178/us-east-1
# equivalently: npx cdk bootstrap aws://280415439178/us-east-1
```

---

## 5. Deploy infrastructure (Gate D+; after review + commit)

```bash
cd infra
export AWS_PROFILE=metrolunar
npm run deploy       # → cdk deploy  (review the change set, confirm IAM)
```

This deploy provisions hosting and validates the certificate **without** DNS
cutover (`createAliasRecords` defaults to false), so `trappist.lewalabs.com`
does **not** yet point at the new, empty distribution. That is the correct
Gate D / early-provisioning state.

**Deployment order for the first release:**

1. `cdk deploy` — provisions bucket, OAC, distribution, cert. **No production
   A/AAAA alias records are created.**
   - The ACM certificate **DNS-validates automatically** by writing its own
     `_xxx.trappist.lewalabs.com` validation CNAME into the Route53 zone (this
     is not the production alias). The deploy waits until the cert is
     **ISSUED**; record actual status, not just request acceptance.
2. Note the stack outputs: `BucketName`, `DistributionId`, `SiteUrl`, `DnsCutover`.
3. Publish content (§6) and verify against the CloudFront domain directly
   (`DistributionDomainName`) before any cutover.

## 5a. DNS cutover (Gate F only)

Only after the site is built, content-published, and verified on the
CloudFront domain, enable the alias records — a separate, explicit step:

```bash
cd infra
export AWS_PROFILE=metrolunar
npm run deploy -- -c trappist:createAliasRecords=true
# → creates the trappist.lewalabs.com A + AAAA alias records
```

Run `npm run diff -- -c trappist:createAliasRecords=true` beforehand — it shows
exactly the two added `RecordSet`s and nothing else, still via the read-only
`--no-change-set` path (the `npm run diff` script). To back the cutover out,
redeploy with the flag false (or omitted) to remove the alias records.

---

## 6. Publish content — build, upload, invalidate

Content upload is scripted so upload **order** and **cache headers** are
explicit, and the artifact is **verified before any upload**. From the repo
root:

```bash
scripts/deploy-site.sh --prepare-only                      # build+verify a clean artifact, STOP before AWS
export AWS_PROFILE=metrolunar
scripts/deploy-site.sh                                     # build current (clean) checkout, publish dist/
scripts/deploy-site.sh --skip-build                        # publish an already-built dist/ AS-IS
scripts/deploy-site.sh --skip-build --expected-sha <sha>   # …bound to a reviewed SHA
DIST_DIR=artifacts/<sha>/dist scripts/deploy-site.sh --skip-build   # publish a preserved artifact
```

Release identity and the publishable file set are owned by one helper,
`scripts/release.cjs`, so **hash coverage and upload coverage are the same
manifest** (all regular files under the artifact; a missing root `index.html`,
symlinks, and unsupported file types are all rejected before any S3 mutation).

The script:

1. **Fresh build:** refuses a **dirty working tree** *before building* (set
   `ALLOW_DIRTY=1` to override), captures the source SHA, and always builds into
   `./dist` (Vite outDir) — a fresh build with `DIST_DIR` set elsewhere is
   rejected. `release.cjs write` then records `dist/release.json` =
   `{ site, sourceSha (full 40), sourceDirty, appVersion, buildTime, artifactSha256 }`
   from the exact build just produced. `--prepare-only` stops here (no AWS
   access needed) so the exact artifact can be tested and retained.
2. **`--skip-build`:** never rebuilds and never rewrites `release.json`.
3. **Verify before publish (always):** `release.cjs verify` runs *before* any
   AWS access. It enforces the strict metadata schema (unknown fields rejected),
   a full-40-char `sourceSha`, and recomputes the digest — which binds every
   metadata field except the digest itself plus each file's own hash, so a
   changed `sourceSha`, `site`, or dirty marker fails even when file bytes are
   unchanged. A dirty artifact is refused unless `ALLOW_DIRTY=1`.
   `--expected-sha <sha>` additionally requires the recorded `sourceSha` to
   match (prefix of the full 40); it is never assumed to equal the uploader's
   HEAD.
4. Verifies identity **and aborts unless the account is the authorized
   `280415439178`** (not overridable by env), then reads `BucketName` /
   `DistributionId` from the stack outputs.
5. `publish_manifest` uploads in **publication order** — immutable `assets/*`
   (`max-age=1y`) first, then other dependencies, then `release.json`, and
   **`index.html` last** (`no-cache`) — every file via `s3 cp` (not `sync`) and
   **byte-verified** by re-download, exiting immediately on the first mismatch.
6. Invalidates only `/ /index.html /release.json /favicon.svg` (assets are
   immutable and never invalidated).

> **Why `cp`, not `sync`.** `s3 sync` compares size + mtime and **skips** a
> source file whose size equals the live object's — two different Vite builds
> readily produce an `index.html` of identical length, so `sync` could leave the
> old page live and the invalidation would then serve unchanged bytes. `cp`
> always uploads; the byte-compare afterward is the regression guard against
> exactly that equal-size skip.
>
> **Why `index.html` last.** It is the entrypoint that makes a release visible;
> publishing it only after its assets, other dependencies, and `release.json`
> are already stored (and verified) means a viewer never loads a homepage whose
> dependencies or metadata are missing.

**Artifact retention.** The bucket is versioned; old *noncurrent* versions
expire after 90 days (10 kept). For a durable rollback target, preserve the
complete built tree — including its `release.json` — under a per-commit path
that matches the rollback command's expected `…/dist` layout:

```bash
mkdir -p "artifacts/$(git rev-parse --short HEAD)"
cp -R dist "artifacts/$(git rev-parse --short HEAD)/dist"
```

---

## 7. Verify

```bash
# TLS + HTTP status
curl -sSI https://trappist.lewalabs.com | head -n 20

# Cache headers: HTML should be no-cache…
curl -sSI https://trappist.lewalabs.com/index.html   | grep -i cache-control
# …assets should be immutable/1y
curl -sSI https://trappist.lewalabs.com/assets/<hashed-file> | grep -i cache-control

# Release identity
curl -sS  https://trappist.lewalabs.com/release.json

# Private origin: anonymous direct S3 access must be DENIED
curl -sSI "https://$BUCKET.s3.us-east-1.amazonaws.com/index.html" | head -n 1   # expect 403
```

Also confirm in a fresh browser: all three tabs load, HTTPS padlock valid, a
missing asset returns an error status (not 200 HTML).

---

## 8. Rollback

Because assets are never deleted, the supported rollback re-publishes a
known-good **build directory** (see retention above):

```bash
export AWS_PROFILE=metrolunar
scripts/rollback-site.sh artifacts/<known-good-sha>/dist [expected-sha]
```

The script runs `release.cjs verify` (all metadata fields + digest, plus the
optional `expected-sha`) **before** touching AWS, then re-asserts assets and
**unconditionally overwrites** (via `cp` + byte-verify) the mutable files —
`index.html` / `favicon.svg` / `release.json`, coordinated as one release — and
invalidates the short-lived paths. Its `index.html` references hashed assets
that are still present in the bucket. This is the path to rehearse before the
Gate F cutover.

**If no local artifact was preserved**, reconstruct one from S3 rather than
hand-editing individual objects: object versioning keeps every prior
`index.html` / `release.json`. Download the **coordinated** versions from the
same release (record their `VersionId`s together at deploy time) into a `dist/`
tree, restore the matching hashed assets alongside, then roll back through the
script above — so content types, `Cache-Control`, byte-verification, and the
`release.json` ↔ `index.html` pairing are all handled correctly. Avoid
`copy-object --metadata-directive REPLACE` on a single object: it drops the
object's `Content-Type` (breaking rendering) and desynchronizes `release.json`
from the served `index.html`.

---

## 9. Rollback / teardown notes

- `cdk destroy` removes the distribution, cert, OAC, and DNS records but
  **retains the bucket** (`DeletionPolicy: Retain`) so released content is never
  lost. Empty and delete the bucket manually only if you truly intend to.
- Never deploy an unreviewed hotfix. Any change to `infra/` returns through
  review → commit → `npm run diff` (`cdk diff --no-change-set`) → `cdk deploy`.

---

## 10. Optional — GitHub Actions deployment

Not required (scripted local deploy is preferred). If added later, use
**branch/environment-scoped GitHub OIDC** to assume a deploy role — no
long-lived keys, and no deploy privileges for untrusted pull-request workflows.
See <https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws>.

---

## 11. Known limitations

- `npm audit` in `infra/` reports advisories in the CDK **build/deploy
  toolchain** — transitive deps of both `aws-cdk` (CLI) and `aws-cdk-lib`. None
  are in the site's own runtime bundle. On the versions pinned here the known
  advisories do not apply to how this stack is used: the bundling
  command-injection advisory concerns `NodejsFunction` (not used); the CLI
  credential-disclosure advisory excludes the pinned CLI `2.162.1`; the
  pattern-processing advisories require hostile input patterns, of which this
  app has none. Re-audit before each deploy and upgrade if the applicability
  changes.
- Node 18 is EOL. Local `synth`/`diff`/`typecheck`/lint pass on it (with a CLI
  warning), but **deploy is unverified** on it — run deploy validation on a
  supported Node (≥20) per
  <https://docs.aws.amazon.com/cdk/v2/guide/node-versions.html>. This document
  does not assert that a live deploy succeeds; that is Gate F evidence.
- The prompt assumed exported SSO credentials; this environment instead has the
  long-lived `metrolunar` IAM-user profile. Commands use `AWS_PROFILE=metrolunar`;
  substitute exported SSO env vars if/when available.
