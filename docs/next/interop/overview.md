---
id: overview
title: .NET Interop
slug: /interop/overview
---

Use a direct import when a trusted script needs a .NET API. You can construct objects, call methods and read properties without writing a wrapper assembly. The compiler checks the call against .NET metadata and gives the result an FScript type.

This experimental feature requires a matching Next build of the .NET CLI. The browser playground and JavaScript package have no CLR resolver.

For a guided project, [calculate the workshop deadline](../advanced/overview.md), read a signup with `use` and convert the start time with a NuGet package. When an application needs to own an operation such as reserving seats, [register an FFI function](../advanced/extending-fscript.md).

## Your first call

Save this as `scores.fss`.

```fsharp
import dotnet::System.Text.Json as Json
import dotnet::System.Linq as Linq

use document = Json.JsonDocument.Parse "[41,42,43]"
let scores = [0;1;2] |> List.map (fun i -> document.RootElement[i].GetInt32())
Linq.Enumerable.Sum scores
```

Run it from the script directory.

```sh
fscript --permissions Native scores.fss
```

The result is `126`. The first import gives `System.Text.Json` a short, file-local name. `Parse` creates a document. The indexer reads one JSON element at a time, and `GetInt32()` returns an FScript `int`. LINQ accepts the resulting `int list`. The top-level [`use` binding](../language/resources.md) disposes the document after the result is computed.

:::warning Only grant Native to trusted code
Direct calls can read outside the script root, contact the network, start processes or terminate the host. Standard library filesystem and network checks do not constrain them. Review the script, imported files, manifest and packages first. Even a direct call to `Math.Abs` requires `Native` in the interpreter.
:::

## Choose how to reach an API

| Need | Use |
| --- | --- |
| A portable operation already in FScript | Start with the [standard library](../stdlib/overview.md). |
| A supported framework API | `import dotnet::System.IO as IO` |
| A managed library distributed on NuGet | [Declare the package](./packages.md) and write `import nuget::NodaTime as Time`. |
| A deliberately limited host API, custom conversion or unsupported signature | [Expose a function through a host or SDK provider](../advanced/extending-fscript.md). |

Write imports before declarations. Each alias names one namespace, so import `System` and `System.IO` separately. Aliases share a file-local name space with [script imports](../language/modules-imports-exports.md). A quoted path selects a script. A namespace import never loads an arbitrary DLL.

## Where to go next

- [Calls and overload resolution](./calls.md) covers argument order, defaults, generic inference, `out` parameters and diagnostics.
- [Types and collections](./types.md) explains checked conversions, options, enums, lists and maps.
- [Objects and indexers](./objects.md) shows when `with` copies a value and when other bindings see a change.
- [Callbacks and tasks](./async.md) covers LINQ, delegates, HTTP and resource lifetimes.
- [Tools and deployment](./tools.md) covers the editor, REPL, debugger, compiler and embedded hosts.
- [Limits and troubleshooting](./limitations.md) explains which APIs are available and how to diagnose failures.
