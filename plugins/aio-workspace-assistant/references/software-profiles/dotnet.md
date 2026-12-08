# C# / modern .NET

Discover global.json, solution and project files, TargetFramework(s), package references, Directory.Build.props/targets, analyzers, host and supported SDK. Keep actual C# language/runtime compatibility; do not infer runtime APIs from language syntax. For a new standalone application, propose a supported stable LTS if suitable. Preserve host targets and existing contracts; use the legacy maintenance skill only for applicable .NET Framework projects.

Prefer established naming (PascalCase public types/members, I-prefixed interfaces, camelCase locals/parameters, repository convention for fields), nullable annotations where supported, meaningful abstractions, constructor injection and Microsoft.Extensions.DependencyInjection where appropriate. Use real async I/O, CancellationToken, disposal and appropriate ConfigureAwait in libraries; avoid sync-over-async or unnecessary async. Use ASP.NET Core and Kestrel/container deployment only when compatible with the project's requirements. XML/SOAP compatibility is a separate contract test, not guaranteed by framework choice.

Use validated options, appsettings and environment overrides where appropriate; never expose production secrets. ILogger/structured providers such as Serilog are options. Use repository-approved data access (e.g. EF Core, Dapper, native drivers) and parameterized queries. Reuse existing formatters/analyzers, testing frameworks (xUnit, NUnit, MSTest) and commands. Verify actual SDK, restore, build, test and publish steps; dotnet test/build success does not certify deployment. Do not assume Windows is necessary for modern cross-platform workloads; verify OS-specific APIs and legacy builds separately.

Reference: https://learn.microsoft.com/dotnet/
