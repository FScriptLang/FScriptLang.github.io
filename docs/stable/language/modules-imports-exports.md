---
id: modules-imports-exports
title: Imports and Exports
slug: /language/imports-exports
---

Use imports to split script code into files. Use exports to define the entry points an embedding application may call. These solve different problems: imported bindings do not need an export modifier.

## Import a .NET namespace

`import dotnet::System.IO as IO` selects a framework namespace. `import nuget::NodaTime as Time` selects a namespace from a [configured library](../interop/packages.md). Use one alias per namespace and import each subnamespace separately. These aliases share the same scope as file aliases. See [.NET Interop](../interop/overview.md) for permissions and available APIs.

## Put helpers in another file

Create `shared/math.fss`:

```fsharp
let double value = value * 2
```

Create `main.fss` alongside the `shared` directory:

```fsharp
import "shared/math.fss" as Math

let answer = Math.double 21
answer
```

Run `fscript main.fss`. The alias is explicit: `Math.double` is available, while `double` is not added to the importing file's top-level scope. Imported types use the same alias, such as `Common.Project`.

## Import rules

- Place imports before types, bindings, and expressions.
- Import `.fss` files; paths resolve relative to the importing file.
- Resolved paths must stay inside the host's import root.
- Imports load recursively, deduplicate repeated files, and reject cycles.
- Diagnostics include the imported source's filename and location.

The CLI supports imports in file mode. Stdin and REPL submissions do not resolve file imports. Embedding hosts can provide a resolver for memory, database, or file-backed sources; see [Resolver and Includes](../embedding/resolver-and-includes).

## Keep details private

Top-level declarations are public by default. Use `let private` for helpers, `type private` for internal types, or `private` on individual record fields. See [Visibility](./visibility) for the rules and a two-file example.

## Export an application contract

```fsharp
[<export>] let answer = 42

[<export>] let quote (seats: int) = seats * 29
```

Embedding applications can access explicitly exported top-level bindings. Ordinary helpers remain usable inside the script and through script imports. `[<export>]` is case-sensitive and cannot mark a local binding, type declaration, or destructuring binding. An exported recursive group exports every member.

### Attach static metadata

An embedding application may interpret metadata attached to an export:

```fsharp
type Cacheability = Never | Remote
type Flag = Dispatch | Cache of Cacheability

[<export([Dispatch; Cache Never])>]
let dispatch context = context
```

Metadata permits literals, unit, lists, tuples, records, options, and union constructors containing static data. FScript resolves constructors and checks types. Variables, function calls, operators, interpolation, and control flow cannot occur in metadata. No metadata code is evaluated, and the host does not have to declare an expected type upfront.

The host validates the metadata's meaning. For example, FScript accepts a static string; an application expecting a list of flags can reject it with a protocol diagnostic. `[<export>]` supplies no metadata; `[<export([])>]` supplies an empty list.

The attribute can appear above `let` or on the same line. `export` remains an ordinary identifier outside attributes:

```fsharp
let export = 42
[<export>] let identity export = export
```

.NET hosts read `loaded.Exports`, or inspect metadata without executing the script with `ScriptHost.inspectSourceWithRegistration`. See [Embedding](../embedding/overview.md).

Continue to [Visibility](./visibility) to control which parts of a module callers can use.
