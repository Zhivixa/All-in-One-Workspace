# Installer release candidate — 0.4.0

Status: source candidate, not a stable or live-certified release. See [Administrator Guide](administrator-installation.md) for pinned installation commands and [Production acceptance](production-acceptance.md) for the live gate.

The installer verifies the target organization and base repository permission, previews exactly two private system repositories, derives optional business resources from approved templates, and requests explicit confirmation. The owner-only configuration repository holds runtime settings, registry and operation templates. The policy repository provides authorized members with published operational rules and current management-module settings. No data, teams, public resources or operational projects are created by default beyond separately selected setup.

The native update engine verifies signed exact-successor manifests, immutable source, managed-path baselines and protected paths. Automatic updates and privileged gateways require separate activation and acceptance. Previous CI and deployment evidence remain available in Git history; a changed schema requires focused migration and rollback acceptance, not a fresh installation over existing data.

Before promotion: validate all three OS regression jobs, verify both pinned launchers, exercise a new approved disposable installation and native Product/Project/Issue lifecycle, verify reader denial of protected configuration, and test the reviewed migration and rollback for an older installation. Preserve actual native receipts privately. Do not imply that successful CI certifies live deployment.
