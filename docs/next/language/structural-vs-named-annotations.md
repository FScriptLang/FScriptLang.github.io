---
id: structural-vs-named-annotations
title: Structural vs Named Annotations
slug: /language/structural-vs-named-annotations
---

FScript supports different ways to annotate record-shaped values.

## 1) Structural annotation

Use `{| ... |}` when you care about field shape directly.

```fsharp
let formatAddress (address: {| City: string; Zip: int |}) =
  $"{address.City} ({address.Zip})"
```

This means: any value with compatible fields can be used.

### Nested fields

A dotted path describes the fields you need at each level. The following helper accepts extra fields on both the person and the address.

```fsharp
let city (p: {| Address.City: string |}) = p.Address.City
let person = {| Name = "J. Chen"; Address = {| City = "Paris"; Zip = 75000 |} |}
city person
```

The result is `"Paris"`. Writing `{| Address.City: string |}` means the same as `{| Address: {| City: string |} |}`. Siblings such as `{| Address.City: string; Name: string; Address.Zip: int |}` share one nested shape, even when another field comes between them.

A path can be as deep as needed. Each path must be unique. Specify either `Address` or its children in one annotation. Use [declared shapes](#nested-declared-shapes) when you need the full record type. See [matching nested fields](./pattern-matching.md#matching-nested-fields) and [nested updates](./type-declarations.md#nested-record-updates).

## 2) Named annotation

Use a declared record type name when you want an explicit domain type.

```fsharp
type Project = { Name: string; Version: int }

let describeProject (p: Project) =
  $"{p.Name} v{p.Version}"
```

This is the clearest style when a type is part of your domain model.

## 3) Declared-type-by-shape annotation

Use `{ ... }` in an annotation to refer to an existing declared record type by its shape.

```fsharp
type Project = { Name: string; Version: int }

let describeProject (p: { Name: string; Version: int }) =
  $"{p.Name} v{p.Version}"
```

This form resolves only when exactly one declared record type matches the shape.

### Nested declared shapes

Dotted fields also work in `{ ... }` annotations and type patterns. FScript resolves the innermost record first. Each level must match exactly one declared record type.

```fsharp
type Address = { City: string; Zip: int }
type Person = { Name: string; Address: Address }
let person: Person = { Name = "J. Chen"; Address = { City = "Paris"; Zip = 75000 } }
let city (p: { Address.City: string; Name: string; Address.Zip: int }) = p.Address.City
match person with
| { Address.City: string; Name: string; Address.Zip: int } -> city person
| _ -> "missing"
```

This returns `"Paris"`. The pair `City` and `Zip` identifies `Address`. Together with `Name`, that identifies `Person`. You can also write `{ Name: string; Address: Address }` or use `Person` directly.

If you omit `Address.Zip`, no declared type in this example has just `City`. If two declarations have exactly the same fields, the nested shape is ambiguous. Use the type name to select one. When you need only the city, use `{| Address.City: string |}`.

## Which one should you use?

- Prefer **named annotation** (`Project`) for public APIs and shared domain types.
- Use **structural annotation** (`{| ... |}`) for local helpers and ad-hoc transforms.
- Use **declared-type-by-shape** (`{ ... }`) only when the shape is unambiguous and intentional.

## Practical rule

If the value represents a business/domain concept, define a named record type and annotate with that type name.

## Construction and updates

```fsharp
let original = {| City = "Paris"; Zip = 75001 |}
let moved = { original with City = "Lyon"; Zip = 69001 }
let tagged = {| moved with Label = "office" |}
```

Both forms create new values. `{ record with ... }` replaces existing fields; `{| record with ... |}` can add fields. Existing field types must remain compatible.

Next, [reroute an order with nested records](./nested-records.md).
