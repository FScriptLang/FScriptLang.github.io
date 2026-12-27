---
id: batch-pricing
title: Price a batch of orders
slug: /examples/batch-pricing
---

The [first script](../learn/first-script.md) priced one order. Now take a batch of text inputs, skip invalid seat counts and return both the accepted counts and the amounts due. A group of ten or more pays 19 per seat. Smaller groups pay 29.

## Run the whole script

Save this as `batch-pricing.fss` and run `fscript batch-pricing.fss`. It needs no imports or permissions.

```fsharp
// A valid order has a positive integer seat count.
let trySeats text =
    match Int.tryParse text with
    | Some n when n > 0 -> Some n
    | _ -> None

let quote seats =
    let pricePerSeat = if seats >= 10 then 19 else 29
    seats * pricePerSeat

let orders = ["12"; "invalid"; "3"; "0"; "10"]
let seats = orders |> List.choose trySeats
let prices = seats |> List.map quote
let total = prices |> List.fold (fun sum price -> sum + price) 0
(seats, prices, total)
```

The result is `([12;3;10], [228;87;190], 505)`. The tuple contains the accepted seat counts, their prices and the total.

## Follow one order

1. [`Int.tryParse`](../stdlib/int.md) returns `Some 3` for `"3"`. The guard in `trySeats` accepts it. Both `"invalid"` and `"0"` yield `None` from `trySeats`.
2. [`List.choose`](../stdlib/list.md) unwraps successful results in order. The third input becomes the second accepted order.
3. `List.map quote` creates a new list. The second price is `3 * 29`, or `87`, and the seat count remains `3`.
4. `List.fold` starts with zero and adds each price. To inspect the running totals, replace `List.fold` with `List.scan`. You will see `[0;228;315;505]`.

## Check the boundaries

- Replace `orders` with `["bad"; "0"]`. Neither input survives, so both lists are empty and the total is `0`.
- Try `["9"; "10"]`. The price changes at ten, so the two amounts are `261` and `190`.

See the [standard library recipes](../stdlib/recipes.md) for more examples.
