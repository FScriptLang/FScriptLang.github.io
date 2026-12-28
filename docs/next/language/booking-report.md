---
id: booking-report
title: Test a Module and Generate a Report
slug: /language/booking-report
---

The [language tour](../learn/language-tour.md) separated pricing from input processing. This lesson builds on that separation. First, test the public functions. Then use them to produce a report, keeping validation, formatting and console output independent.

Use a [Next CLI](../learn/quickstart.md#run-next-examples-from-source) for this lesson. Work beside [`prices.fss` from the tour](../learn/language-tour.md#8-split-a-program-into-modules). You can keep `main.fss` unchanged. No package or configuration file is needed.

## Test the public interface

In `prices.fss` change `let rate seats` to `let private rate seats`. Run `fscript main.fss` again. The total is still `505` because `Prices.quote` can use its own file’s private helper. An importer that tries `Prices.rate 12` now gets an error. This gives you room to change how the rate is calculated.

Save the following as `prices_test.fss`.

```fsharp
import "prices.fss" as Prices

Test.case "nine seats pay the regular rate" (fun () ->
    Assert.equal 261 (Prices.quote 9))

Test.case "the tenth seat changes the whole price" (fun () ->
    Assert.equal 190 (Prices.quote 10))

Test.case "zero is not a request" (fun () ->
    Assert.equal None (Prices.trySeats "0"))
```

Run `fscript test` in this folder. You should see three passing tests. `Test.case` registers a function for the runner to call later. Its `()` parameter means it needs no input. `Assert.equal` takes the expected value first and the actual value second.

Try changing `>= 10` to `> 10` in `prices.fss`. Only the ten-seat test should fail. It catches the difference between 190 and 290. Restore the original rule. See [Testing](../interpreter/testing.md) for running many cases from a table.

## Update nested records and format the result

A correction may change several fields at once. Keeping the original request makes it possible to compare the two results. Save this as `report.fss`. The types describe the input, `decide` applies the rule and `render` formats the result.

```fsharp
import "prices.fss" as Prices

type Customer = { Email: string }
type Request = { Reference: string; Buyer: Customer; Seats: int }
type Decision = Offered of int | Declined of string

let decide (request: Request) =
    match request with
    | { Seats = n } when n < 1 -> Declined "Seat count must be positive"
    | { Seats = n } -> Offered (Prices.quote n)

let contact (r: {| Buyer.Email: string |}) = r.Buyer.Email

let render (request: Request) (currency: string = "EUR") =
    match decide request with
    | Offered amount -> $"{contact request}: total {amount} {currency}"
    | Declined reason -> $"{request.Reference}: {reason}"

let original: Request =
    { Reference = "A17"; Buyer = { Email = "old@example.org" }; Seats = 0 }
let fixed = { original with Buyer.Email = "billing@example.org"; Seats = 12 }
(render original, render fixed, render fixed (currency: "euros"))
```

Run `fscript report.fss`. You should see the original rejection and two ways to word the corrected offer.

```text
("A17: Seat count must be positive", "billing@example.org: total 228 EUR", "billing@example.org: total 228 euros")
```

- **Read only what you need.** `contact` requires a string at `Buyer.Email`. Its [structural annotation](./structural-vs-named-annotations.md) lets another record type with the same path use the function.
- **Keep the old value.** The [nested update](./nested-records.md) copies the affected records. The original still has zero seats. The correction changes both fields in one expression.
- **Keep presentation separate.** In `(currency: string = "EUR")` the equals sign specifies a default. In `(currency: "euros")` the colon separates an argument name from its value. This changes the label only. Give each [override](./functions.md#named-and-optional-arguments) its own parentheses.

## Use an extension function in a loop

Save a copy of `report.fss` as `batch.fss`. Replace **only the last line** starting with `(render original,` with this block.

```fsharp
let receipt (this request: Request) = render request

for request in [original;fixed] do
    Console.writeLine (request.receipt())
```

Run `fscript --permissions IO --no-result batch.fss`. You’ll get two lines.

```text
A17: Seat count must be positive
billing@example.org: total 228 EUR
```

`this` defines an [extension function](./functions.md#extension-functions). The receiver supplies `request`, so `request.receipt()` takes no additional inputs. The `for` loop runs a unit-valued action for each request. `IO` allows the console write. `--no-result` suppresses the final `()` while preserving explicit output. Use `List.map render` when you want to keep a list of strings instead.

## Process a list recursively

The `for` loop above performs the same action for each item. A recursive function can inspect the rest of the list and decide whether to continue. Save this alternative as `receipts.fss`.

```fsharp
import "prices.fss" as Prices

let rec printReceipts counts =
    match counts with
    | [] -> ()
    | n :: rest ->
        Console.writeLine $"{n} seats cost {Prices.quote n}"
        printReceipts rest

printReceipts [12;3;10]
```

Run `fscript --permissions IO --no-result receipts.fss`. The prices appear in order, `228`, `87` and `190`. The pattern `n :: rest` splits off one count. `let rec` lets the function call itself on the shorter list. `[]` ends the recursion with unit. A `for` loop is simpler for this printout. Recursion gives you a place to stop early, for example when the first invalid count appears.

## Choose an execution mode

- Keep the [interpreter](../interpreter/overview.md) for rules that change frequently.
- To distribute a build, run `fscript compile report.fss --target dotnet --output out/report` and then `dotnet out/report/report.dll`. [Rebuild](../compiler/compilation.md) after changing the rules.
- When a booking application owns the customer data, [embed FScript](../embedding/overview.md) and expose the rule through `[<export>]`.
- To call a framework API or provide an operation that changes shared state, continue to [Advanced](../advanced/overview.md).
