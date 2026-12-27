---
id: stdlib-overview
title: Stdlib Overview
slug: /stdlib/overview
---

Hosted interpreters grant no permissions by default. Each module page and the [complete signature index](../reference/stdlib) identify the capabilities required by every function. Functions that require permissions need explicit host grants. See [Host permissions](../embedding/host-permissions).

The CLI makes the standard library available without imports.

## Start with the result you need

```fsharp
let raw = ["12"; "bad"; "7"]
let parsed = raw |> List.choose Int.tryParse
(parsed, List.fold (fun sum n -> sum + n) 0 parsed) // ([12;7], 19)
```

Read `List.choose : ('a -> 'b option) -> 'a list -> 'b list` from left to right. Here `'a` is `string` and `'b` is `int`. The first argument is [`Int.tryParse`](./int.md), a function that can fail. The pipe supplies `raw` as the last argument. `choose` keeps the successful values. If positions matter, `List.map Int.tryParse raw` keeps a `None` at the failed position.

| Goal | Start with | Watch for |
| --- | --- | --- |
| Keep one result per input | `map` or `mapi` | `mapi` passes the zero-based index first |
| Keep matching inputs | `filter` | The predicate returns a Boolean |
| Keep successful conversions | `choose` | Return `Some result` or `None` |
| Expand each input into several outputs | `collect` | Return the same collection kind as the input |
| Find a match that may be absent | `tryFind` | Use [Option](./option.md) or `match` |
| Combine everything into one result | `fold` | The initial state also handles empty input |
| Keep each intermediate state | `scan` | The first output is the seed |
| Perform an action for each item | `iter` or `for` | The action returns `unit` |

See [List](./list.md) for immutable sequences and [recipes](./recipes.md) for complete examples.

## Availability

| Group | Modules or names | Availability |
| --- | --- | --- |
| Core functions and values | `List`, `Option`, `Map`, `String`, `Int`, `Float`, `Bool`, `Path`, `Glob`, `SemVer`, `ignore` | Always, including JavaScript hosts |
| Additional CLI modules | `Console`, `Task`, `Mailbox`, `Ref`, `Fs`, `Json`, `Regex`, `Xml`, `Hash`, `Encoding`, `Guid`, `Process`, `Http`, `FScript` | Enabled by default in the CLI. Availability in embedded scripts depends on the host. |
| Exit status | `Env.setExitCode : int -> unit` | Effectful core operation; never terminates the host |
| Execution metadata | `Env : Environment` | Injected by the CLI/REPL or supplied by an embedding host |

Use `--no-default-externs` or set `runtime.default-externs = false` to disable the additional CLI modules. See [JavaScript embedding](../embedding/fable-javascript) for package availability and host setup.

`ignore` is a core function with type `'a -> unit`: `42 |> ignore` returns `()`. `Env` is a host-supplied value, not a function. See [Built-ins and Execution Metadata](./builtins).

## Choose a module

| Task | Module |
| --- | --- |
| Transform, filter, or fold a sequence | [List](./list) |
| Handle optional values and defaults | [Option](./option) |
| Look up and transform keyed values | [Map](./map) |
| Split, join, replace, or search text | [String](./string) |
| Parse and format scalar values | [Int](./int), [Float](./float), [Bool](./bool) |
| Read or write console text | [Console](./console) |
| Run concurrent work and await results | [Task](./task) |
| Send HTTP requests with headers and a body | [Http](./http) |
| Run another script in a fresh interpreter | [FScript](./fscript.md) |
| Launch a program and expose its async result | [Process](./process) |
| Process messages from concurrent producers | [Mailbox](./mailbox) |
| Store and replace a value | [Ref](./ref) |
| Read, write, and discover files | [Fs](./fs) |
| Decode and encode JSON | [Json](./json) |
| Extract regular-expression capture groups | [Regex](./regex) |
| Query XML element text and attributes | [Xml](./xml) |
| Compute a SHA-256 or MD5 digest of supplied content | [Hash](./hash) |
| Manipulate path strings without IO | [Path](./path) |
| Match supplied paths against patterns | [Glob](./glob) |
| Parse and compare semantic versions | [SemVer](./semver) |
| Transform UTF-8, Base64, hex, or URI components | [Encoding](./encoding) |
| Create a GUID string | [Guid](./guid) |

## Reading the signatures

Functions are curried: `Map.add key value map` takes three arguments. Pipelines supply the final argument: `map |> Map.add key value`. Repeated type variables must agree; for example, `'a -> 'a option -> 'a` uses one type throughout a call.

An `option` result distinguishes success (`Some value`) from absence or a supported recoverable failure (`None`). It does not promise that all failures are caught: for example, `List.tail []` fails, and denied filesystem reads raise an error. Each module describes its boundary behavior.

Use the [complete signature index](../reference/stdlib) for lookup, [Native Types](../reference/native-types-reference.md) for literals and indexers, and [Stdlib Recipes](./recipes) for small compositions.
