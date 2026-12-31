---
id: types
title: Types, collections and flags
slug: /interop/types
---

FScript converts arguments and results according to the selected CLR signature. Read the projected type in hover or in a [call diagnostic](./calls.md#read-the-diagnostic).

| CLR signature | FScript representation |
| --- | --- |
| `Boolean`, `String` | `bool`, `string` |
| Signed and unsigned 8-, 16-, 32- and 64-bit integers | `int` |
| `Single`, `Double` | `float` |
| `Nullable<T>` or annotated nullable reference | `T option` after conversion |
| Array or supported generic sequence | `T list` after conversion |
| Supported dictionary | `V map[K]` after conversion |
| Enum, class, interface or supported struct | [Nominal type](./objects.md) |
| `void` | `unit` unless there are [outputs](./calls.md#output-parameters) |
| `Task`, `Task<T>` | [`unit task` or `T task`](./async.md) |

## Numeric conversions and nulls

Integer range checks apply in both directions. Passing `256` to a byte input or receiving an unsigned integer above the signed 64-bit maximum fails. `Single` rounds to single precision and rejects finite overflow. Conversions never mix `int` and `float` implicitly.

```fsharp
import dotnet::System as Bcl
import dotnet::System.IO as IO

let encoded = Bcl.Convert.ToBase64String [65;66]
let plain = IO.Path.GetFileName "reports/daily.csv"
let optional = IO.Path.GetFileName (Some "reports/daily.csv")
(encoded, Bcl.Convert.FromBase64String encoded, plain, optional)
```

This returns `("QUI=", [65;66], "daily.csv", Some "daily.csv")`. A nullable parameter accepts a plain value, `Some value` or `None`. A conditional non-null contract can remove the result option for a plain argument. References without usable metadata are strict. An unexpected null fails at the boundary.

## Lists and nested results

One-dimensional zero-based arrays, `List<T>`, `IList<T>`, `IReadOnlyList<T>`, `ICollection<T>`, `IReadOnlyCollection<T>` and `IEnumerable<T>` map to lists. Concrete results with one supported enumerable element type can also become lists. A list argument cannot stand in for every concrete collection class.

```fsharp
import dotnet::System.Linq as Linq
import dotnet::System.Text.RegularExpressions as Rx

let rows = Linq.Enumerable.Chunk [3;1;2] 2
let flat = Linq.Enumerable.SelectMany rows (fun row -> row)
let words = Rx.Regex.Matches "red blue" "[a-z]+" |> List.map (fun m -> m.Value)
(rows, flat, words)
```

`rows` has type `int list list`. The projection recurses through list elements and dictionary values. Nullability applies independently at each level. `string?[]` becomes `string option list` and `string[]?` becomes `string list option`.

Results are eager snapshots. Only enumerate finite results that fit in memory. An ordered LINQ result becomes an ordinary list and loses the state required by `ThenBy`. The snapshot preserves references to class elements.

## Dictionaries

```fsharp
import dotnet::System.Linq as Linq
import dotnet::System.Collections.Generic as Generic

let words = Linq.Enumerable.ToDictionary ["blue"; "red"] String.length
let added = Generic.CollectionExtensions.TryAdd words 5 "green"
let rows = Generic.Dictionary<string,int list> { ["a"] = [1;2] }
(Map.keys words, added, Map.count words, rows["a"])
```

This returns `([3;4], true, 2, Some [1;2])`. `TryAdd` modified its own copy. Use `Map.add` to retain an update. Dictionary constructors also return snapshots. `Dictionary`, `IDictionary`, `IReadOnlyDictionary` and returned `ReadOnlyDictionary` values support `string`, `int` and `bool` keys. String keys use ordinal order. Insertion order and custom comparers do not carry over. Duplicate converted keys fail.

A potentially mutating method receives a fresh container. Selected [read-only LINQ calls](../compiler/compiler-optimizations.md#read-only-linq-and-reversal) can avoid copies in compiled programs.

## Enums and flags

```fsharp
import dotnet::System.Text.RegularExpressions as Rx

let mask = Rx.RegexOptions.IgnoreCase ||| Rx.RegexOptions.Multiline
let singleLine = mask.remove Rx.RegexOptions.Multiline
let matched = Rx.Regex.IsMatch "Hello" "^hello$" singleLine
(matched, mask.has Rx.RegexOptions.Multiline)
```

Each enum is a distinct type. Use `Alias.Type.Member` in calls and patterns. Include a catch-all pattern because unnamed values can occur. Enum values do not convert implicitly to integers or other enums.

On `[Flags]` enums, `combine` sets bits, `remove` clears bits, `toggle` flips bits and `has` checks every bit of the mask. A zero mask always passes. The [bitwise operators](../reference/syntax-reference.md#operators) work on the same types. Complement flips all bits of the underlying width, including unnamed bits.

## Matching combined flags

A combination of flag constants matches the **exact bit pattern**. Use a `when` guard with `.has` to accept additional flags.

Save this as `flag-patterns.fss` and run `fscript --permissions Native flag-patterns.fss` with a trusted script and the FScript CLI.

```fsharp
import dotnet::System.Text.RegularExpressions as Rx

let mask = Rx.RegexOptions.IgnoreCase ||| Rx.RegexOptions.Multiline

let describe (options: Rx.RegexOptions) =
    match options with
    | Rx.RegexOptions.IgnoreCase ||| Rx.RegexOptions.Multiline -> "exact"
    | other when other.has mask -> "both plus extras"
    | _ -> "missing a flag"

let extra = mask ||| Rx.RegexOptions.Singleline
(describe mask, describe extra, describe Rx.RegexOptions.IgnoreCase)
```

The result is `("exact", "both plus extras", "missing a flag")`.

- The first case requires exactly `IgnoreCase` and `Multiline`. Combining the members in the opposite order gives the same value.
- The second case also accepts `Singleline` because `.has` checks only the requested bits. The exact case comes first because the guard would accept it too.
- The fallback covers missing flags and any remaining bit combinations.

Use `|||`, `&&&`, `^^^`, `~` and parentheses with qualified constants from one `[Flags]` enum. Complement uses the enum's underlying width. FScript resolves the members and folds the expression to one enum literal before matching. The value need not have a declared name.

A single ordinary enum member still works as a pattern. Combining ordinary enum members, mixing types or using a variable or method call as an operand is an error. To match a computed mask exactly, use `| other when other = mask -> ...`. See [constant patterns](../language/pattern-matching.md#constant-expressions-in-patterns).
