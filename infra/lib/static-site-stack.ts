import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as cloudfront from 'aws-cdk-lib/aws-cloudfront';
import * as origins from 'aws-cdk-lib/aws-cloudfront-origins';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as targets from 'aws-cdk-lib/aws-route53-targets';

export interface StaticSiteStackProps extends cdk.StackProps {
  /** Fully-qualified site name, e.g. trappist.lewalabs.com */
  readonly domainName: string;
  /** Parent public hosted zone name, e.g. lewalabs.com */
  readonly hostedZoneName: string;
  /** Parent public hosted zone id (imported, never recreated) */
  readonly hostedZoneId: string;
  /**
   * Create the production A/AAAA alias records for the subdomain. Default
   * false: early provisioning (Gate D) validates the certificate and builds
   * hosting without cutting DNS over. Set true only at the Gate F cutover.
   */
  readonly createAliasRecords: boolean;
}

/**
 * Provisions repeatable static hosting for the TRAPPIST-1 demo:
 *
 *   - Private S3 REST origin (Block Public Access on, versioned, retained).
 *   - CloudFront distribution reaching the bucket through Origin Access
 *     Control (OAC); the bucket policy trusts only this distribution.
 *   - ACM certificate for the subdomain, DNS-validated in the imported zone.
 *   - Route53 A/AAAA alias records for the subdomain only.
 *
 * This stack defines INFRASTRUCTURE ONLY. Site objects are uploaded out of
 * band by scripts/deploy-site.sh so upload order (assets before HTML) and
 * per-object Cache-Control are controlled explicitly. Nothing here recreates
 * the parent zone or touches the existing apex (lewalabs.com) distribution,
 * bucket, certificate, or unrelated DNS records.
 */
export class StaticSiteStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: StaticSiteStackProps) {
    super(scope, id, props);

    const { domainName, hostedZoneName, hostedZoneId, createAliasRecords } = props;

    // --- Imported parent zone (read/append only; never recreated) ----------
    const zone = route53.HostedZone.fromHostedZoneAttributes(this, 'ParentZone', {
      hostedZoneId,
      zoneName: hostedZoneName,
    });

    // --- Private origin bucket ---------------------------------------------
    // Versioned so prior artifacts and hashed assets are retained for
    // rollback; RETAIN so `cdk destroy` never deletes released content.
    const siteBucket = new s3.Bucket(this, 'SiteBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      publicReadAccess: false,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      // Expire only *noncurrent* versions so the live artifact is untouched
      // while old rollback targets are pruned after a generous window.
      lifecycleRules: [
        {
          id: 'expire-old-noncurrent-versions',
          noncurrentVersionExpiration: cdk.Duration.days(90),
          noncurrentVersionsToRetain: 10,
          abortIncompleteMultipartUploadAfter: cdk.Duration.days(7),
        },
      ],
    });

    // --- TLS certificate (must be us-east-1; this stack is us-east-1) -------
    const certificate = new acm.Certificate(this, 'SiteCertificate', {
      domainName,
      validation: acm.CertificateValidation.fromDns(zone),
    });

    // --- Cache behaviors ----------------------------------------------------
    // HTML + release metadata: always revalidate at the edge so a new build is
    // visible immediately (min/default/max TTL all 0). Fingerprinted assets:
    // honor the origin's `immutable, max-age=1y` header and cache long.
    const htmlCachePolicy = cloudfront.CachePolicy.CACHING_DISABLED;
    const assetCachePolicy = cloudfront.CachePolicy.CACHING_OPTIMIZED;

    // Baseline security headers for a static site (HSTS, nosniff, no framing).
    const responseHeaders = new cloudfront.ResponseHeadersPolicy(this, 'SecurityHeaders', {
      comment: 'TRAPPIST static site security headers',
      securityHeadersBehavior: {
        contentTypeOptions: { override: true },
        frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
        referrerPolicy: {
          referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
          override: true,
        },
        strictTransportSecurity: {
          accessControlMaxAge: cdk.Duration.days(365),
          includeSubdomains: true,
          override: true,
        },
      },
    });

    // OAC-backed origin: CloudFront signs origin requests; S3 stays private.
    const s3Origin = origins.S3BucketOrigin.withOriginAccessControl(siteBucket);

    // --- CloudFront distribution -------------------------------------------
    // No catch-all rewrite to index.html: a missing asset must surface an
    // error status (OAC yields 403 from the private bucket), never 200 HTML.
    const distribution = new cloudfront.Distribution(this, 'SiteDistribution', {
      comment: `TRAPPIST-1 demo — ${domainName}`,
      defaultRootObject: 'index.html',
      domainNames: [domainName],
      certificate,
      minimumProtocolVersion: cloudfront.SecurityPolicyProtocol.TLS_V1_2_2021,
      httpVersion: cloudfront.HttpVersion.HTTP2_AND_3,
      priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
      // Default behavior serves index.html, favicon, and release.json (short).
      defaultBehavior: {
        origin: s3Origin,
        viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
        cachePolicy: htmlCachePolicy,
        responseHeadersPolicy: responseHeaders,
        compress: true,
      },
      additionalBehaviors: {
        // Fingerprinted, immutable build output.
        'assets/*': {
          origin: s3Origin,
          viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
          allowedMethods: cloudfront.AllowedMethods.ALLOW_GET_HEAD,
          cachePolicy: assetCachePolicy,
          responseHeadersPolicy: responseHeaders,
          compress: true,
        },
      },
    });

    // --- DNS alias records for the subdomain only (Gate F cutover) ---------
    // Created ONLY when createAliasRecords is true. Certificate DNS validation
    // (its own _xxx CNAME) is independent of these records, so the cert can
    // still validate during Gate D with the cutover disabled.
    if (createAliasRecords) {
      const recordName = domainName.slice(0, domainName.length - hostedZoneName.length - 1);
      const aliasTarget = route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution));

      new route53.ARecord(this, 'SiteAliasA', {
        zone,
        recordName,
        target: aliasTarget,
        comment: 'TRAPPIST-1 demo site (managed by CDK)',
      });
      new route53.AaaaRecord(this, 'SiteAliasAAAA', {
        zone,
        recordName,
        target: aliasTarget,
        comment: 'TRAPPIST-1 demo site (managed by CDK)',
      });
    }

    // --- Outputs consumed by scripts/deploy-site.sh ------------------------
    new cdk.CfnOutput(this, 'BucketName', {
      value: siteBucket.bucketName,
      description: 'Private origin bucket to sync build output into.',
    });
    new cdk.CfnOutput(this, 'DistributionId', {
      value: distribution.distributionId,
      description: 'CloudFront distribution id for invalidations.',
    });
    new cdk.CfnOutput(this, 'DistributionDomainName', {
      value: distribution.distributionDomainName,
      description: 'CloudFront domain (for the Route53 alias / debugging).',
    });
    new cdk.CfnOutput(this, 'SiteUrl', {
      value: `https://${domainName}`,
      description: 'Public site URL.',
    });
    new cdk.CfnOutput(this, 'DnsCutover', {
      value: createAliasRecords ? 'ENABLED (A/AAAA alias records created)' : 'DISABLED (no alias records; pre-cutover)',
      description: 'Whether production DNS alias records for the subdomain exist.',
    });
  }
}
