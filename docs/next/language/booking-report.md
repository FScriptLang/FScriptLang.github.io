---
id: booking-report
title: Finish the Booking Report
slug: /language/booking-report
---

Ada corrects her email and seat count. Keep the original request for the organizer, send the corrected price to Ada and make sure the next edit to the rate table cannot silently change the group discount.

Use a [Next CLI](../learn/quickstart.md#run-next-examples-from-source) for this lesson. Work beside [`prices.fss` from the tour](../learn/language-tour.md#8-give-the-pricing-rule-a-home). You can keep `main.fss` unchanged. No package or configuration file is needed.

## Protect the pricing rule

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

## Keep the original and the correction

Save this as `report.fss`. Read it in three parts. The types describe what the form contains, `decide` applies the rule and `render` chooses the wording.

```fsharp
import "prices.fss" as Prices

type Customer = { Name: string; Email: string }
type Request = { Buyer: Customer; Seats: int }
type Decision = Offered of int | Declined of string

let decide (request: Request) =
    match request with
    | { Seats = n } when n < 1 -> Declined "Choose a positive count"
    | { Seats = n } -> Offered (Prices.quote n)

let contact (r: {| Buyer.Email: string |}) = r.Buyer.Email

let render (request: Request) (currency: string = "EUR") =
    match decide request with
    | Offered amount -> $"{contact request} owes {amount} {currency}"
    | Declined reason -> $"{request.Buyer.Name}: {reason}"

let original: Request =
    { Buyer = { Name = "Ada"; Email = "old@example.org" }; Seats = 0 }
let fixed = { original with Buyer.Email = "ada@example.org"; Seats = 12 }
(render original, render fixed, render fixed (currency => "euros"))
```

Run `fscript report.fss`. You should see the original rejection and two ways to word the corrected offer.

```text
("Ada: Choose a positive count", "ada@example.org owes 228 EUR", "ada@example.org owes 228 euros")
```

- **Read only what you need.** `contact` requires a string at `Buyer.Email`. Its [structural annotation](./structural-vs-named-annotations.md) lets another record type with the same path use the function.
- **Keep the old value.** The [nested update](./nested-records.md) copies the affected records. The original still has zero seats. The correction changes both fields in one expression.
- **Keep presentation separate.** In `(currency: string = "EUR")` the equals sign specifies a default. In `(currency => "euros")` the arrow supplies a named argument. This changes the label only. Put all overrides in [one final group](./functions.md#named-and-optional-arguments).

## Print one line per request

Save a copy of `report.fss` as `batch.fss`. Replace **only the last line** starting with `(render original,` with this block.

```fsharp
let receipt (this request: Request) = render request

for request in [original;fixed] do
    Console.writeLine (request.receipt())
```

Run `fscript --permissions IO --no-result batch.fss`. You’ll get two lines.

```text
Ada: Choose a positive count
ada@example.org owes 228 EUR
```

`this` defines an [extension function](./functions.md#extension-functions). The receiver supplies `request`, so `request.receipt()` takes no additional inputs. The `for` loop runs a unit-valued action for each request. `IO` allows the console write. `--no-result` suppresses the final `()` while preserving explicit output. Use `List.map render` when you want to keep a list of strings instead.

## When the next step depends on the remaining list

The organizer also wants a simple printout of seat counts and prices. Save this alternative as `receipts.fss`.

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

## Decide who runs it

- Keep the [interpreter](../interpreter/overview.md) when the organizer edits the rules regularly.
- To distribute a build, run `fscript compile report.fss --target dotnet --output out/report` and then `dotnet out/report/report.dll`. [Rebuild](../compiler/compilation.md) after changing the rules.
- When a booking application owns the customer data, [embed FScript](../embedding/overview.md) and expose the rule through `[<export>]`.
- If the organizer now needs actual reservations, [continue the workshop in Advanced](../advanced/overview.md). A quote is a calculation. A hold changes the seats available to everyone else.
