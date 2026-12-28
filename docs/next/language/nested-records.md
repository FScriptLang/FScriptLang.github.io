---
id: nested-records
title: Nested Records
slug: /language/nested-records
---

A delivery rule might need just the destination city, even when the order contains a customer, a full address and dozens of other fields. Use the same dotted path to say what a function needs, read the city, match it or change it in a copy.

## Reroute an order

Save this as `delivery.fss` and run `fscript delivery.fss` with a Next build. The example uses only the language and needs no permission grants.

```fsharp
type Address = { City: string; Zip: int }
type Customer = { Name: string; Address: Address }
type Order = { Id: int; Buyer: Customer }

let order: Order =
    { Id = 17
      Buyer = { Name = "Account A"; Address = { City = "Lyon"; Zip = 69000 } } }

let destination (o: {| Buyer.Address.City: string |}) =
    o.Buyer.Address.City

let route o =
    match o with
    | { Buyer.Address.City = "Paris"; Buyer.Address.Zip = zip } when zip = 75001 -> "central"
    | { Buyer.Address.City = city } -> city

let rerouted = { order with Buyer.Address.City = "Paris"; Buyer.Address.Zip = 75001 }
(destination order, destination rerouted, route order, route rerouted)
```

The result is `("Lyon", "Paris", "Lyon", "central")`. The original order still goes to Lyon. Only the copy meets both conditions for the central route.

| Expression | What it does |
| --- | --- |
| `o.Buyer.Address.City` | Reads the city. |
| `{\| Buyer.Address.City: string \|}` | Requires a string at that path. Other fields can vary. |
| `{ Buyer.Address.City = "Paris" }` in a match | Tests the value against a literal. |
| `{ Buyer.Address.Zip = zip }` in a match | Binds the postal code to `zip` for the guard and branch body. |
| `{ order with Buyer.Address.City = "Paris" }` | Returns an updated order, preserving the other fields. |

## Ask for just the fields you need

The `destination` function uses a [structural annotation](./structural-vs-named-annotations.md#nested-fields). It works with any record that has a string at `Buyer.Address.City`. The order ID, buyer name and postal code can all be absent. The dots abbreviate three nested shapes.

```fsharp
let destination (o: {| Buyer: {| Address: {| City: string |} |} |}) =
    o.Buyer.Address.City

let parcel = {| Buyer = {| Address = {| City = "Brussels" |} |} |}
destination parcel
```

This returns `"Brussels"`. Try replacing the annotation with `{| Buyer.Address.City: string |}`. The function accepts exactly the same inputs.

## Match a declared record by shape

Use plain braces around a type annotation or type pattern when the fields should identify a declared type. Run this example in a separate file.

```fsharp
type Address = { City: string; Zip: int }
type Customer = { Name: string; Address: Address }

let label (c: { Address.City: string; Name: string; Address.Zip: int }) =
    $"{c.Name} in {c.Address.City}"

let customer: Customer = { Name = "Account A"; Address = { City = "Paris"; Zip = 75001 } }
match customer with
| { Name: string; Address.City: string; Address.Zip: int } -> label customer
| _ -> "Unknown customer"
```

The result is `"Account A in Paris"`. FScript resolves `City` and `Zip` together to identify `Address`, even though `Name` appears between them in the annotation. It then uses `Name` and the resolved `Address` to identify `Customer`.

- **Use a name** such as `(c: Customer)` when you already know the domain type.
- **Use a declared shape** when you want the fields to select a unique declaration. Omitting `Address.Zip` above gives a type error because no declared record contains just `City`. If two types have identical address fields, write `Address: Address` to select one explicitly.
- **Use a structural shape** such as `{| Address.City: string |}` when other fields should be allowed at every level.

In a [match](./pattern-matching.md#matching-nested-fields), `:` checks a type without binding the field. Use `=` to test a literal or capture a value. Include a fallback case for a type pattern. An incomplete or ambiguous declared shape fails during type checking, before the fallback can run.

## When a field is optional

A dot follows a record field. When an address may be absent, match `Some` and `None` first.

```fsharp
type Address = { City: string; Zip: int }
type Customer = { Address: Address option }

let cityOrDefault (customer: Customer) =
    match customer with
    | { Address = Some { City = city } } -> city
    | { Address = None } -> "No address"

let customer: Customer = { Address = Some { City = "Lyon"; Zip = 69000 } }
let withoutAddress: Customer = { Address = None }
(cityOrDefault customer, cityOrDefault withoutAddress)
```

This returns `("Lyon", "No address")`. The `Customer` annotation tells the compiler what `None` can contain. With an unannotated structural record such as `{| Address = None |}`, a generic helper can run in the interpreter but fail to compile with an open type. Give the record a concrete type as shown above.

## Rules for paths

- Paths can share a prefix. `Address.City` and `Address.Zip` can appear together. Each complete path may appear only once.
- Choose either a whole field or its children. For example, `{ person with Address = home; Address.City = "Paris" }` conflicts. Update `home` first, then assign the result to `Address`.
- [Nested updates](./type-declarations.md#nested-record-updates) evaluate the base once. Right-hand expressions still read the original bindings. Copying a record preserves references to any [mutable .NET objects](../interop/objects.md#what-with-changes) inside it.
- Use nested braces when declaring or constructing records. Dotted names are available in annotations, patterns and updates.

Continue to [Imports and Exports](./modules-imports-exports.md).
