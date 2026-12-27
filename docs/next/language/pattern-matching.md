---
id: pattern-matching
title: Pattern Matching
slug: /language/pattern-matching
---

Use `match` to inspect data and bind the parts a branch needs. Cases run from top to bottom, and `_` ignores a value. The type checker reports missing cases before the script runs. Guarded cases can refine a match, and the unguarded cases must cover the type.

## Matching options

```fsharp
let describe opt =
  match opt with
  | Some x -> $"value={x}"
  | None -> "missing"
```

## Matching lists

```fsharp
let firstOrZero xs =
  match xs with
  | head :: _ -> head
  | [] -> 0
```

## Matching records

```fsharp
type User = { Name: string; Role: string }

let greet u =
  match u with
  | { Name = n; Role = "admin" } -> $"Welcome admin {n}"
  | { Name = n } -> $"Welcome {n}"
```

## Matching unions

```fsharp
type Result =
  | Ok of int
  | Error of string

let format r =
  match r with
  | Ok value -> $"ok:{value}"
  | Error msg -> $"error:{msg}"
```

## Matching maps

Map patterns use bracketed keys with the same types as map literals: string, int, bool, or payload-free union cases.

```fsharp
let scores = { ["a"] = 1; ["b"] = 2 }
match scores with
| { ["b"] = score; ..rest } -> (Some score, rest)
| _ -> (None, scores)
// (Some 2, map { "a" => 1 })
```

The literal `"b"` selects that key and `..rest` collects the other entries. A variable in `{ [k] = v; ..rest }` binds an extracted key. A guard checks that binding. For a key supplied at runtime use `Map.tryGet key scores` to look it up or `Map.remove key scores` to remove it.

A pattern can also select a specific union key:

```fsharp
type Priority = | Low | High
let describe m =
  match m with
  | { [High] = value } -> value
  | _ -> "missing"
let message = describe { [Low] = "later"; [High] = "now" }
```

This infers `describe` as `string map[Priority] -> string`. Extra entries are permitted in a map match.

## Tuple bindings and guards

```fsharp
let pair = ("api", 42)
let (name, count) = pair

let sizeLabel value =
  match value with
  | n when n > 10 -> "large"
  | _ -> "small"
```

Tuple patterns can be used in nonrecursive `let` bindings. Record field destructuring uses `match`, not `let { ... }`.

Next: [Type System](./type-system).
