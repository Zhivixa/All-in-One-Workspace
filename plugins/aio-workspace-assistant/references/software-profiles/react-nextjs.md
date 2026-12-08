# React / Next.js

Apply the JavaScript/TypeScript profile; use Node.js guidance where the project uses that runtime. Inspect package versions, project structure, React/Next configuration, router (App or Pages if Next.js), rendering model, server/client boundaries, runtime target and existing component conventions. Do not impose Next.js on React or migrate routing/rendering without approval.

Prefer cohesive reusable components, accessible semantic UI, explicit props/state, predictable data flow and appropriate hooks. Preserve existing state management, styling and data-fetching conventions. Avoid effects for derived state and premature memoization; measure render and bundle impact. Validate loading, error, empty and interaction states. Check keyboard and screen-reader usability where relevant.

For Next.js, preserve the actual framework's server/client boundaries, caching/revalidation, data-fetching and route behavior; check documentation for the installed version. Treat public client environment variables and serialized props as public; never place secrets or server-only authorization logic in client bundles. Enforce authorization server-side. Evaluate SSR/SSG/client rendering, hydration and deployment tradeoffs based on actual requirements, not default hosting assumptions.

Use configured lint, type checks, unit/component tests (e.g. Testing Library), browser/end-to-end tests (e.g. Playwright) and the repository build command. Verify production build and relevant rendering/runtime behavior separately; do not claim deployment or cross-browser acceptance without evidence.

References: https://react.dev/ ; https://nextjs.org/docs
