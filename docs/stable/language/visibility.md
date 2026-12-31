---
id: visibility
title: Visibility
slug: /language/visibility
description: Use private to control which FScript bindings, types and record fields other modules can access.
---

Each file is a module. **Top-level bindings, types and record fields are public by default.** Add `private` to limit access to the file that declares them. Importing the file under another alias or through another module does not change that boundary.

| Declaration | What another module can use |
| --- | --- |
| `let x = 42` | The value through the import alias, for example `Numbers.x` |
| `let private x = 42` | Only public functions or values that the module chooses to provide |
| `type private Person = { Name: string }` | Neither the type nor its constructor |
| `type Person = { Name: string; private Age: int }` | The type and its public field. Callers can copy an existing value and change `Name`. |

## Private bindings and types

Use `let private` for a constant or helper function. Use `type private` for an implementation detail, including a record, a union or a bounded integer. A private union hides all its cases.

A public function can use a private type internally. Its parameters and result must be public, even when the compiler infers their types. Wrapping a private type in a list or option still exposes it. The same rule applies to public values, record fields and union payloads.

For recursive declarations, put `private` after `rec`, as in `let rec private` or `type rec private`. The modifier covers a whole mutually recursive group or every name in a tuple binding. Local bindings already have a limited scope and cannot take `private`.

## Private record fields

Suppose callers should be able to rename a person and check eligibility without reading or changing the person's age. Keep `Person` public and make just `Age` private.

Save this as `people.fss`. In a multiline record, align `private` with the other field names.

```fsharp
type private Eligibility = | Eligible | Ineligible

type Person =
    { Name: string
      private Age: int }

let private minimumAge = 18
let private classify (person: Person) =
    if person.Age >= minimumAge then Eligible else Ineligible

let create name age = { Name = name; Age = age }
let isEligible person = classify person = Eligible
```

Here `classify` returns the private type `Eligibility`. Removing `private` from `classify` would cause a compile-time error. The public function `isEligible` returns a Boolean, so callers can use it without knowing the private type.

Save this as `main.fss` in the same directory.

```fsharp
import "people.fss" as People

let getName person = person.Name
let person = People.create "J. Chen" 42
let renamed = { person with Name = "Jordan Chen" }
(getName renamed, People.isEligible renamed)
```

Run `fscript main.fss`. The result is `("Jordan Chen", true)`. The copy retains the original age. The structural helper `getName` works because it requires only the public field `Name`.

### What the compiler rejects

Each expression below would fail in `main.fss`.

| Expression | Reason |
| --- | --- |
| `People.minimumAge` | The constant is private to `people.fss`. |
| `person.Age` | Only the declaring module can read or pattern match on `Age`. |
| `{ person with Age = 21 }` | A copy can change only public fields. |
| `{ Name = "J. Chen"; Age = 42 }` | Only the declaring module can construct a `Person` directly. |

A helper that reads `person.Age` also fails when applied to `person` outside the module. A different record with matching fields cannot stand in for a `Person`.

## Printing and serialization

Printing or interpolating `renamed` shows `{ Name = "Jordan Chen" }`. Automatic serialization omits private fields, even inside the declaring file and in nested records.

`Json.deserialize<Person>` always returns `None`, even when the input contains every field. To load data, [decode a public input record](../stdlib/json) and pass its values to the module's creation function.

## Visibility and host exports

Other scripts can use public bindings through an import alias without an attribute. Use `[<export>]` to mark an entry point for an embedding application. A private binding cannot be exported. See [Imports and Exports](./imports-exports#export-an-application-contract).

Now [finish the booking report](./booking-report.md) and test the public rules without relying on private helpers.
