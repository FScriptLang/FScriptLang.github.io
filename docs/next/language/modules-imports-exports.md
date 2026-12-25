---
id: modules-imports-exports
title: Imports and Exports
slug: /language/imports-exports
---

Use imports to split script code into files. Use exports to define the entry points an embedding application may call. These solve different problems: imported bindings do not need an export modifier.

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

Each file is a module. Use `private` to keep helpers, types or individual record fields inside that file. For example, put the following code in `people.fss`.

```fsharp
type private Status = | Active | Former

type Person =
    { Name: string
      private Age: int }

let private minimumAge = 18
let private status (person: Person) =
    if person.Age >= minimumAge then Active else Former

let create name age = { Name = name; Age = age }
let isActive person = status person = Active
```

In `main.fss`, call the factory and copy the result to change the public name.

```fsharp
import "people.fss" as People

let getName person = person.Name
let ada = People.create "Ada" 42
let renamed = { ada with Name = "Ada Lovelace" }
(getName renamed, People.isActive renamed)
```

The result is `("Ada Lovelace", true)`. The copy keeps the original age. The importer can use a helper that reads `Name`, but a helper that reads `Age` fails type checking when applied to `ada`. The same restriction applies to patterns and updates. Only `people.fss` can construct a `Person` directly. A record with matching fields cannot stand in for one.

- Put the modifier after `rec`, as in `let rec private count n = ...` or `type rec private Node = ...`. It covers a whole recursive group or tuple binding.
- A private union hides all its cases. Public signatures cannot expose a private type, even when FScript infers the signature. Here `isActive` returns a Boolean, so callers never need `Status`.
- Private fields stay out of automatic printing, interpolation and [JSON serialization](../stdlib/json) even inside their own file. Automatic JSON decoding of a record with private fields returns `None`.
- Use the modifier on top-level declarations and record fields. Local bindings already have a limited scope. A private binding cannot carry `[<export>]`.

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

**Checkpoint:** you can organize a typed, multi-file script. This completes the core language chapters.

**Next:** [Interpreter](../interpreter/overview.md) for everyday execution, then Compiler and Embedded for other ways to run your code. Runtime concurrency and custom APIs are covered afterward in [Advanced](../advanced/overview.md).
