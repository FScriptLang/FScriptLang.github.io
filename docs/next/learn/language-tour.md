---
id: language-tour
title: Language Tour
slug: /learn/language-tour
---

You run workshops. Ada needs a quote for twelve seats. The [first script](./first-script.md) gave her a total of `228`. Now she asks a harder question. **Why do ten seats cost less than nine?**

We’ll check the rule, handle requests from a form and give the organizer a report. By the end you’ll have a pricing module you can reuse in [Advanced](../advanced/overview.md).

Work in a new folder. For each of the first seven steps, **replace** the contents of `tour.fss` and run `fscript tour.fss`. Each example is complete and also works in the [playground](/sandbox). In step eight, keep both files. Everything here runs without permissions.

## 1. Explain the price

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

## 2. Compare several requests

Editing a number and running the file again gets old quickly. Turn the calculation into a function.

```fsharp
let quote seats =
    let rate = if seats >= 10 then 19 else 29
    seats * rate

let counts = [9; 10; 12]
List.map quote counts
```

The result is `[261;190;228]`. The [indented lines](../language/indentation-and-layout.md) belong to `quote`. Its last expression supplies the result. The next unindented `let` starts a new binding. Use `//` to comment out a line while experimenting.

`quote 12` calls the function. `List.map quote counts` passes the function itself to [`List.map`](../stdlib/list.md), which calls it once per item and builds a new list. Semicolons separate list elements. Try `[9..12]` to include every integer from nine through twelve.

## 3. Let the organizer compare two policies

What happens if the group discount starts at twelve instead? Make the threshold the first argument so you can reuse each policy.

```fsharp
let quote threshold seats =
    let rate = if seats >= threshold then 19 else 29
    seats * rate

let current = quote 10
let proposed = quote 12
let compare seats = (seats, current seats, proposed seats)
[9..12] |> List.map compare
```

You get `[(9, 261, 261);(10, 190, 290);(11, 209, 319);(12, 228, 228)]`. Each tuple groups the seat count and two totals. Only groups of ten and eleven would pay more. The organizer keeps the original threshold.

Read `quote 10 12` as `(quote 10) 12`. The first call returns a function that remembers `10`. Supplying some arguments now and the rest later is **partial application**. Writing `quote (10, 12)` would fail because it passes one tuple where `quote` expects a number.

The pipe `|>` passes its left side as the last argument. The final line says `List.map compare [9..12]` in processing order. See [Functions](../language/functions.md) for closures, lambdas and recursion.

## 4. Read the signup form

The form sends text. Some people leave it blank and one person asks for zero seats. Keep each valid count and make absence explicit.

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

## 5. Find the total and keep the evidence

First check the accepted counts from step four in isolation. Keep a price for each request so the organizer can audit the sum.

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

## 6. Tell each customer what happened

Skipping bad input works for a total. A reply to a customer needs a reason. Give the request named fields and the decision two possible outcomes.

```fsharp
type Request = { Name: string; Seats: int }
type Decision =
    | Offered of int
    | Declined of string

let decide (request: Request) =
    if request.Seats <= 0 then Declined "Choose a positive count"
    else
        let rate = if request.Seats >= 10 then 19 else 29
        Offered (request.Seats * rate)

let reply request =
    match decide request with
    | Offered amount -> $"{request.Name} owes {amount}"
    | Declined reason -> $"{request.Name}: {reason}"

let first = { Name = "Ada"; Seats = 0 }
let corrected = { first with Seats = 12 }
(reply first, reply corrected)
```

The result is `("Ada: Choose a positive count", "Ada owes 228")`. A **record** groups fields that exist together. A **union** names alternatives. An offer carries an integer, a refusal carries text, and the two branches of `reply` both produce strings.

`(request: Request)` annotates the parameter. `request.Seats` reads a field. `with` builds a new record, so you can still show the original mistake. See [Type Declarations](../language/type-declarations.md) for recursive types and [Nested Records](../language/nested-records.md) for deeper changes.

## 7. Look up a quote without assuming it exists

The organizer needs both the first request in a batch and a quick lookup by booking reference. Those are different jobs.

```fsharp
type Batch<'item> = { Items: 'item list }

let first (batch: Batch<'item>) : 'item option =
    List.tryHead batch.Items

let label (request: {| Name: string |}) = request.Name
let ada = {| Name = "Ada"; Reference = "A17" |}
let amounts = { ["A17"] = 228; ["B23"] = 87 }
let batch = { Items = [ada] }
(first batch |> Option.map label, amounts[ada.Reference], amounts["C01"])
```

You get `(Some "Ada", Some 228, None)`. A list keeps order. A [map](../language/collections.md) uses keys. A missing key and an empty list both have a useful answer, `None`. `Option.map label` applies `label` only when a first item exists.

The apostrophe in `'item` marks a type variable. Each batch contains one kind of item. The result of `first` contains that same kind, if present. This relationship is what makes a function [generic](../language/type-system.md).

`{| Name: string |}` requires one field and allows others. The customer also has a reference, which `label` can ignore. Compare [structural and named annotations](../language/structural-vs-named-annotations.md). To read a tuple later, a binding such as `let (name, count) = ("Ada", 12)` gives each part its own name.

## 8. Give the pricing rule a home

We repeated the threshold while exploring. Now the organizer wants a single place to change it. Save these **two files** in the same folder and keep them for the next lessons.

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

Run `fscript main.fss`. You should see `([12;3;10], [228;87;190], 505)`. Try `["9"; "10"]` to revisit Ada’s question. The two prices are `261` and `190`. Try `["bad"; "0"]` and you should see `([], [], 0)`.

The quoted path is relative to the importing file. `as Prices` is the name you use in this file. Public helpers need no attribute. `[<export>]` marks a binding that an embedding application can discover. Read [Imports and Exports](../language/modules-imports-exports.md) and [Visibility](../language/visibility.md) for the difference.

## Take the next step

- **Practice the syntax.** Start with [Values and Bindings](../language/values-and-bindings.md). The chapters below explore each feature in depth, including [control flow](../language/control-flow.md) and [operator precedence](../reference/syntax-reference.md).
- **Finish the report.** [Add named options, nested corrections and tests](../language/booking-report.md) with the Next CLI. Then [run or compile it](../compiler/compilation.md).
- **Connect the workshop to other software.** [Advanced](../advanced/overview.md) takes a request from JSON, calls .NET and introduces an FFI function to hold actual seats.
