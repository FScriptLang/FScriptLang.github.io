---
id: stdlib-recipes
title: Stdlib Recipes
slug: /stdlib/recipes
---

Each block is a complete script. Run one at a time with `fscript recipe.fss`. These use core functions, so they also work with `--no-default-externs`. See the [signature index](../reference/stdlib-reference.md) to check argument order.

## Parse the valid integers in a list

```fsharp
let raw = ["1"; "x"; "3"]
(raw |> List.map Int.tryParse, raw |> List.choose Int.tryParse)
// ([Some 1;None;Some 3], [1;3])
```

## Normalize and deduplicate names

```fsharp
let names =
  ["Ada"; "ada"; "BOB"]
  |> List.map String.toLower
  |> List.distinct
names // ["ada";"bob"]
```

## Build a config map with defaults

```fsharp
let config = Map.add "host" "localhost" Map.empty
let get key fallback = config |> Map.tryGet key |> Option.defaultValue fallback
(get "host" "127.0.0.1", get "port" "8080") // ("localhost", "8080")
```

## Keep only positive values in a map

```fsharp
let filtered =
  { ["a"] = 1; ["b"] = (0 - 1) }
  |> Map.filter (fun _ value -> value > 0)
(filtered["a"], filtered["b"]) // (Some 1, None)
```

## Count repeated words in first-seen order

```fsharp
["Red"; "blue"; "RED"; "red"]
|> List.map String.toLower
|> List.countBy (fun word -> word)
// [("red", 3);("blue", 1)]
```

Use [`List.groupBy`](./list.md) instead of `countBy` when you need the items themselves.

## Keep a running balance

```fsharp
let changes = [5; -2; 4]
changes |> List.scan (fun current delta -> current + delta) 10
// [10;15;13;17]
```

[`List.scan`](./list.md#listscan) includes the starting balance. For no transactions you still get `[10]`. Use `List.fold` when you only need the final balance.
