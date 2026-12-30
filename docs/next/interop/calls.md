---
id: calls
title: Calls and overload resolution
slug: /interop/calls
---

Start with ordinary FScript application. Supply one argument at a time, `()` for no inputs and a single list for a CLR parameter array. A tuple is one argument.

```fsharp
import dotnet::System as Bcl
import dotnet::System.IO as IO

let parts = ["reports"; "daily.json"]
let path = IO.Path.Combine parts
let power = Bcl.Math.Pow 2.0
let absolute (n: int) = Bcl.Math.Abs n
(IO.Path.GetFileName path, power 3.0, List.map absolute [-2;0;3])
```

The result is `("daily.json", 8, [2;0;3])`. `Pow` still needs its exponent. The annotation on `absolute` selects the integer overload before the function is passed to `List.map`.

## How a name becomes a call

1. **Find the declaration.** `Alias.Type.Member` looks for a public static member of that type. `Alias.Type` in a call selects constructors. For `value.Member` the receiver's inferred type determines the available members. A visible FScript extension wins over a CLR member. Call CLR extension methods through their declaring static class.
2. **Form candidate signatures.** FScript drops unsupported signatures, converts the remaining types into their [FScript equivalents](./types.md), and moves pure `out` parameters into the result. It checks positional arguments and names, inserting representable defaults.
3. **Use type evidence.** Each occurrence resolves separately. Arguments, callback types, tuple patterns and expected results can all constrain the choice. FScript prefers a complete call when available. It infers generic method arguments and verifies CLR constraints. An exact class match beats a compatible base or interface. Two unrelated interfaces can still tie.
4. **Compare like signatures.** For identical projected inputs, fewer collection adaptations win first, then fewer numeric conversions, then fewer nullable lifts. This favors an array over a generic list when both accept the same script list. Next come fewer inserted defaults, a method without output parameters, then a non-generic method.
5. **Resolve or report ambiguity.** A partial call can prefer the shorter matching prefix if the extra parameters are unconstrained. If equally good candidates remain, add type information or select another API. Runtime values and reflection order never break a tie. A failed conversion does not retry another overload.

## Read-only span overloads

Some libraries offer two ways to read the same input. One overload takes an
array or string. Another takes a `ReadOnlySpan<T>`, a temporary view of the data.
Pass an ordinary list or string in FScript.

```fsharp
import dotnet::System.IO as IO

let parts = ["archive"; "daily.json"]
let path = IO.Path.Combine parts
IO.Path.IsPathFullyQualified path
```

The result is `false`. FScript first resolves the call using the ordinary
overloads. If exactly one matching overload replaces one or more `T[]` inputs
with `ReadOnlySpan<T>`, or `string` with `ReadOnlySpan<char>`, FScript selects it.
The other types, names, order, defaults, return type and generic constraints
must agree. Nullable and optional inputs keep their original representation.

This rule also applies to NuGet libraries. If the overloads behave differently,
you get the span overload's behavior in both interpreted and compiled scripts.
Compiled code can reuse list storage when the element representation matches.
For example, an `int list` can supply a span of `Int64` directly. A span of
`Byte` still requires a checked conversion.

A method that **only** accepts a span is unavailable. You cannot store, return
or mutate a span in FScript.

## When an extension shares a CLR name

```fsharp
import dotnet::System as Bcl

let text = "  Ada  "
let clean = text.Trim()
let Trim (this value: string) = $"[{value}]"
(clean, text.Trim(), Bcl.String.IsNullOrEmpty text)
```

This returns `("Ada", "[  Ada  ]", false)`. The first call uses `System.String.Trim` because the file imports `System`. From the extension declaration onward, `text.Trim()` calls the FScript function. The static call still goes through the `Bcl` alias. If you need both versions, give the extension a distinct name.

## Named and optional arguments

Use the [same syntax as FScript functions](../language/functions.md#named-and-optional-arguments). Give each named argument its own parentheses. For example, `3.0 |> Bcl.Math.Pow (y: 2.0)` passes `3.0` as `x` and returns `9.0`. CLR names are case-sensitive. Omit optional inputs or override them by name. Do not include the receiver or output parameters.

```fsharp
import dotnet::System as Bcl
import dotnet::System.Text.Json as Json

let date = Bcl.DateTime (day: 25) (year: 2026) (month: 12)
let tomorrow = date.AddDays (value: 1.0)
let a = Json.JsonElement.Parse "42"
let b = Json.JsonElement.Parse "7" (options: Json.JsonDocumentOptions())
(tomorrow.Day, a.GetInt32(), b.GetInt32())
```

This returns `(26, 42, 7)`. A positional argument in an optional slot can instead select a different overload. For example, `text.Split "," 2` supplies a count. Write `text.Split "," (options: Bcl.StringSplitOptions.TrimEntries)` to trim the results.

Supported defaults include scalar and enum constants, null for option inputs and zero-initialized projected structs without an explicit parameterless constructor. Supply a named value if a metadata default cannot be represented.

## Output parameters

Leave every pure `out` parameter out of the call. The ordinary return value comes first, followed by the outputs in declaration order. A `void` method returns its single output directly or multiple outputs as a tuple. With no remaining inputs use `()`.

```fsharp
import dotnet::System as Bcl

let parse (text: string) =
    match Bcl.Int32.TryParse text with
    | (true, value) -> Some value
    | _ -> None

let time = Bcl.TimeOnly 14 30 55
let (hour, minute) = time.Deconstruct()
let (h, m, second) = time.Deconstruct()
(List.map parse ["42"; "bad"], hour, minute, second)
```

Here the two tuple patterns select different overloads of `Deconstruct`. Both calls have zero inputs. For a failed `TryParse` the Boolean determines success, so the wrapper ignores the fallback output.

## Generic methods

A generic **type** takes explicit arguments such as `Bcl.Lazy<int>`. A generic **method** infers its arguments. Give an empty result a type when no input supplies one.

```fsharp
import dotnet::System.Linq as Linq
import dotnet::System.Collections.Generic as Generic

let empty: int list = Linq.Enumerable.Empty()
let unique = Linq.Enumerable.Distinct [3;1;3;2]
let ordered = Linq.Enumerable.OrderBy unique (fun x -> x) Generic.Comparer<int>.Default
(empty, ordered)
```

`Comparer<int>.Default` satisfies the required generic comparer interface. An unconstrained method type parameter uses an array for a list and a dictionary for a map. CLR equality then applies inside the call. Two independently converted arrays with equal elements can remain distinct in LINQ.

## Read the diagnostic

For `Bcl.Math.Abs "42"`, check argument 1. A string needs parsing before the call. Argument positions start at one and exclude the receiver and outputs. The CLI pairs CLR candidates with their projected types and shows up to four examples per group.

When a bare method name is ambiguous, constrain it with a wrapper as above. If two CLR signatures collapse to the same FScript types, an annotation may still be insufficient. For example, `let n: int = Bcl.Math.BigMul 1 2` leaves signed and unsigned 32-bit inputs tied. See [limits and alternatives](./limitations.md).
