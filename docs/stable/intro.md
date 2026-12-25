---
id: intro
title: Introduction
slug: /
---

FScript is a functional scripting language for automation, standalone programs, and application rules. Like F# and other ML-family languages, FScript is statically typed and supports type inference. You can usually omit type annotations, and FScript checks your code before it runs.

## A small language for useful programs

FScript programs are built from expressions, immutable values, and functions. Records describe data, unions model alternatives, and pattern matching makes each case explicit. Lists, maps, and options help you transform collections and handle missing values.

```fsharp
let quote seats =
  let pricePerSeat = if seats >= 10 then 19 else 29
  pricePerSeat * seats

quote 12
```

This script evaluates to `228`. The function's type is inferred, indentation groups its body, and the final expression supplies its result. There is no class or entry-point declaration to write.

You can use FScript to automate work, express configurable business rules, or build a standalone tool. Typed APIs let an application extend what scripts can do when the built-in language and library are not enough.

## Coming from F#

FScript is a separate language. You can reuse the `quote` function above unchanged in F#, but you can't count on running an F# Interactive script (`.fsx`) unchanged in FScript. When porting a script, check these differences first.

- **Source files.** Replace F# Interactive’s `#load` with an [import](./language/modules-imports-exports.md) such as `import "helpers.fss" as Helpers`. Call imported functions through the alias, for example `Helpers.quote 12`.
- **Libraries.** For code that uses `#r`, NuGet packages, or direct .NET calls, look for equivalents in the [FScript standard library](./stdlib/overview.md). If you embed FScript, you can [expose .NET functions](./embedding/register-externs.md) to your scripts.
- **Integers.** F# uses 32 bits for `int`. FScript uses 64 bits. Check any code that depends on integer limits or overflow.

Porting a script doesn't guarantee a speedup. If performance is your goal, time a representative script in F# Interactive, then compare it with both [interpreted](./interpreter/running-scripts.md) and [compiled](./compiler/compilation.md) FScript using the same inputs. Include startup time if you launch a new process for each run.

## One language, three ways to use it

| Mode | What it gives you |
| --- | --- |
| [Interpreter](./interpreter/overview.md) | An immediate edit-and-run loop and a REPL for learning, experiments, and automation. |
| [Compiler](./compiler/compilation.md) | Optimized .NET execution and standalone deployment, including native AOT. |
| [Embedded](./embedding/overview.md) | A host API for loading scripts and invoking rules inside a .NET or JavaScript application. |

Start with the interpreter. Later, choose compilation when performance or distribution matters, or embedding when your application should own the script's APIs and lifecycle. These are options for different jobs; you do not have to use all three.

## Your path through the manual

| Stage | What you will be able to do |
| --- | --- |
| [Quickstart](./learn/quickstart.md) | Install FScript and VS Code, run a script, set a breakpoint, and inspect values. |
| [Language Tour](./learn/language-tour.md) | Write functions, model data, transform collections, and organize source files. |
| [Interpreter](./interpreter/overview.md), [Compiler](./compiler/compilation.md), [Embedded](./embedding/overview.md) | Choose an execution mode and configure it for your project. |
| [Advanced](./advanced/overview.md) | Extend FScript with typed APIs, coordinate concurrent work, and control permissions. |
| [Samples](./examples/overview.md) | Practice with complete programs and progressively richer integrations. |

The Standard Library and Reference sections are lookup material whenever you need an exact function signature, option, or syntax rule.

**Next:** [Quickstart](./learn/quickstart.md). Get one script running before choosing a deployment or integration model.
