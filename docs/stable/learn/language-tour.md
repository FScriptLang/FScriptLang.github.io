---
id: language-tour
title: Language Tour
slug: /learn/language-tour
---

FScript programs are built from expressions. An expression produces a value, a binding gives that value a name, and a function lets you repeat a calculation with different inputs.

This tour starts with the pricing rule from [Your First Script](./first-script.md). Each step adds one capability to the program. First you’ll apply a rule to many inputs, then validate text, represent errors and organize the code into reusable files. The same module is used in [Advanced](../advanced/overview.md).

Work in a new folder. For each of the first seven steps, **replace** the contents of `tour.fss` and run `fscript tour.fss`. Each example is complete and also works in the [playground](/sandbox). In step eight, keep both files. Everything here runs without permissions.

## 1. Bind values and evaluate expressions

A seat costs 29. Groups of at least ten pay 19 for **every** seat.

```fsharp
let seats = 12
let rate = if seats >= 10 then 19 else 29
let total = seats * rate
$"{seats} seats at {rate} each cost {total}."
```

You get `"12 seats at 19 each cost 228."`. Read it from top to bottom.

- `let seats = 12` gives a value a name. The binding is immutable. FScript infers `int` from `12`.
- `seats >= 10` produces a `bool`. The `if` expression chooses a value, so both branches must give compatible types. Writing `19.0` in only one branch would mix `float` and `int`.
- `$"..."` builds a [string](../language/string-interpolation.md). The braces insert the value of an expression. The interpreter displays the final expression.

Change `12` to `9`. You’ll see `261`. Now try `10`. You’ll see `190`. The price drops by 71 because the first nine seats get cheaper too. If the rule meant “only seats after the ninth get a discount,” this would be a different program.

## 2. Define a function and map it over a list

The calculation above depends on one input, `seats`. Make it a parameter of `quote` so the same expression can run for every element of a list.

```fsharp
let quote seats =
    let rate = if seats >= 10 then 19 else 29
    seats * rate

let counts = [9; 10; 12]
List.map quote counts
```

The result is `[261;190;228]`. The [indented lines](../language/indentation-and-layout.md) belong to `quote`. Its last expression supplies the result. The next unindented `let` starts a new binding. Use `//` to comment out a line while experimenting.

`quote 12` calls the function. `List.map quote counts` passes the function itself to [`List.map`](../stdlib/list.md), which calls it once per item and builds a new list. Semicolons separate list elements. Try `[9..12]` to include every integer from nine through twelve.

## 3. Use partial application to specialize a function

A second parameter lets the same function model different discount thresholds. Put `threshold` first so you can fix it once and reuse the resulting function for many seat counts.

```fsharp
let quote threshold seats =
    let rate = if seats >= threshold then 19 else 29
    seats * rate

let current = quote 10
let proposed = quote 12
let compare seats = (seats, current seats, proposed seats)
[9..12] |> List.map compare
```

You get `[(9, 261, 261);(10, 190, 290);(11, 209, 319);(12, 228, 228)]`. Each tuple groups the seat count and two totals. Only groups of ten and eleven would pay more. The remaining examples use the original threshold of ten.

Read `quote 10 12` as `(quote 10) 12`. The first call returns a function that remembers `10`. Supplying some arguments now and the rest later is **partial application**. Writing `quote (10, 12)` would fail because it passes one tuple where `quote` expects a number.

The pipe `|>` passes its left side as the last argument. The final line says `List.map compare [9..12]` in processing order. See [Functions](../language/functions.md) for closures, lambdas and recursion.

## 4. Validate input with options and pattern matching

The calculation expects an integer. Form fields arrive as text, and a successful parse can still produce an invalid count. Represent a usable count with `Some n` and every rejected input with `None`.

```fsharp
let trySeats text =
    match Int.tryParse text with
    | Some n when n > 0 -> Some n
    | _ -> None

let requests = ["12"; "bad"; "3"; "0"; "10"]
requests |> List.choose trySeats
```

The result is `[12;3;10]`. Follow `"3"` through the expression.

1. [`Int.tryParse`](../stdlib/int.md) returns `Some 3`. Its result has type `int option`. A failed parse gives `None`.
2. `Some n` binds `n` to `3`. The guard `when n > 0` succeeds. The expression after `->` returns `Some 3`.
3. `List.choose` keeps the contents of each `Some` and skips each `None`. Replace `choose` with `map` to see exactly which positions were rejected.

`_` matches anything left, including `None` and `Some 0`. A [match](../language/pattern-matching.md) needs complete coverage. Use `None` for an expected missing value. A call to `raise` stops the script, which would discard the chance to process later requests.

## 5. Aggregate a list with a fold

`List.map` produces one result per input. To combine those results into a single value, use `List.fold`. This example starts with the valid counts from step four and returns both the individual prices and their sum.

```fsharp
let quote seats =
    let rate = if seats >= 10 then 19 else 29
    seats * rate

let prices = [12;3;10] |> List.map quote
let total = prices |> List.fold (fun sum price -> sum + price) 0
(prices, total)
```

The result is `([228;87;190], 505)`. `fun sum price -> sum + price` is an anonymous function. [`List.fold`](../stdlib/list.md) starts at `0` and replaces its running result with the value returned by the function. Trace the totals by replacing `List.fold` with `List.scan`. You should see `[0;228;315;505]`.

**Try it.** Replace the list of counts with `[]`. The total is still well-defined because you supplied a starting value. For a version that combines parsing and aggregation, see [batch pricing](../examples/batch-pricing.md).

## 6. Model requests and decisions with records and unions

`None` is enough when the only decision is whether to include a value in a total. A validation report also needs to identify the request and explain a rejection. Use a record for the input and a union for the possible results.

```fsharp
type Request = { Reference: string; Seats: int }
type Decision =
    | Offered of int
    | Declined of string

let decide (request: Request) =
    if request.Seats <= 0 then Declined "Seat count must be positive"
    else
        let rate = if request.Seats >= 10 then 19 else 29
        Offered (request.Seats * rate)

let formatDecision request =
    match decide request with
    | Offered amount -> $"{request.Reference}: total {amount}"
    | Declined reason -> $"{request.Reference}: {reason}"

let first = { Reference = "A17"; Seats = 0 }
let corrected = { first with Seats = 12 }
(formatDecision first, formatDecision corrected)
```

The result is `("A17: Seat count must be positive", "A17: total 228")`. A **record** groups fields that exist together. A **union** names alternatives. `Offered` carries an integer and `Declined` carries text. Pattern matching lets `formatDecision` extract the appropriate value and return a string in either case.

`(request: Request)` annotates the parameter. `request.Seats` reads a field. `with` builds a new record, so `first.Seats` remains zero after the correction. See [Type Declarations](../language/type-declarations.md) for recursive types and [Nested Records](../language/nested-records.md) for deeper changes.

## 7. Generalize a batch and look up values by key

A list preserves the order of requests. A map indexes prices by reference. Both a missing first item and an unknown reference can be represented by an option.

```fsharp
type Batch<'item> = { Items: 'item list }

let first (batch: Batch<'item>) : 'item option =
    List.tryHead batch.Items

let reference (request: {| Reference: string |}) = request.Reference
let request = {| Reference = "A17"; Seats = 12 |}
let amounts = { ["A17"] = 228; ["B23"] = 87 }
let batch = { Items = [request] }
(first batch |> Option.map reference, amounts[request.Reference], amounts["C01"])
```

The result is `(Some "A17", Some 228, None)`. `Option.map reference` extracts a reference only if the list has a first item. The [map](../language/collections.md) contains a price for `"A17"` and no entry for `"C01"`.

The apostrophe in `'item` marks a type variable. Each batch contains one kind of item. The result of `first` contains that same kind, if present. This relationship is what makes a function [generic](../language/type-system.md).

The structural annotation `{| Reference: string |}` requires one field and allows others. The same `reference` function works with records that have additional fields such as `Seats`. Compare [structural and named annotations](../language/structural-vs-named-annotations.md).

<a id="8-give-the-pricing-rule-a-home"></a>

## 8. Split a program into modules

The previous examples repeated the pricing rule to keep each script self-contained. In a larger program, define validation and pricing once and import them wherever they are needed. Save these **two files** in the same folder.

**`prices.fss`** owns the policy. Callers can validate text with `trySeats` and pass a positive count to `quote`.

```fsharp
let rate seats = if seats >= 10 then 19 else 29

let quote (seats: int) = seats * rate seats

let trySeats text =
    match Int.tryParse text with
    | Some n when n > 0 -> Some n
    | _ -> None
```

**`main.fss`** owns the input and the report.

```fsharp
import "prices.fss" as Prices

let requests = ["12"; "bad"; "3"; "0"; "10"]
let seats = requests |> List.choose Prices.trySeats
let prices = seats |> List.map Prices.quote
let total = prices |> List.fold (fun sum price -> sum + price) 0
(seats, prices, total)
```

Run `fscript main.fss`. You should see `([12;3;10], [228;87;190], 505)`. Try `["9"; "10"]` to test the boundary where the rate changes. The two prices are `261` and `190`. Try `["bad"; "0"]` and you should see `([], [], 0)`.

The quoted path is relative to the importing file. `as Prices` is the name you use in this file. Public helpers need no attribute. `[<export>]` marks a binding that an embedding application can discover. Read [Imports and Exports](../language/modules-imports-exports.md) and [Visibility](../language/visibility.md) for the difference.

## Take the next step

- **Practice the syntax.** Start with [Values and Bindings](../language/values-and-bindings.md). The chapters below explore each feature in depth, including [control flow](../language/control-flow.md) and [operator precedence](../reference/syntax-reference.md).
- **Finish the report.** [Add named options, nested corrections and tests](../language/booking-report.md) with the FScript CLI. Then [run or compile it](../compiler/compilation.md).
- **Integrate external code.** [Advanced](../advanced/overview.md) covers JSON, framework and NuGet imports, and FFI functions for host-managed operations.
