# infra — TRAPPIST-1 static hosting (AWS CDK)

TypeScript CDK app that provisions **infrastructure only** for
`https://trappist.lewalabs.com`:

- Private, versioned S3 bucket (Block Public Access on, retained on destroy).
- CloudFront distribution reaching S3 via **Origin Access Control** (OAC).
- ACM certificate for the subdomain, DNS-validated (us-east-1).
- Route53 A/AAAA alias records for `trappist` only — **cutover-gated**: created
  only with `-c trappist:createAliasRecords=true` (Gate F), off by default.

Site **content** is uploaded separately by `../scripts/deploy-site.sh` so that
upload order and per-object `Cache-Control` are controlled explicitly.

The stack imports the existing `lewalabs.com` hosted zone and never recreates
it or touches the existing apex distribution/bucket/cert or unrelated records.

## Commands

```bash
cd infra
npm ci

# Authenticate first (SSO env vars, or a profile):
export AWS_PROFILE=metrolunar
aws sts get-caller-identity          # confirm account 280415439178

npm run synth                        # cdk synth (no creds needed)
npm run diff                         # cdk diff --no-change-set (read-only; needs creds)
npm run bootstrap                    # one-time per account/region (see runbook)
npm run deploy                       # cdk deploy (Gate D+; requires review)

# Gate F cutover only — creates the production alias records:
npm run deploy -- -c trappist:createAliasRecords=true
```

The account is pinned to `280415439178`; the app aborts on a mismatch.

Full build/plan/deploy/verify/rollback runbook: [`../docs/deployment.md`](../docs/deployment.md).

Credentials are never stored in this app; account resolves from the ambient
CLI credentials and the region is pinned to `us-east-1`.
