---
id: tools
title: Tools and deployment
slug: /interop/tools
---

Use the same manifest and package versions while editing, debugging, running and compiling. The interpreter and editor check permissions. Generated applications run with the operating system privileges of their process.

## Editor and debugger

With a compatible language server, open a trusted workspace and select an [environment](../reference/environment-configuration.md). Grant `Native` for imports and `Threading` for asynchronous calls.

- Request completion after `dotnet::`, `nuget::`, an alias, a type or an object. For a generic type, enter its arguments before the dot, as in `G.Comparer<int>.`.
- Hover or request signature help to see projected types and optional parameter names. Try `[` after an object with an indexer. Go to definition and rename operate on the file-local alias.
- The editor analyzes unsaved text without calling methods or getters. Restoring packages and registering providers still require trust.
- [Debug](../advanced/debugging.md) by placing a breakpoint after a call. Step over CLR code or into a synchronous FScript callback. Watches inspect stored values. Bind a computed getter, indexer or method result in script code to inspect it. A watch cannot run the call.

## REPL

Start `fscript --permissions Native` in a terminal. To select a NuGet graph add `--config path/to/fscript.toml`. Submit these lines individually.

```fsharp
import dotnet::System.IO as IO
let reader = IO.StringReader "first\nsecond"
reader.ReadLine()
reader.ReadLine()
reader.Dispose()
```

The two reads return `Some "first"` and `Some "second"`. Aliases, functions and live objects survive successful submissions. Use `let` and explicit disposal to keep a resource between prompts. A failed submission cannot roll back external effects. For a multiline block enter `#begin`, paste the code, then enter `#end` on its own line. Start a new session to change the package graph.

## Build the first example

From the directory containing [`scores.fss`](./overview.md#your-first-call), choose a target.

```sh
fscript compile scores.fss --target dotnet --output out/scores
dotnet out/scores/scores.dll

fscript compile scores.fss --target csharp --output out/source
dotnet run --project out/source -c Release
```

Both print `126`. Compilation resolves calls ahead of time. Do not pass `--permissions` to `compile`. The generated code makes direct CLR calls without interpreter permission checks. Test the actual published executable when using [Native AOT](../compiler/compile-to-dotnet.md). A library can require runtime code generation, reflection metadata or native assets that its published build lacks.

Serialized [LIR](../compiler/interpret-ir.md) records method selections. An interpreter host must supply matching bindings and permissions via `LirInterpreter.executeWithDotNetImports`. An IR file does not grant access.

## Embedded .NET hosts

Direct resolution is opt-in. The ordinary loading functions retain their existing contract.

| Scenario | Host entry points |
| --- | --- |
| Framework imports | `ScriptHost.loadFileWithDotNetImports` or `loadSourceWithDotNetImports` with a registration granting `Native` |
| NuGet libraries | Keep the environment returned by `EnvironmentLoader.loadWithInfoAndPermissions`. Pass it to `ScriptHost.loadFileWithEnvironment` or `loadSourceWithEnvironment`. |
| Async calls | Grant `Threading` too and register the task operations the script uses. |
| Restricted user scripts | Expose specific [host functions](../embedding/register-externs.md) and withhold `Native`. |

A registration alone cannot resolve library namespaces. Source-only loading rejects file imports. The [JavaScript host](../embedding/fable-javascript.md) cannot resolve CLR imports.
