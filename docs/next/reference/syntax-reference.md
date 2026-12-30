---
id: syntax-reference
title: Syntax and Operators
slug: /reference/syntax
---

This page indexes the script syntax. Start with the [Language Tour](../learn/language-tour) for a walkthrough. The [native types reference](./native-types-reference.md) covers data representations and the [signature index](./stdlib-reference.md) covers functions.

## Program forms

| Form | Purpose |
| --- | --- |
| `import dotnet::System as Bcl` | Import a [.NET namespace](../interop/overview.md) |
| `import nuget::NodaTime as Time` | Import from a [NuGet library](../interop/packages.md) |
| `import "file.fss" as Alias` | Import before all executable/type code; use `Alias.member` |
| `type byte = 0..255` | Declare a distinct [bounded integer](../language/type-declarations#bounded-integers) with inclusive bounds |
| `let private x = 42` | Limit [visibility](../language/visibility) to this file. For recursion use `let rec private`. |
| `type private State = Active` | Hide the type and all union cases from imports. |
| `type Person = { Name: string; private Age: int }` | Allow importers to read and update `Name`. Only this file can construct a `Person` or access `Age`. |
| `type Name = { Field: int }` | Declare an ordinary record |
| `type Choice = \| First \| Second of string` | Declare union cases |
| `type Box<'a> = { Value: 'a }` | Declare a generic record |
| `type Outcome<'a, 'err> = \| Found of 'a \| Failed of 'err` | Declare a generic union |
| `type rec Name = ...` | Permit self-references in a record or union declaration |
| `let name: Type = expr` | Check a top-level or local value against its annotation |
| `reader.Dispose()` | [Release a resource](../language/resources.md) after its last use |
| `let add x (step: int = 1) = x + step` | Declare an optional parameter |
| `scale 3 4 (factor: 5) (offset: 10)` | Give each [named argument](../language/functions.md#named-and-optional-arguments) its own parentheses |
| `let name = expr` | Bind an immutable value |
| `let f x y = expr` | Declare a curried function |
| `let inMetres (Distance x) = x` | Bind the payload of a [single-case union](../language/type-declarations#single-case-union-parameters) in a function or lambda |
| `let identity<'a> (x: 'a) : 'a = x` | Declare a function with an explicit type parameter |
| `type rec Expr = ...` followed by `and Invocation = ...` | Declare [mutually recursive types](../language/type-declarations#mutually-recursive-types) |
| `let rec f x = ... and g y = ...` | Declare mutually recursive functions |
| `[<export>] let name = expr` | Expose a top-level binding to embedding hosts |
| `expr` | Evaluate a top-level expression |

`[<export>]` marks top-level let declarations. `[<export(staticData)>]` also attaches typed static metadata: literals, unit, lists, tuples, records, options, and union constructors. Metadata cannot contain executable expressions. Recursive groups export every member. `export` remains an ordinary identifier outside attributes.

Imports use explicit aliases. Declare records and unions at the top level. For type parameters and recursive types, see [Type Declarations](../language/type-declarations).

## Expressions

| Form | Purpose |
| --- | --- |
| `42`, `3.14`, `true`, `"text"`, `()` | Integer, float, boolean, string, unit |
| `f x y` | Apply arguments from left to right: `(f x) y` |
| `identity<int> 42` | Apply a function with explicit type arguments |
| `fun x -> expr`, `fun () -> expr` | Anonymous function |
| `if condition then a elif other then b else c` | Select a branch; branch types must agree |
| `for item in values do body` | Iterate a list for effects; produces unit |
| `match value with \| pattern when guard -> body` | Choose the first matching case with a true guard |
| `raise "message"` | Stop evaluation with an error |
| `typeof Name` | Produce a runtime token for a known declared type |
| `nameof binding` | Produce the name of an existing binding as a string |
| `$"hello {expression}"` | Interpolate evaluated expressions; `{{` and `}}` produce literal braces |

A block contains local bindings and expressions and takes its value from the final expression. Local `let` bindings use indentation rather than `let ... in`. A unit parameter is an actual argument: call `ping ()`, not `ping`.

The type checker rejects non-exhaustive matches. Use an unguarded wildcard or variable to cover values left over after the other cases. FScript has no script exception handler. Use options or domain unions for recoverable outcomes.

See [Type tokens](./native-types-reference.md#type-tokens) for how scripts use values produced by `typeof`.

### Getting a binding name with `nameof`

`nameof binding` returns the binding’s name as a string. The type checker verifies that the binding exists. For a function binding, the result is its name.

```fsharp
let double n = n * 2
nameof double // "double"
```

## Operators

Precedence is listed from highest to lowest. Parentheses override it. Field access/indexing and function application bind more tightly than these binary operators. Binary operators at the same precedence associate left to right.

| Precedence | Operators | Operands and result |
| --- | --- | --- |
| 11 | `~` | Bitwise complement |
| 10 | `*`, `/`, `%` | Numeric multiplication/division; `%` requires integers |
| 9 | `+`, `-` | Numeric addition/subtraction |
| 8 | `&&&` | Bitwise AND |
| 7 | `^^^` | Bitwise XOR |
| 6 | `\|\|\|` | Bitwise OR |
| 5 | `@` | Concatenate two lists of the same element type |
| 4 | `::` | Prepend one element to a list |
| 3 | `=`, `<`, `>`, `<=`, `>=` | Equality; ordered comparisons require matching numeric types |
| 2 | `&&` | Boolean conjunction |
| 1 | `\|\|` | Boolean disjunction |
| 0 | `\|>` | `value \|> f` applies `f value` |

Boolean `&&` and `||` short-circuit. Binary bitwise operators evaluate both operands from left to right. For multiple list prepends, write `first :: (second :: rest)` to make the grouping explicit.

### Bitwise operations

```fsharp
let clear (value: bitwise) mask = value &&& ~mask
let read = 1
let write = 2
let both = read ||| write
(both &&& write = write, clear both write, both ^^^ read)
```

This returns `(true, 1, 2)`. Both inputs must share one type, either `int` or the same [.NET flags enum](../interop/types.md#enums-and-flags). The `bitwise` constraint excludes bounded integers, ordinary enums, floats and Booleans. Combining `numeric` and `bitwise` on a variable selects `int`. Prefix `~` includes member and index access. Write `~(f x)` to complement a function result.

### Arithmetic

`*`, `/` and `%` bind more tightly than `+` and `-`. For example, `2 + 3 * 4` gives `14`, while `(2 + 3) * 4` gives `20`. Both operands must have the same numeric type. The result keeps that type. Use [`Int.toFloat`](../stdlib/int#inttofloat) to mix values explicitly. Both `1 + 2.0` and `"a" + "b"` are type errors.

| Operator | Operation | Example | Result |
| --- | --- | --- | --- |
| `+` | Addition | `4 + 3` | `7` |
| `-` | Subtraction | `4 - 7` | `-3` |
| `*` | Multiplication | `4 * 3` | `12` |
| `/` | Integer division truncates toward zero | `-17 / 5` | `-3` |
| `/` | Floating-point division | `17.0 / 5.0` | `3.4` |
| `%` | Integer remainder | `-17 % 5` | `-2` |

A nonzero remainder has the dividend’s sign. Use [`Int.mod`](../stdlib/int#intmod) when you need both results.

```fsharp
let remainder = 17 % 5    // 2
let (q, r) = Int.mod 17 5 // q = 3, r = 2
```

Integer division by zero fails at runtime. See [bounded arithmetic](../language/type-declarations#checked-arithmetic) for range checks.

### Comparisons

Every comparison returns `bool`. Equality (`=`) compares values of the same type. Ordering requires two values of the same numeric type.

| Operator | Meaning | Example | Result |
| --- | --- | --- | --- |
| `=` | Equal | `"a" = "b"` | `false` |
| `<` | Less than | `2 < 3` | `true` |
| `<=` | Less than or equal | `3.0 <= 3.0` | `true` |
| `>` | Greater than | `2 > 3` | `false` |
| `>=` | Greater than or equal | `2 >= 2` | `true` |

`1 = true`, `2 < 3.0` and `"a" >= "b"` are type errors. Express inequality with `if left = right then false else true`. FScript has no built-in `not` function and does not accept `==`, `!=` or `<>`.

Equality recursively compares data values (including lists, tuples, options, records, maps, and union payloads). Host-managed values compare visible fields within the same host type, excluding private payloads. Function and task values do not have useful structural equality. `List.distinct` follows data equality; `List.contains` currently supports scalar membership only.

## Integer literals

```fsharp
let mask = $FF_FF      // 65535
let money = 1_000_000  // 1000000
```

Write decimal digits or prefix hexadecimal digits with `$`. Hexadecimal letters can use either case. One underscore may separate any two digits, so `12_34_56` and `$ff_ff` are valid. Invalid forms include `1__000`, `1000_` and `$_FFFF`. Floats such as `3.14` cannot contain separators. The prefix `$"` still starts an interpolated string.

Both bases cover `-$8000000000000000` through `$7FFFFFFFFFFFFFFF` inclusive. Negative integers need an explicit minus sign. Both `$8000000000000000` and `$FFFFFFFFFFFFFFFF` overflow. To negate a variable, write `0 - value`.

## Literals and access

| Form | Meaning |
| --- | --- |
| `[a; b]`, `[]` | List literal |
| `[first..last]` | Inclusive integer range, ascending or descending by one |
| `(a, b)` | Tuple |
| `Some value`, `None` | Option cases |
| `{ Field = value }` | Ordinary record literal |
| `{\| Field = value \|}` | Structural record literal |
| `{ person with Address.City = "Paris" }` | [Copy a nested record path](../language/type-declarations.md#nested-record-updates) |
| `{ builder with Port = 8080 }` | [Update a CLR property](../interop/objects.md#what-with-changes) on a class instance or struct copy |
| `{ record with Field = value }` | Replace existing fields with compatible values |
| `{\| record with Field = value; Added = other \|}` | Update/add structural fields; existing field types must agree |
| `{ [key] = value; ..baseMap }`, `{}` | Map literal/spread; empty braces mean an empty map |
| `value.Field` | Read a visible record field |
| `values[indexOrKey]` | Optional list/map lookup or [CLR indexer](../interop/objects.md#reading-an-indexer) with its declared result |
| `Case`, `Case payload` | Declared union constructors |

An ordinary `{ Field = value }` literal must match exactly one declared record field set. Use `{| Field = value |}` for an ad-hoc record without a declaration. Host-managed opaque types must come from the host and reject both update forms. See [Host-Provided Types](../embedding/host-managed-types).

## Patterns and annotations

| Pattern | Meaning |
| --- | --- |
| `_`, `name` | Ignore or bind a value |
| Literal | Match the same literal |
| `21 + 21`, `Some (6 * 7)` | Match a [constant expression](../language/pattern-matching.md#constant-expressions-in-patterns) folded to a literal |
| `Rx.RegexOptions.IgnoreCase \|\|\| Rx.RegexOptions.Multiline` | Match [exactly these flags](../interop/types.md#matching-combined-flags) |
| `()`, `(a, b)` | Match unit or destructure a tuple |
| `[]`, `[a; b]`, `head :: tail` | Match list shape |
| `Some item`, `None` | Match an option |
| `Case`, `Case payload` | Match a union case |
| `{ Field = pattern }` | Match selected visible record fields; extra fields are allowed |
| `{ ["key"] = value; ..rest }` | Match map entries and optionally bind the remaining map |
| `{ [key] = value; ..rest }` | Extract an entry with bound key/value; guards can select it |
| `{\| Field: int \|}` | Structural record-shape pattern |
| `{ Field: int }` | Pattern resolving a declared record type by shape. [Dotted fields](../language/structural-vs-named-annotations.md#nested-declared-shapes) require a unique declaration at each level. |

See [dotted field paths](../language/nested-records.md) for `{ Address.City = city }` in a match and `{| Address.City: string |}` in a structural annotation or type pattern.

Tuple patterns are also supported in nonrecursive `let` bindings: `let (left, right) = pair`. Record destructuring uses `match`; it is not a `let { ... }` form. See [Pattern Matching](../language/pattern-matching) for guards and [map matching](https://github.com/FScriptLang/FScript/blob/main/docs/specs/map-matching-reference.md) for extraction rules.

Annotate parameters as `(value: Type)` and function returns as `let f x : Type = ...`. Annotate a single value as `let bank: 0..15 = 3`. Type forms include scalars, integer ranges, `numeric`, named types, type variables such as `'a`, applied user-defined types such as `Box<int>`, tuples, arrows, and both record annotation forms. Built-in containers use postfix forms such as `int list`, `int option`, `int task`, `int map`, and `string map[int]`. See [Structural vs Named Annotations](../language/structural-vs-named-annotations).

## Text and layout

Use `//` for line comments. Strings support escaped quotes/backslashes and `\n`, `\r`, `\t`. [String interpolation](../language/string-interpolation.md) accepts expressions, including quoted strings, inside placeholders.

Indent block bodies consistently. Align multiline parameters and match cases. For nonempty list, record, and map literals, keep the opening delimiter beside the first item and the closing delimiter beside the last item; standalone delimiter lines are invalid. See [Indentation and Layout](../language/indentation-and-layout) for valid and invalid examples.
