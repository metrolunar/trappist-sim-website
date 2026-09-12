#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { StaticSiteStack } from '../lib/static-site-stack';

/**
 * CDK app entry point for the TRAPPIST-1 static site.
 *
 * Credentials are NEVER read from files here. The target account is a FIXED,
 * authorized literal (AUTHORIZED_ACCOUNT) so synth is deterministic and a deploy
 * with credentials for any other account is rejected before touching AWS. It is
 * not overridable: a `-c trappist:awsAccountId=...` that differs is rejected, so
 * reusing this app for another account requires a reviewed edit here. The region
 * is pinned to us-east-1 because CloudFront requires its ACM certificate there
 * and we keep the whole stack in one region.
 *
 * Production DNS cutover is a SEPARATE, explicitly-enabled step: the A/AAAA
 * alias records are created only when `trappist:createAliasRecords=true`. During
 * early provisioning (Gate D) the certificate DNS-validates and hosting is
 * built, but nothing points trappist.lewalabs.com at the new distribution until
 * the Gate F cutover enables the flag.
 *
 * `cdk synth` works with no credentials; `cdk diff` and `cdk deploy` require
 * valid credentials for the pinned account and a bootstrapped environment.
 */
const app = new cdk.App();

// Fixed, authorized target account. Changing this is a reviewed change, never
// a CLI/context override.
const AUTHORIZED_ACCOUNT = '280415439178';

const domainName = app.node.tryGetContext('trappist:domainName') as string;
const hostedZoneName = app.node.tryGetContext('trappist:hostedZoneName') as string;
const hostedZoneId = app.node.tryGetContext('trappist:hostedZoneId') as string;

// A context account id may be present (cdk.json documents it) but MUST equal
// the authorized literal — reject any differing override.
const accountCtx = app.node.tryGetContext('trappist:awsAccountId') as string | undefined;
if (accountCtx && accountCtx !== AUTHORIZED_ACCOUNT) {
  throw new Error(
    `Refusing to run: trappist:awsAccountId override ${accountCtx} != authorized ${AUTHORIZED_ACCOUNT}.`,
  );
}
const expectedAccount = AUTHORIZED_ACCOUNT;

// Alias cutover flag: default OFF. Accept boolean true or the string "true"
// (context passed via `-c trappist:createAliasRecords=true` arrives as a string).
const aliasCtx = app.node.tryGetContext('trappist:createAliasRecords');
const createAliasRecords = aliasCtx === true || aliasCtx === 'true';

// Abort early if ambient credentials resolve to a different account than the
// pinned target. (When there are no credentials — e.g. plain `cdk synth` —
// CDK_DEFAULT_ACCOUNT is unset and this guard is skipped.)
const ambientAccount = process.env.CDK_DEFAULT_ACCOUNT;
if (ambientAccount && expectedAccount && ambientAccount !== expectedAccount) {
  throw new Error(
    `Refusing to run: ambient AWS account ${ambientAccount} does not match the ` +
      `pinned target ${expectedAccount}. Check your AWS_PROFILE / SSO credentials.`,
  );
}

new StaticSiteStack(app, 'TrappistSiteStack', {
  domainName,
  hostedZoneName,
  hostedZoneId,
  createAliasRecords,
  // Pin account (deterministic synth + wrong-account deploys fail) and region
  // (CloudFront's certificate must live in us-east-1).
  env: {
    account: expectedAccount,
    region: 'us-east-1',
  },
  description: `Static hosting for ${domainName} (TRAPPIST-1 demo): private S3 origin, CloudFront + OAC, ACM cert${createAliasRecords ? ', Route53 alias records (CUTOVER ENABLED)' : ' (DNS cutover disabled)'}.`,
  tags: {
    Project: 'trappist-sim-website',
    ManagedBy: 'cdk',
    Site: domainName,
  },
});

app.synth();
