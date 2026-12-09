---
name: database-design-guidelines
description: "Design and review relational, document and hybrid data models and safe migrations."
---

# Database Design Guidelines

Read [operating contract](../../references/operating-contract.md), the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot, and the repository's approved conventions. Require the applicable enabled domain, native permissions, actual tools and approval before execution. Skills are guidance, not permission grants. Preserve unrelated files; verify results and disclose unavailable checks. Keep artifacts in English unless the project explicitly requires otherwise.
Applicable scope: software-engineering or software-architecture (production operations additionally require the appropriate authorized infrastructure route). Do not use this skill to bypass another disabled module or approval gate.

Discover entities, invariants, access patterns, transactions, volumes, tenancy, reporting, consistency, retention, recovery objectives and topology. Compare appropriate relational, document, hybrid or other models; no mandated engine or multi-engine deployment. Use constraints and transaction boundaries where supported, clear aggregate ownership, schema validation, documented source of truth and duplication only for a reason.

Adopt existing naming and identifier policy. If none exists, propose conventions (for example snake_case, singular names, id and foreign-key suffixes, UUID v7 for distributed entities or integer IDs for reference tables) and explain tradeoffs rather than enforcing them. Use UTC timestamps, creation/update metadata and concurrency/version fields where justified. Enforce uniqueness and referential integrity, minimize nullable values when semantics allow, avoid implicit cascade deletion unless reviewed. Parameterize queries in every language and verify authorization boundaries.

Derive indexes from actual queries, execution plans and realistic workloads. Review N+1, pagination, write amplification and storage costs. Version migrations, test staging/backfills and compatibility, assess backup and rollback/forward recovery; explicit approval before production migrations or destructive changes. Compare replication, failover, sharding, caching and recovery tradeoffs with evidence; ORM/ODM is not HA. Document the schema, data dictionary, ADR, migrations and recovery proportionately. For language-specific data access use the relevant profile. Structural changes require approved design and execution scope.
