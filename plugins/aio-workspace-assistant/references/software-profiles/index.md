# Software language and framework profiles

Profiles are conditional references, not a global language default, an extra module or an installed toolchain. Read the actual repository and its approved conventions first. Select all applicable profiles for mixed-stack projects; preserve interoperability contracts. When starting new work, prefer the organization's explicitly approved choices where they fit the requirements; otherwise present appropriate alternatives. .NET/C#, Python and JavaScript/TypeScript web development are first-class supported guidance, not an exclusive list. Other stacks (Java, Go, Rust, C/C++, PHP, Ruby, mobile or embedded toolchains) follow the same common skills, existing conventions and authoritative ecosystem references.

| Profile | Apply when |
| --- | --- |
| [C# / modern .NET](dotnet.md) | .NET applications, services, libraries, ASP.NET Core |
| [Python](python.md) | Python services, scripting, automation, data or tooling |
| [JavaScript / TypeScript](javascript-typescript.md) | JS/TS shared language and package management |
| [Node.js](nodejs.md) | Node server, CLI, build or automation runtime |
| [React / Next.js](react-nextjs.md) | React UI, Next.js applications |
| [Other stacks](other-stacks.md) | Any other language or platform |

Do not select a framework, convert a project, upgrade a runtime, add a dependency or change the build/deployment architecture merely because a profile exists. Check the actual supported toolchain and official documentation when version-specific facts matter. Example tools are options, not mandates. Follow the operating contract, enabled module, native authorization and test approval rules. No profile installs or grants access to any tool.
