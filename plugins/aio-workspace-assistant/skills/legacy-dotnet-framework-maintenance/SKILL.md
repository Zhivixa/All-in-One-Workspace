---
name: legacy-dotnet-framework-maintenance
description: "Maintain existing .NET Framework projects without changing their declared targets or host contracts."
---

# Legacy .NET Framework Maintenance

Read [operating contract](../../references/operating-contract.md), the bound Assistant repository's approved module catalog and consumer policy at the pinned snapshot, and the repository's approved conventions. Require the applicable enabled domain, native permissions, actual tools and approval before execution. Skills are guidance, not permission grants. Preserve unrelated files; verify results and disclose unavailable checks. Keep artifacts in English unless the project explicitly requires otherwise.
Applicable scope: software-engineering. Do not use this skill to bypass another disabled module or approval gate.

This is an on-demand compatibility skill, not a default for new software. Inspect solution/platform mapping, effective target/profile, imports, compiler/language version, package format, signing and host requirements. Classic projects use TargetFrameworkVersion/Profile; SDK projects use TargetFramework(s); evaluate MSBuild properties when ambiguous. Installed runtime is not proof of targeting support. Reuse documented build environment; preserve target, project format, architecture and package style unless a separate approved migration is requested. Preserve API, serialization, ASMX SOAP actions, WSDL/XML and host contracts; validate all affected targets.

For classic packages.config restore with compatible NuGet/MSBuild and use the actual Windows Visual Studio/MSBuild workloads and reference assemblies. For PackageReference use compatible restore/build; for supported SDK-style Framework targets use the pinned SDK and declared framework. Old targets such as 4.0 may need VS 2019-era tooling or earlier; .NET 2.0/3.x require separate compatibility verification and are not certified by this skill. Missing references (MSB3644) and imported targets (MSB4019) require matching packs/workloads, not a newer runtime alone. Check official compatibility documentation when toolchain facts matter. Use a compatible authorized hosted or self-hosted Windows environment only when necessary; do not require a permanent Windows VM. Compile/test with actual commands and report output, target, artifacts and missing prerequisites. Compilation and runtime compatibility are different. Modernization or retargeting requires explicit approval and contract tests.

References: https://learn.microsoft.com/dotnet/framework/install/guide-for-developers ; https://learn.microsoft.com/nuget/reference/msbuild-targets .
