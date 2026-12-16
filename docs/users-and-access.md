# Users and access

Members use their own GitHub identity. Native repository and Project roles, organization membership, and approved fixed operations enforce access. No ordinary member needs privileged credentials.

| Role | Work | Native resources |
| --- | --- | --- |
| Engineering | Tasks, bugs, reviews, builds, releases | Issues, Projects, PRs, Actions |
| Management | Products, milestones, progress, portfolio and decisions | Projects, views, authorized reports |
| Business / support | Tickets, task updates, documentation, customer service | Issue Forms, support repositories, Projects, docs |
| Administrator | Configuration, provisioning, membership, access and automation | Protected configuration, native settings, reviewed owner procedures |

Organization base repository permission is None for a fresh installation. The protected configuration repository is owner-only. The private policy repository may be shared read-only with authorized members. Business repositories must be registered and assigned only necessary permissions. Private support records, customer details and restricted engineering records are not exposed through filtered views or shared document indexes.

Use canonical Issue IDs, workflow labels and Project membership. Verify authority, native permission and results for each change. Preserve completion evidence and use explicit owner approval for high-impact operations. Inherited access can survive a direct revocation; verify effective access.

See [Access administration](access-administration.md), [Business-first setup](business-first-setup.md), [Organization policy](independent-policy.md), and [Production acceptance](production-acceptance.md).
