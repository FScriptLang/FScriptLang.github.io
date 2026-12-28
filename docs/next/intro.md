---
id: intro
title: Introduction
slug: /
---

FScript is a functional scripting language for automation, standalone programs, and application rules. It is statically typed and supports type inference. You can usually omit type annotations, and FScript checks your code before it runs.

**Reading Next?** This manual includes changes under development. The CLI you install and the [playground](/sandbox) can lag behind it. Use the version selector for the released manual.

Start with the [Quickstart](./learn/quickstart.md) to run a function and inspect its result. The [Language Tour](./learn/language-tour.md) develops that function into a module that validates input and processes a batch of requests. Then [test the module and generate a report](./language/booking-report.md).

[Advanced](./advanced/overview.md) explains how to choose between the standard library, direct .NET and NuGet imports, and functions supplied by a host application.

## A small language for useful programs

FScript programs are built from expressions and functions. Bindings are immutable. Records describe data, unions model alternatives, and pattern matching makes each case explicit. Lists, maps, and options help you transform collections and handle missing values.

```fsharp
let quote seats =
  let pricePerSeat = if seats >= 10 then 19 else 29
  pricePerSeat * seats

quote 12
```

This script evaluates to `228`. The function's type is inferred, indentation groups its body, and the final expression supplies its result. There is no class or entry-point declaration to write.

You can use FScript to automate work, express configurable business rules, or build a standalone tool. Typed APIs let an application extend what scripts can do when the built-in language and library are not enough.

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
| [.NET Interop](./interop/overview.md) | Call framework and NuGet APIs, resolve overloads and manage disposable objects. |
| [Advanced](./advanced/overview.md) | Decide when to use the standard library, a .NET import or a foreign function. Build a working reservation provider. |
| [Samples](./examples/overview.md) | Practice with complete programs and progressively richer integrations. |

The Standard Library and Reference sections are lookup material whenever you need an exact function signature, option, or syntax rule.

**Next:** [Quickstart](./learn/quickstart.md). Get one script running before choosing a deployment or integration model.
