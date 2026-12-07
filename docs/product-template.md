# Universal Product Template

One configurable template for every product. Product type suggests the initial selection; it never restricts the product's future capabilities.

| Component | Software | Hardware | Hybrid | Service |
| --- | --- | --- | --- | --- |
| Product Planning | On | On | On | On |
| Epic Management | On | On | On | On |
| Software Development | On | Off | On | Off |
| Hardware Engineering | Off | On | On | Off |
| Manufacturing | Off | On | On | Off |
| Customer Support | On | On | On | On |
| Documentation | On | On | On | On |
| Release Management | On | On | On | Off |

All selections are editable. Hybrid is the complete default configuration, not a separate template. Product Planning and Epic Management are enabled by default for every type and can also be customized. These are suggested defaults, not mandatory resource allocations.

## Create or edit a product

1. Ask for the product name, type, and optional description or owner.
2. Present the component switches with type-based defaults. Let the user override every switch.
3. Choose approved existing repositories and Projects or propose new ones for enabled components. Reuse shared resources where appropriate.
4. Review the desired configuration and changes; only an authorized administrator may approve resource provisioning and access changes.
5. Store one product record at `company-config/catalog/products/<product-key>.json` and use the registry for verified native GitHub IDs.

The product key is immutable. The name, type, description, owner and component selections may be edited. Changing type on an existing product does not reset its selections. Enabling a component later creates a delta plan for missing resources, labels, forms, fields, links and applicable automation; it preserves existing work. Disabling a component stops new provisioning for that component and proposes a reviewed detachment or retirement plan. It never deletes repositories, Projects, work items, history or shared resources. Catalog associations do not grant permissions. A component switch is a desired-state setting, not proof that provisioning has succeeded.

Example: a software product can become Hybrid and enable Hardware Engineering and Manufacturing later. Existing software repositories, issues, Projects and product ID remain unchanged.

## Source and implementation status

- [Universal template definition](../config/product-template.json)
- [Example product record](../examples/product.example.json)
- [Company domain model](company-domain-model.md)

Approved design and versioned configuration. The current installer, live Product Provisioner, product-specific reconciliation and Assistant create/edit workflow are not yet connected to this configuration. No new resources are deployed by this document.
