---
id: pattern-matching
title: Pattern Matching
slug: /language/pattern-matching
---

Use `match` to inspect data and bind the parts a branch needs. Cases run from top to bottom, and `_` ignores a value. The type checker reports missing cases before the script runs. Guarded cases can refine a match, and the unguarded cases must cover the type.

## Constant expressions in patterns

A pattern can spell out how a constant is calculated. FScript folds it into one literal before the script runs.

```fsharp
let classify n =
    match n with
    | 21 + 21 -> "answer"
    | 2 + 3 * 4 -> "fourteen"
    | (2 + 3) * 4 -> "twenty"
    | _ -> "other"

List.map classify [42;14;20;7]
```

This returns `["answer";"fourteen";"twenty";"other"]`. The first case has exactly the same meaning as `| 42 -> "answer"`. Operators follow the usual [precedence rules](../reference/syntax-reference.md#operators). Parentheses change the grouping. They also let you put a calculation inside a larger pattern, as in `Some (21 + 21)`.

You can use integer or float arithmetic, integer bitwise operations, comparisons of numeric literals, equality of same-type scalar literals and Boolean operators. Use `%` only with integers. [Flag enum patterns](../interop/types.md#matching-combined-flags) also support bitwise operations.

Every operand must be constant, even in a branch that would never run. Mixed numeric types, division by zero, non-finite float results and function calls are rejected. A `let` name cannot supply a constant operand, even when its initializer is a literal.

### When the value comes from a binding

A bare lowercase name in a pattern binds the input. To compare against an existing value, bind the input to a different name and use `when`.

```fsharp
let classify expected actual =
    match actual with
    | n when n = expected + 1 -> "next"
    | _ -> "other"

classify 41 42
```

This returns `"next"`. Writing `| expected + 1 ->` would be an error. Writing `| expected ->` would match every input and introduce a new local named `expected`.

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

### Matching nested fields

Try [rerouting an order](./nested-records.md#reroute-an-order) to see a guard and a nested update work together.

Use `=` to match a value or bind it to a name. Use `:` inside `{| ... |}` to check a [structural type](./structural-vs-named-annotations.md#nested-fields) without introducing a binding.

```fsharp
let person = {| Name = "J. Chen"; Address = {| City = "Paris"; Zip = 75000 |} |}
let city (p: {| Address.City: string |}) = p.Address.City
let label =
    match person with
    | { Address.City = "Paris"; Address.Zip = zip } when zip = 75000 -> "Paris office"
    | { Address.City = other } -> other
let hasCity =
    match person with
    | {| Address.City: string |} -> true
    | _ -> false
(city person, label, hasCity)
```

The result is `("Paris", "Paris office", true)`. The first case checks the city and binds `zip` for the guard. If the literal or guard fails, the second case binds the city to `other`. The type pattern checks only the requested shape and needs a fallback case.

For a [declared record shape](./structural-vs-named-annotations.md#nested-declared-shapes), use `{ Address.City: string; Address.Zip: int; Name: string }`. The full field set at each level must identify a unique declaration. Use `=` instead of `:` when you need to bind the actual city or compare its value.

`{ Address.City = other }` is shorthand for `{ Address = { City = other } }`. Paths may share a prefix. A single pattern cannot repeat a path or match both a parent and its child. To match an option or union along the way, use an explicit subpattern such as `{ Address = Some { City = city } }`.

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
