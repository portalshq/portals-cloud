# Lore production security guide

This is the canonical deployment and incident-response guide. The accepted
architecture is [ADR 0006](../architecture-decision-records/0006-lore-production-security-boundary.md).
The concise operator sequence is in
[production release procedure](production-release-procedure.md).

## Rollout status and fail-closed gates

This repository intentionally defaults to containment: Lore and the retired
control plane are at zero, the Auth Gateway may run for readiness and bootstrap
work, public ingress is off, and all release assertions are false. The
public-host implementation is a target configuration until its explicit
cutover evidence is recorded in the live runbook; it does not authorize an
apply or change the current production record by itself.
The repository now contains the private Auth Gateway
runtime, Cognito authorization-code/PKCE flow, KMS RS256 signer and live JWKS,
persistent ReBAC/API-key implementation, recovery controls, and compatible Px
login flow. It does **not** authorize reopening by itself.

Before a release assertion changes, grant the documented security-bootstrap
permissions, deploy the runtime and security controls, publish signed
digest-pinned images, rotate and verify live credentials, and pass the
staging/production gates below. A missing component is a release blocker;
never bypass it by setting an assertion manually.

The current AWS caller is the temporary `portals-pulumi-deployer` IAM user.
Its scoped rollout policies are intentionally temporary; they do not make a
long-lived access key production-safe. Use it only for this contained cutover,
then migrate deployment to short-lived role sessions, remove static access
keys, and retire the user before the identity revision is complete.

## Non-negotiable invariants

- Public DNS exposes only `lore.portals.works` and `auth.portals.works` on TLS `443`.
- `8083`, `41337`, and `41339` are closed externally; there is no NLB.
- One ECS-optimized EC2 host uses `host` network mode in an IGW-routed public
  subnet. It receives only the lifecycle-managed Elastic IP; task roles remain
  scoped and no workload has static AWS credentials.
- The host security group permits ALB-only ingress to `41337`, `8084`, `8085`,
  and `8088`. `41339`, `8086`, `8087`, and SSH have no public ingress.
- There is no NAT gateway, Service Connect namespace, Envoy proxy, or task ENI
  data plane. Flow Logs and the public-subnet NACL are secondary controls.
- `publicIngressEnabled` stays false until `authGatewayReady`,
  `securityControlsEnabled`, and `releaseGateApproved` are all true.
- Lore production startup fails closed without complete JWT verification and
  disabled AdminService.
- Images are ECR digest references. Mutable tags are build inputs only, never
  deployment pins.
- `infra/lore/versions.yaml` identifies one compatible Lore, control-plane,
  Lore CLI, and Px release. Public ingress rejects a contained/incomplete
  manifest even when individual images are otherwise healthy.
- A `200` liveness response is not a release gate. Readiness must prove S3,
  DynamoDB, locks, and the authenticated Px workflow.

## Endpoint inventory

| Endpoint | Exposure | Caller | Purpose |
|---|---|---|---|
| `lore.portals.works:443` | Public through ALB/WAF | Px/Lore clients | TLS gRPC and authenticated repository operations |
| `auth.portals.works:443` | Public through ALB/WAF | Px/browser | gRPC auth exchange, OAuth callback, and JWKS publication |
| Lore `41337` | Private task network | ALB only | Plaintext h2c gRPC residual-risk hop |
| Lore `41339` | Task-local | ECS readiness only | Store-aware container readiness |
| Legacy control plane `8083` | Absent; desired count locked to zero | None | Retired unfinished issuer/API; local migration work only |
| Auth Gateway `8084`/`8085` | ECS host ports; host SG allows ALB only | ALB only | Plaintext gRPC/HTTP residual-risk hops |
| Auth Gateway `8086` | Loopback only | Host-local callers only | Idempotent ReBAC/API-key mutations |
| Auth Gateway `8087` | Loopback only | Lore at `127.0.0.1` only | Repository create/delete ReBAC coordination |
| Neon PostgreSQL | TLS public endpoint; EIP allowlisted | Backend task | Application system of record |
| RDS PostgreSQL/S3/DynamoDB | VPC/private AWS endpoint | Scoped roles/host SG | Auth/control metadata and Lore stores |

### Presigned representation URLs

Production presign is WIP. Before enabling it, supply a dedicated server-only
HMAC key, expose the scoped HTTP routes through HTTPS, and prevent signed query
tokens from reaching logs. Nap already derives the Cloud HTTP origin; clients
must never receive the signing key.

## Architecture and the meaning of a network hop

A **hop** is one leg of a request between two components. A Px operation does
not travel directly from the laptop to Lore in one connection: the first hop
is Px to the ALB, and the next hop is the ALB to a private ECS task. TLS on one
hop does not automatically encrypt the next one.

```mermaid
flowchart TB
    subgraph Clients["User and CI devices"]
        User["Human user"]
        Browser["Browser"]
        Px["Px CLI"]
        LoreCLI["Pinned Lore CLI"]
        Keyring["OS keyring"]
        CI["CI service account"]
        User --> Px --> LoreCLI
        Px --> Browser
        LoreCLI <--> Keyring
    end

    subgraph Identity["AWS-managed identity"]
        Cognito["Invitation-only Cognito user pool<br/>passkey-first, TOTP recovery<br/>no identity pool or AWS credentials"]
    end

    subgraph Edge["Public edge — only TCP 443"]
        DNS["lore.portals.works<br/>auth.portals.works"]
        WAF["WAF rate and reputation controls"]
        ALB["ALB + ACM public certificate<br/>TLS terminates here"]
        DNS --> WAF --> ALB
    end

    subgraph HostVpc["Single-purpose public-host VPC"]
        AuthHop["Hop 2A: ALB→host plaintext HTTP/HTTP2<br/>8084 and 8085"]
        LoreHop["Hop 2B: ALB→host plaintext h2c<br/>41337"]
        Gateway["Auth Gateway<br/>OAuth, token exchange, ReBAC, API keys"]
        Lore["Lore server<br/>authoritative JWT checks<br/>AdminService disabled"]
        Backend["Unified Backend<br/>invitations, leads, CRM"]
        Neon["Neon PostgreSQL over TLS<br/>application system of record"]
        RDS["Encrypted RDS<br/>Auth/control configuration metadata"]
        Secrets["Secrets Manager<br/>API-key HMAC pepper"]
        S3["Private versioned S3<br/>repository objects"]
        Dynamo["DynamoDB + PITR<br/>metadata, pointers, locks"]

        ALB -->|"auth.portals.works"| AuthHop --> Gateway
        ALB -->|"lore.portals.works"| LoreHop --> Lore
        ALB -->|"api.portals.works :8088"| Backend
        Gateway --> RDS
        Backend --> Neon
        Gateway --> Secrets
        Lore --> S3
        Lore --> Dynamo
        Lore -->|"loopback ReBAC :8087"| Gateway
        Lore -.->|"HTTPS JWKS refresh"| Gateway
    end

    subgraph SupplyChain["Signing and release supply chain"]
        KMS["KMS RS256 signing key"]
        ECR["ECR digest-pinned images"]
        BOM["versions.yaml release BOM"]
        BOM --> ECR
    end

    Browser <-->|"trusted TLS login"| Cognito
    Cognito -->|"browser redirect: PKCE-bound code"| DNS
    LoreCLI -->|"Hop 1: TLS 443"| DNS
    CI -->|"Hop 1: TLS 443 API-key exchange"| DNS
    Gateway -->|"sign short-lived JWTs"| KMS
    ECR --> Gateway
    ECR --> Lore
```

The external hop is protected by the ACM certificate. A certificate failure is
fail-closed: the browser, Px, or Lore CLI refuses the connection before it
sends a token or repository payload. The two ALB-to-task hops are currently
unencrypted. Security groups make them private and restrict the permitted
source to the ALB, but security groups do not provide cryptographic secrecy.

This does **not** mean that an arbitrary internet caller, another AWS customer,
or an ordinary workload can promiscuously sniff the packets. AWS authenticates
ALB-to-target VPC traffic at the packet layer, and ENI isolation prevents the
shared-LAN sniffing model familiar from unmanaged networks. The residual case
requires a compromised endpoint or routing/inspection component, deliberate
traffic observation with privileged AWS control-plane access, or a future
network design that introduces an untrusted path. See AWS's
[ALB target-group security description](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-target-groups.html).

If a principal acquires one of those path-observation capabilities, the
unencrypted application payload can include:

- Hop 2A: eight-hour authentication tokens, service-account API keys, issued
  repository tokens, and OAuth callback data. The authorization code is
  PKCE-bound, which limits the value of the code alone.
- Hop 2B: five-minute repository tokens, repository content, metadata, and
  requested operations.

The staged resolution is:

1. Near term: keep the VPC single-purpose and unpeered, disable automatic
   public IPv4 assignment, use one lifecycle-managed EIP, source host ingress
   only from the ALB security group, bound token lifetimes, keep Flow Logs
   active, and explicitly review the risk every 90 days. This is the accepted
   initial-production boundary.
2. Re-encryption: add TLS listeners to both Lore and the Auth Gateway and change
   all three ALB target groups to `HTTPS`. Each task can generate a short-lived
   self-signed keypair at startup, so this step needs neither AWS Private CA nor
   a reusable key in an image or secret. ALB accepts self-signed target
   certificates but does not validate their identity. This prevents passive
   payload inspection at essentially no service cost; it is encryption, not
   workload authentication.
3. Full resolution: introduce authenticated workload certificates and mTLS
   through a maintained proxy/service-mesh design. Complete this before VPC
   peering, shared workloads, regulated data, or cross-provider connectivity.

Do not place a reusable private key in an image merely to turn the target group
protocol to HTTPS. Certificates require automated issuance, protected delivery,
rotation, expiry alarms, and a tested rollback. AWS Private CA has a recurring
cost; a self-managed CA avoids that fee but transfers rotation and availability
risk to the platform team.

Cognito is a user pool only. It can authenticate a user but cannot issue AWS
credentials or connect to application services.

Passkeys bind to the domain that renders Cognito managed login. While the AWS
prefix domain is used, `WebAuthnConfiguration.relyingPartyId` must be that full
`<prefix>.auth.<region>.amazoncognito.com` hostname. `auth.portals.works` is the
gateway callback/JWKS endpoint, not the managed-login origin. A future custom
Cognito domain should use a separate hostname such as `login.portals.works`; move
the RP ID only with that domain and verify registration/sign-in before release.

## Token contract

Authentication tokens live for at most eight hours. Authorization tokens live
for at most five minutes and contain:

- exact HTTPS `iss`;
- audiences containing `lore` and recipient-protection root `portals.works`;
- `env` equal to the Lore deployment environment;
- `iat` and `exp`;
- an RS256 header with a known, nonempty `kid`;
- one and only one `resource_id` in the form `urc-<repository-id>`;
- only the permissions derived server-side from relationships.

Audience-domain matching uses DNS label boundaries: `portals.works` and
`api.portals.works` match; `evilportals.sh`, wildcards, empty roots, and suffix
lookalikes do not. Normal operations require read/write. Sharing and deletion
require `owner` and are not represented by wildcard data-plane permissions.

## Relationships and reconciliation

`resource_relationships` accepts only repository resources, concrete subject
and resource IDs, and `owner`/`collaborator`. Both relations permit ordinary
repository use. Only owners may mutate sharing or request deletion.

Lore creates durable repository metadata first, then asks the private ReBAC
service to upsert the owner and a completed reconciliation row in one database
transaction. A retry that finds the repository already present still repeats
that idempotent ReBAC write, repairing the precise partial-failure case where
storage succeeded but authorization persistence did not.

Deletion is two phase: ReBAC first records and authorizes an owner request;
after Lore removes the repository, Lore confirms deletion and the gateway
atomically removes relationships. Lost responses are safe to retry, including
the case where Lore is already gone. Never infer repository existence from a
caller-supplied flag or delete an unconfirmed orphan automatically.

Sharing mutations require both the private internal-service bearer and the
initiating user's authentication token. The gateway re-derives the actor and
checks the current owner relationship. A database constraint permits only one
role per subject/repository, and the final owner cannot be removed or
downgraded.

## Service-account API keys

The presentation format contains a public UUID plus a 32-byte random secret.
Only HMAC-SHA256 over `(key_id, secret)` is stored. The HMAC pepper is versioned
in Secrets Manager. Verification uses the HMAC library's constant-time compare.
Keys are repository-scoped through relationships, revocable, rate limited,
valid for at most 90 days, and may overlap a replacement for at most 24 hours.
Return the plaintext once and never log it. CI exchanges it for a five-minute
authorization token; the API key is never sent to Lore.

Pulumi creates a 32-byte pepper in Secrets Manager. The Auth Gateway task role
receives `GetSecretValue` only for that ARN; the ECS execution role receives
only the database/internal-token secrets it must inject. Changing
`credentialRotationEpoch` creates a new pepper and database password version
and therefore requires an approved, coordinated rotation.

Disabling a service account revokes all its keys and blocks further repository
token exchanges immediately. Already-issued repository tokens remain usable
for no more than five minutes. A single-key revocation does not disable the
service account or its other keys.

## Artifact-signing key for production releases

Production requires a dedicated KMS asymmetric signing key for container artifacts, separate from the JWT signing key. This key is used to sign container images with Cosign, providing cryptographic verification that production images have been reviewed and approved.

**Key setup**:
- [x] Create KMS asymmetric signing key named `alias/portals-artifact-signing` (COMPLETED 2026-08-19)
- [ ] Grant only the release identity permission to use `kms:Sign`, `kms:GetPublicKey`, and `kms:DescribeKey`
- [ ] Do not grant Auth Gateway task role or JWT signer access
- [ ] Record the key ARN in the release-role policy, not in source code

**Verification**: Confirm the key exists before production deployment:
```bash
aws kms describe-key --key-id alias/portals-artifact-signing --region us-east-1
```

The artifact-signing key is separate from the JWT-signing key because they make different promises. The JWT key signs short-lived user credentials; the artifact key approves deployable software. Compromise or rotation of one must not automatically compromise the other.

## Production ECR repositories

Production requires separate ECR repositories from development, configured with scan-on-push and immutable tag mutability. These repositories must be created before production images can be published.

**Repository setup**:
- [x] Create `portals-prod/lore` repository with scan-on-push and immutable tags (COMPLETED 2026-08-19)
- [x] Create `portals-prod/auth-gateway` repository with scan-on-push and immutable tags (COMPLETED 2026-08-19)
- These are created by the `ImageRepositories` component when initializing a production Pulumi stack

**Verification**: Confirm production repositories exist:
```bash
aws ecr describe-repositories --repository-names portals-prod/lore portals-prod/auth-gateway --region us-east-1
```

## Signing-key rotation

1. Create a new asymmetric KMS RSA key and `kid`.
2. Deploy the gateway privately with `jwtSigningEnabled=false` and verify its
   store-aware health check.
3. For the initial key, set `jwksPublicationEnabled=true` to expose only HTTPS
   JWKS and health. The callback, Auth gRPC, and Lore routes remain absent. [x] The Pulumi constraint that refused signing while JWKS publication was enabled has been corrected (COMPLETED 2026-08-19), allowing the safe sequence of: JWKS/health-only TLS routing → verify live JWKS → enable JWT signing for private Lore signed-token testing → keep callback/Auth gRPC/Lore routes disabled until release gates pass. During later rotations, publish the new JWK alongside the still-active old key.
4. Verify the live JWKS contains the expected `kid`; wait at least 60 seconds
   and verify every running Lore task fetched the new set.
5. Activate RS256 signing only after the JWKS-only signed-edge correction has
   passed private Lore tests. Enable the complete edge only after the release
   gates pass.
6. Retain the old public JWK for eight hours plus ten minutes.
7. Disable the old signer, monitor unknown-`kid` failures, then retire the key.

Emergency revocation removes the JWK, restarts Lore to clear the cache, revokes
sessions/API keys, and keeps ingress closed until fresh credentials pass E2E.
The ten-minute stale window is an availability concession, not a revocation
guarantee; restart is required for immediate invalidation.

Set retired KMS key ARNs in `jwtRetiredKmsKeyArns` before activating the new
key. The gateway publishes active and retained public keys; only the active key
can sign. Remove retired ARNs only after the retention window.

## Local credential handling

Cloud mode requires OS keyring encryption. Keyring failure is fatal; Lore does
not silently write a token file. The explicit isolated-development fallback
uses owner-only permissions (`0600`) and emits a warning. Never enable that
fallback on shared runners, remote workstations, or production hosts.

## Data protection and recoverability

- RDS: encryption, deletion protection, final snapshot, forced TLS, and a
  restoration rehearsal. Paid production stacks should use 35-day automated
  PITR. While the account caps automated retention at one day, enable
  `lowCostRdsSnapshotsEnabled=true`; the stack runs one 128 MB ARM Lambda daily,
  retains seven encrypted native manual snapshots, prunes only snapshots with
  the stack-owned prefix, and alarms on Lambda failures. It requires no NAT,
  database credential, or continuously running backup task.
- S3: public access blocked, TLS-only policy, encryption, versioning, and no
  `forceDestroy`.
- DynamoDB: encryption and point-in-time recovery for fragments, metadata,
  mutable pointers, and locks.
- Test restoration quarterly into an isolated account/VPC, validate hashes and
  branch pointers, acquire/release a lock, then destroy only the test restore.

`Obliterate` is not a production recovery tool. It permanently removes
content-addressed data and can invalidate every reference to that address.
Production returns `UNIMPLEMENTED`. Any future destructive workflow needs a
ticket, two-person approval, exact repository/address allowlist, dry run,
backup confirmation, immutable audit record, rate limit, and post-restore test.

The manual-snapshot bridge provides daily recovery points, not seven days of
point-in-time recovery. RDS automated and manual snapshots share the account's
backup-storage allowance; inspect billed backup storage after each restoration
test. If snapshot storage approaches the allowance, shorten manual retention or
move to paid PITR deliberately—never silently stop backups. A periodic
`pg_dump -Fc` is useful as a format-independent second copy but is slower to
restore and does not replace native snapshots/PITR.

## Logging, detection, and alarms

The mandatory baseline before release is CloudTrail with validation, an
account-level IAM Access Analyzer for external access, ALB/WAF logs, VPC flow
logs, ECR and Trivy image gates, ECS application logs, database alarms, target
health alarms, 4xx/5xx and WAF-block alarms, unknown-`kid`/auth-failure alarms,
store-readiness alarms, and backup-age alarms. Logs must redact tokens, API-key
secrets, cookies, authorization headers, database URLs, and signing material.
WAF common HTTP inspection is scoped to the small callback/JWKS/health routes;
it does not parse binary gRPC bodies. WAF logs redact `Authorization`.

**Verification**: Confirm IAM Access Analyzer is active before release:
```bash
aws accessanalyzer list-analyzers --type ACCOUNT
```

**Current status (2026-08-19)**: An account-level analyzer named `portals-dev-external-access` exists and is ACTIVE. Findings inspection requires appropriate IAM permissions (`access-analyzer:ListFindings`, `access-analyzer:GetFinding`). Do not create a second analyzer; the account quota is exhausted.

GuardDuty and Security Hub remain recommended paid enhancements, not assertions
that may be faked to pass a free-plan deployment. When they are unavailable,
the baseline above is the compensating detection profile. Public ingress also
requires a real `securityReviewDate` no more than 90 days old. Each review must
triage Access Analyzer findings, CloudTrail anomalies, alarm history, image and
dependency scan results, backup age, restore evidence, IAM last-used data, and
all residual-risk assumptions. Record the reviewer, date, findings, and closure
links; changing the date without performing the review is a gate bypass.

The baseline is cost-minimized, not guaranteed to produce a zero-dollar bill:

| Control | Cost posture |
|---|---|
| IAM Access Analyzer | External-access analyzer only; no additional charge. Do not enable paid internal/unused analyzers implicitly. |
| CloudTrail | One copy of management events is free from CloudTrail; the S3 objects and requests still cost money. Data events are not enabled by this baseline. |
| ALB access logs | No ELB delivery charge; compressed S3 storage/requests still cost money. |
| ECR + Trivy | ECR basic scanning has no additional scan charge; Trivy runs in the existing build runner. ECR image storage still costs money. |
| Lambda snapshot scheduler | One invocation per day is far below the Lambda and EventBridge Scheduler free allowances, but RDS snapshot bytes above the account's backup allowance are billed. |
| CloudWatch alarms | Standard service metrics are free; only the first ten standard alarm metrics per account are in the ongoing free allowance. Keep the targeted set, but budget for any excess. |
| WAF | Required when the public edge opens, but not free: web ACL, rules, and inspected requests are billed. |

## Containment

1. Set all service desired counts to zero and `publicIngressEnabled=false`.
2. Revoke public SG ingress immediately.
3. Preview/apply deletion of the NLB, direct listeners, and ports.
4. Preserve logs and snapshot state.
5. Inventory and invalidate all tokens and possibly exposed secrets.

## Deployment and rollback

Deploy private stores/roles first, then identity/JWKS, gateway/ReBAC, Lore, and
Px staging tests. Publish JWKS before activating a signer. Promote one ECR
digest from staging to production; do not rebuild between environments.

Image publication and image promotion are separate operations. Publication may
leave an untrusted digest in ECR. Promotion must resolve the configured Fargate
platform child manifest, require zero critical/high findings from ECR and
Trivy, decode the attached SBOM and provenance, and bind those results to the
exact index and platform digests in `infra/lore/verified-ecr-images.json`. Pulumi
rejects a running pin without that receipt. Public ingress additionally
requires a verified cosign signature. Unfixed critical/high findings are not
silently ignored; they require remediation or an explicit reviewed exception.

Docker Hub Lore images use `verified-dockerhub-images.json`, written by
`verify-and-promote-dockerhub-lore.sh`. The pin/receipt consistency check selects
that registry-specific ledger for `portalshq/lore` and the ECR ledger for the
other images. It requires the exact digest and matching service; an ECR receipt
cannot stand in for Docker Hub evidence.

`infra/lore/versions.yaml` is the release bill of materials, not a list of
"latest" versions. `lore.image` is the Lore server image. The active
`control-plane.image` is the private Auth Gateway image; the old
caller-selected-claims issuer is recorded separately as retired and has no
image pin. `lore-client` separately records the `portalshq/lore` fork commit,
the pinned Epic upstream commit, release tag, installer checksum, and signed
artifact manifest. Px is not a container: `px-client` records its exact Git
commit, tag, signed `SHA256SUMS` digest, Sigstore bundle, and references the
exact top-level Lore client version it installs. All components must declare
the same security contract. `release.status` stays `contained` or `candidate` until authenticated
E2E and the remaining checklist pass; only a reviewed release may set it to
`approved`.

The Px release job also refuses to publish until that Lore client release has
a pinned binary `SHA256SUMS` digest and Sigstore bundle. Pinning only the Lore
installer script is not sufficient because an altered release tarball could
still report the expected version. Pulumi also requires the exact Px/Lore
metadata and resolved Lore release-tag source commit to match the embedded
`px-client.verification` evidence in `versions.yaml`, written only after both
Sigstore identities and all downloaded checksums are verified.

Production publishers refuse dirty source trees. They label images with the
full source/protocol/packaging commits, require those labels in BuildKit
provenance, and record the same commits in the verification receipt and release
manifest. An immutable digest built from uncommitted work is useful for private
testing but is not a reproducible production release.

Rollback keeps ingress closed, sets services to zero, restores the last known
digest/config, restores state if a migration is incompatible, and reruns all
negative and data-plane gates before reopening. Do not restore an exposed key.

## Release checklist

The `Security Gates` workflow runs Auth Gateway unit tests, a disposable real
PostgreSQL migration/ReBAC/API-key lifecycle test, Lore compilation, Pulumi
policy assertions, npm and RustSec dependency audits, and a filename-only
credential scan. A separate CodeQL workflow runs security-extended Rust and
TypeScript analysis. Image publishers attach BuildKit provenance and SBOM
attestations; ECR scan findings and cryptographic signature verification must
be clear before a digest is promoted.

- [ ] Previously exposed signing, S3, database, TLS, and runtime credentials rotated.
- [ ] Only digest-pinned ECR images are configured; SBOM and signature verified.
- [ ] Image receipts match clean committed source/protocol/packaging revisions.
- [ ] The signed Px release and its pinned `portalshq/lore` client match the
      release security contract in `versions.yaml`.
- [ ] Lore refuses missing/wrong issuer, audience, environment, algorithm,
      expiration, `kid`, repository, permission, wildcard, and revoked tokens.
- [ ] AdminService returns `UNIMPLEMENTED`.
- [ ] Public probes show only TCP 443; `8083`, `41337`, and `41339` are closed.
- [ ] Control-plane and ReBAC mutation endpoints are unreachable publicly.
- [ ] The current ASG instance holds the exported Elastic IP; Neon has that IP
      allowlisted and the Backend proves a TLS read/write through its one pool.
- [ ] Host and per-service 80% memory alarms, OOM/exit-137 alerts, a confirmed
      SNS subscription, and CloudWatch-agent `mem_used_percent` are evidenced.
- [ ] The RDS endpoint resolves privately, accepts TLS only from the ECS host,
      and is denied from outside the VPC after its subnet-group move.
- [ ] Nonproduction host replacement, RDS snapshot/restore, and Neon
      restore/branch drills have recorded evidence.
- [ ] Store-aware readiness is healthy on every task.
- [ ] Px staging passes login, create, clone, push, pull, sync, publish, lock,
      logout, expiry, and CI API-key exchange.
- [ ] Actual fragment S3/Dynamo serialization and lock round trips pass.
- [ ] Dependency, SAST, secret/dataflow, IaC, container, SBOM, and signature
      scans have no unresolved critical/high findings.
- [ ] Restore rehearsal and incident contacts are recorded.
- [ ] Daily manual RDS snapshots are healthy when automated PITR is under seven days.
- [ ] Access Analyzer findings are triaged and `securityReviewDate` records a review within 90 days.
- [ ] `authGatewayReady`, `securityControlsEnabled`, and only then
      `releaseGateApproved` are set; enable `publicIngressEnabled` last.

## Migration invalidation notice

This rollout invalidates every previously issued bearer token and every
credential that could have been exposed by the former public topology. Users
and CI must authenticate again; CI must exchange a newly created service-account
API key. No legacy token is grandfathered.
