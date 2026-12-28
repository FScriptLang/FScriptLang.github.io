---
id: values-and-bindings
title: Values and Bindings
slug: /language/values-and-bindings
---

A script computes values and gives them names with `let`. This chapter introduces the building blocks used by every later example. Final expression values are enough to explore the language without console I/O.

Use `let private` to keep a top-level name inside its file. See [Visibility](./visibility).

For a disposable .NET object, [`use`](./resources.md) schedules cleanup at the end of the block. An ordinary `let` leaves the lifetime to you.

## Primitive values

```fsharp
let project = "FScript" // string
let retries = 3 // signed 64-bit int
let ratio = 0.8 // float
let enabled = true // bool
let nothing = () // unit
```

The type checker infers each type. Use integer or float operands consistently: `3 + 2` and `3.0 + 2.0` work, while `3 + 2.0` is a type error.

## Value annotations

Write `: Type` after a single name to check the entire expression on the right of `=`. This works at the top level and inside a block.

```fsharp
let limit: int = 15
let label =
  let bank: 0..15 = 3
  $"Bank {bank} of 0..{limit}"
```

The annotation gives `3` its [bounded integer type](./type-declarations#bounded-integers). Changing it to `16` produces a compile-time error.

## Expressions and blocks

An expression produces a value. Parentheses group expressions; indentation groups a block, whose final expression supplies its result.

```fsharp
let answer = (40 + 2) * 2
let total =
  let subtotal = 29 * 12
  let handling = 5
  subtotal + handling

$"total={total}"
```

`subtotal` and `handling` are local to the block. `total` is available afterward. The string `$"total={total}"` inserts an expression's value; `//` starts a line comment.

## Immutable bindings

An ordinary binding keeps its original value. To retain both states, give each one a name.

```fsharp
let original = 40
let updated = original + 2
```

This leaves `original` equal to `40`. Lists and maps also use immutable updates.

## Unit and effects

`()` is the unit value: it carries no data. Effecting functions such as `Console.writeLine` return unit. Use the core function `ignore` when a computed result is intentionally discarded:

```fsharp
42 |> ignore
```

The argument is evaluated before being discarded. Use a named binding when the result will be needed later.

Continue with [String Interpolation](./string-interpolation.md).
