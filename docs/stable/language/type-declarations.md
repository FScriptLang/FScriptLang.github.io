---
id: type-declarations
title: Type Declarations
slug: /language/type-declarations
---

Use a bounded integer to limit a value, a record to group fields, or a discriminated union to model a choice between states. Type declarations appear at the top level.

Use `type private` to hide a type and its constructors, or put `private` before an individual record field to keep the type public. See [Visibility](./visibility#private-record-fields) for a factory and a copy that preserves a private field.

## Bounded integers

A palette has 16 banks with 256 colors each. Give the offset a reusable type and write the bank range directly on the field.

```fsharp
type byte = 0..255
type color = { bank: 0..15; offset: byte }

let pixel: color = { bank = 3; offset = 240 }
let advance (offset: byte) = offset + 10
let next = { pixel with offset = advance pixel.offset }
next.offset // 250
```

Both endpoints are inclusive signed 64-bit integer literals. Negative bounds such as `-128..127` and single-value ranges such as `0..0` are valid. The compiler rejects reversed bounds and computed endpoints. In an expression, `[0..15]` still builds a list.

### When types match

Each named declaration creates a distinct type. Two anonymous ranges match when their endpoints are identical. These rules apply to assignments, arguments, comparisons and arithmetic.

```fsharp
type byte = 0..255
type opacity = 0..255

let offset: byte = 42
let alpha: opacity = Int.convert<opacity> offset
let raw: 0..255 = Int.convert<0..255> offset
let copy: 0..255 = raw
```

Writing `let alpha: opacity = offset` or `let raw: 0..255 = offset` would fail type checking. Only a signed integer literal can take its type directly from context. For example, `let bank: 0..15 = 16` fails at compile time. If you first write `let n = 3`, then `n` has type `int` and you need `Int.convert<0..15> n`.

### Checked arithmetic

Each `+`, `-`, `*`, `/` or `%` preserves the operand type and checks the result at runtime. Even if the final answer would fit, an intermediate result outside the range stops evaluation. To allow a larger intermediate value, convert before the first operation.

```fsharp
type byte = 0..255
let offset: byte = 240
// (offset + 20) / 2 fails when the sum reaches 260.
let half = (Int.convert<int> offset + 20) / 2
Int.tryConvert<byte> half // Some 130
```

See [integer conversions](../stdlib/int#conversions) for handling input that may fall outside the destination range.

## Record type

```fsharp
type Project = { Name: string; Version: int }
```

Declared ordinary records still participate in structural compatibility; their names document intent rather than impose CLR class identity.

## Nested record updates

See [Nested Records](./nested-records.md) for a complete example that reads, matches and updates the same field.

Use a dotted field path inside `with` to change a value several levels deep. You can update siblings and outer fields together.

```fsharp
type Address = { City: string; Zip: int }
type Person = { Name: string; Address: Address }
let original: Person = { Name = "J. Chen"; Address = { City = "Lyon"; Zip = 69000 } }
let moved = { original with
                Address.City = "Paris"
                Address.Zip = 75000
                Name = "Marie" }
(original.Address.City, moved.Address.City, moved.Address.Zip, moved.Name)
```

This returns `("Lyon", "Paris", 75000, "Marie")`. The update copies the person and address. The original bindings and unmentioned fields keep their values. You can also write `{ original with Address.City = "Paris"; Address.Zip = 75000 }` on one line.

The base expression runs once. Updates run in source order and preserve previous changes. Right-hand expressions still see the original bindings. Paths may share a prefix. Repeating `Address.City` or supplying both `Address` and `Address.City` in the same update is an error. Each field on the path must be visible and the replacement must have the expected type.

A structural update can also add a field at the outer level.

```fsharp
let row = {| Stats = {| Count = 2 |} |}
let next = {| row with Stats.Count = 9; Active = true |}
(row.Stats.Count, next.Stats.Count, next.Active)
```

The result is `(2, 9, true)`. Only `next` has an `Active` field.

Copying a record does not clone objects stored in it. [CLR property updates](../interop/objects.md#what-with-changes) use the same syntax. A class changes in place and a struct is copied.

## Union type

```fsharp
type BuildStatus =
  | Queued
  | Running
  | Failed of string
  | Succeeded
```

A case has either no payload or one payload type. Use a tuple to carry several values, such as `Failed of (int * string)`. Construct cases with `Running` or `Failed "timeout"`; consume them with `match`.

### Single-case union parameters

A distance and a duration can both contain a float. Give each its own type so a function that expects a distance cannot accidentally receive a duration.

```fsharp
type Distance = Distance of float
type Duration = Duration of float

let speed (Distance metres) (Duration seconds) = metres / seconds
let inMetres = fun (Distance value) -> value

let trip = Distance 120.0
let elapsed = Duration 15.0
(speed trip elapsed, inMetres trip) // (8.0, 120.0)
```

The parameter `(Distance metres)` accepts a `Distance` and binds its float payload to `metres`. Swapping the arguments in `speed elapsed trip` is a type error.

This form works when the union has exactly one case carrying a value. Bind the whole payload to one name, even for a tuple or record. Use `match` for a union with several cases, such as `BuildStatus`.

## Generic records and unions

Declare type parameters after the type name and use them in fields or case payloads.

```fsharp
type Box<'item> = { Items: 'item list }

type Outcome<'value, 'error> =
  | Found of 'value
  | Failed of 'error

let first (box: Box<'item>) : Outcome<'item, string> =
  match List.tryHead box.Items with
  | Some item -> Found item
  | None -> Failed "empty box"

let result = first { Items = [42; 7] }
```

Here, `result` has type `Outcome<int, string>`. Each use of a union constructor can infer its own arguments. Built-in types use postfix syntax, including `int list`, `int option`, `int task`, and `string map[int]`.

## Recursive type

```fsharp
type rec Tree =
  | Empty
  | Node of (int * Tree list)
```

A recursive generic type refers to itself with its declared parameters in order, as in `type rec Chain<'item> = { Value: 'item; Next: Chain<'item> option }`.

## Mutually recursive types

Suppose you want to represent `sum(6, 7)` and nested calls such as
`sum(product(6, 7), 1)`. An expression can be a function call, and a call
contains a list of expressions. Neither type can be described on its own.

Start with `type rec`, then introduce the second type with `and` aligned
with `type`. Both names are available throughout the group.

```fsharp
type rec Expr =
    | Number of int
    | Call of Invocation
and Invocation =
    { Name: string
      Arguments: Expr list }

let product = Call { Name = "product"; Arguments = [Number 6; Number 7] }
let expression = Call { Name = "sum"; Arguments = [product; Number 1] }

let rec countNumbers (expr: Expr) =
    match expr with
    | Number _ -> 1
    | Call invocation ->
        invocation.Arguments
        |> List.fold (fun total item -> total + countNumbers item) 0

countNumbers expression
```

The result is `3`. The two numbers in the product and the final `1` each
count once. A `Number` ends a branch, so the value is finite even though
the type definitions refer back to each other.

Add more `and` declarations to mix records and unions in the same group.
Two separate `type rec` declarations cannot refer back to each other.
To keep the whole group local to a file, start with `type rec private`.

The usual [JSON rules](../stdlib/json.md) still apply. Mutually recursive
records can round-trip through JSON when their fields are supported. A union
value such as `Call` makes `Json.serialize` return `None`.

### Generic groups

Each type declares its own parameters. Pass them unchanged and in the
same order along a recursive path.

```fsharp
type rec Tree<'a> = | Leaf of 'a | Branch of BranchData<'a>
and BranchData<'item> = { Label: string; Children: Tree<'item> list }

let tree: Tree<int> =
    Branch { Label = "scores"; Children = [Leaf 21; Leaf 42] }

match tree with
| Branch { Children = Leaf n :: _ } -> n
| _ -> 0
```

This returns `21`. The parameter names can differ. The children of a
`Tree<int>` are themselves trees of integers. Writing `Tree<'item list>`
inside `BranchData` would change the element type at every level and is
rejected.

## Using declared types

```fsharp
let statusMessage status =
  match status with
  | Queued -> "queued"
  | Running -> "running"
  | Failed msg -> $"failed:{msg}"
  | Succeeded -> "ok"
```

Next: [Pattern Matching](./pattern-matching).
