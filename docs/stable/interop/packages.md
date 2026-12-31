---
id: packages
title: NuGet libraries
slug: /interop/packages
---

Use `nuget::` to call public .NET APIs from a package. Start with a new directory containing two files.

## 1. Choose a package

Save this as `fscript.toml`. The interpreter will grant `Native` to scripts run with this manifest. Review all packages and scripts before using it.

```toml
[runtime]
permissions = ["Native"]

[[runtime.packages]]
name = "NodaTime"
version = "3.2.0"
mode = "library"
```

`library` exposes eligible CLR types. The default, `provider`, registers functions and types supplied through the [Extensibility SDK](../advanced/extending-fscript.md). You can mix the modes in one environment, with one entry per package ID.

## 2. Import the namespace

Save this as `dates.fss` beside the manifest.

```fsharp
import nuget::NodaTime as Time

let date = Time.LocalDate 2026 12 25
let tomorrow = date.PlusDays 1
let zone = Time.DateTimeZoneProviders.Tzdb["Europe/Paris"]
(tomorrow.Day, zone.Id)
```

Run `fscript dates.fss`. The first run restores dependencies and returns `(26, "Europe/Paris")`. The string indexer belongs to the zone provider. The date constructor and method use the same [resolution rules](./calls.md) as framework imports.

The manifest names a **package** and the script names a **namespace**. They can differ. For example, package `Humanizer.Core` exposes namespace `Humanizer`. Call a CLR extension through its declaring type, as in `Words.InflectorExtensions.Pluralize "person"` after importing that namespace as `Words`.

## Restore and deployment

- Pin an exact version for repeatable builds. Omitting it selects the latest stable version on startup. Ranges and wildcards are unsupported.
- The CLI checks beside the entry script. For stdin and the REPL it checks the working directory. Use `--config path/to/fscript.toml` to select a manifest. Imported scripts share the entry environment.
- Restore uses `NuGet.Config` and a shared dependency graph. Ignore `.fscript/` in source control. Cached pinned packages can work offline. Restart the environment after configuration changes.
- Only explicit library roots expose namespaces. You can receive a dependency's object and use its supported members. To name its types directly, add that package as a library too. Conflicting definitions of a fully qualified type are an error.
- Restore selects runtime assets. Package build scripts, source generators and MSBuild targets do not run. An ordinary library is never registered as a provider just because it contains an attributed method.

```sh
fscript compile dates.fss --target dotnet --output out/dates
dotnet out/dates/dates.dll
```

Keep the restore cache available while building generated C# projects. Managed output includes reachable managed dependencies. Check native assets, localized resources and package content separately. See [environment configuration](../reference/environment-configuration.md#nuget-packages) and [deployment](./tools.md).
