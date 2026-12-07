---
name: company-architecture
description: "Explain and resolve organization, product, repository, project and issue relationships."
---

# Company Architecture

Read [operating contract](../../references/operating-contract.md) and relevant sections of [workspace baseline](../../references/workspace-baseline.md) before acting. Discover actual standard GitHub connector capabilities and authorized target. Read before write, preserve unrelated data, verify readback, report missing access. Never assume a role from a prompt. No custom MCP, raw authenticated API access, credentials, arbitrary relay or unapproved privileged Actions. Never claim an unsupported native operation succeeded.

Model company as one Organization, Product as a logical catalog entity, Project as a cross-repository planning collection, repository as source/docs/issue home. Many-to-many product/project/repository associations do not create duplicate work. One issue belongs to one home repo at a time and can appear in many Projects; membership-specific fields are distinct. Identify by native ID and owner; product by stable company-scoped key. Use one primary workflow and canonical stage per issue. Reporting and release projects aggregate without owning the stage. Distinguish intended catalog association, native repo/project link and item membership. Never infer permission from any link.

For an introductory explanation, use the [learning guide](../../references/learning-guide.md) and [guided tour](../guided-tour/SKILL.md). Prefer a simple example and explain one relationship at a time. Retrieve the Fundamentals guide if detailed explanations are requested.
