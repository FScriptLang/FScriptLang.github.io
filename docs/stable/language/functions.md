---
id: functions
title: Functions
slug: /language/functions
---

Functions are values: pass them to other functions, return them, or bind them to a name. Curried functions take one argument at a time, which makes partial application and pipelines useful.

## Declaring functions

```fsharp
let add x y = x + y
let result = add 2 3
```

`add 2 3` means `(add 2) 3`, not a tuple argument. Arithmetic infers a shared `numeric` type; one call uses integers or floats consistently.

Zero-argument functions use `()` as their parameter and call syntax:

```fsharp
let ping () = "pong"
let message = ping ()
```

## Named and optional arguments

Keep required arguments first. Give each optional parameter a type and a constant default on a named `let` function.

```fsharp
let scale x y (factor: int = 2) (offset: int = 0) = x * y * factor + offset
let timesThree = scale 3
let standard = timesThree 4
let custom = scale 3 4 (factor: 5) (offset: 10)
let answer (value: int = 42) = value
(standard, custom, answer(), answer (value: 7))
```

The result is `(24, 70, 42, 7)`. In the declaration, `(factor: int = 2)` gives the parameter a type and a default. In the call, `(factor: 5) (offset: 10)` supplies values for those parameters. Both `scale 3 4 (offset: 10) (factor: 5)` and `custom` evaluate to `70`.

Only required parameters participate in currying. Once you supply them, any omitted optional parameters take their defaults. When all parameters are optional, `()` uses their defaults. An optional `int` parameter is still an `int` inside the function. Use `int option` when absence is part of the data.

Put positional arguments first. Give each named argument its own parentheses. Write them on one line or [indent them under the function](indentation-and-layout.md#multiline-named-arguments).

A pipe supplies the next positional argument. In the example below, `3` supplies `x` and the piped `4` supplies `y`. The input evaluates first, then the explicit arguments run in written order.

```fsharp
let result = 4 |> scale 3 (factor: 5) (offset: 10)  // 70
```

- You can also name required arguments, as in `scale (y: 4) (x: 3)`. Supply every required argument exactly once.
- Names are case-sensitive. Values run once in written order. Optional overrides must be named. A named call must be complete, so `scale 3 (factor: 5)` is missing `y`.
- Names belong to a declaration. A function value passed through another function, or a partial application like `timesThree`, has only its ordinary arrow type.
- Defaults are checked at declaration. Supported constants include numeric, Boolean and string literals, unit, `None` and imported enum constants.

`f (x, y)` passes one tuple. `f (x = 42)` passes the result of a comparison. The ambiguous `f(x = 42)` is rejected. Write `f (x: 42)` for a named argument. See [CLR overload resolution](../interop/calls.md) for imported calls.

## Extension functions

Use `this` on the first parameter of a top-level function to call it through a value. A single-case union pattern gives you the payload. A typed receiver gives you the whole value.

```fsharp
type Distance = Distance of float
let double (this Distance x) = Distance (x * 2.0)
let scale (this Distance x) factor = Distance (x * factor)
let triple (this d: Distance) = d.scale 3.0

let d = Distance 1.0
let result = d.double().triple() // Distance 6.0
let times = d.scale
let longer = times 4.0           // Distance 4.0
```

Call receiver-only extensions with `()`. When more parameters remain, selecting the member gives you an ordinary function with the receiver already supplied. The extension itself is available only through dot notation.

Define extensions before using them. A direct import makes public extensions available under their member names. Use `let private` to keep one in its file. A local extension can override an imported one for later calls. Two imports that supply different extensions of the same name for the same type conflict, as do two such declarations in one file. An ordinary local function cannot hide a member.

A visible FScript extension also takes priority over an imported CLR member of the same name. The inferred receiver type matters. Add an annotation if the compiler cannot identify that type. See [primitive receivers](../interop/objects.md#primitive-receivers).

### How functions and members are resolved

| Expression | Where FScript looks |
| --- | --- |
| `f x` | The ordinary binding named `f` in scope. Extensions are available only after a dot. |
| `Tools.f x` | A public function in the script imported as `Tools`. |
| `value.f x` | Members of the inferred receiver type. If a record field and an extension share that name, the selection is ambiguous. |
| `Bcl.Math.Abs x` | Public static overloads of `System.Math.Abs` when `System` was imported as `Bcl`. |

For an FScript extension, the receiver type and name select the function. Later arguments cannot disambiguate it. For [imported .NET overloads](../interop/calls.md), both the argument types and the expected result can guide the choice. See [an extension overriding `Trim`](../interop/calls.md#when-an-extension-shares-a-clr-name).

### Specializing an extension for a generic type

You can give `Box<int>` its own version of a member shared by all boxes.
Once both declarations are visible, their order makes no difference.

```fsharp
type Box<'item> = Box of 'item

let kind (this x: Box<int>) = "int"
let kind (this x: Box<'a>) = "generic"

let describe (x: Box<'a>) = x.kind()
let a = Box 42
let b = Box "hello"

let direct = a.kind()   // "int"
let other = b.kind()    // "generic"
let viaBox = describe a // "generic"
```

The compiler checks the receiver's type at each dot. For `a.kind()`, it finds
an exact match for `Box<int>`. For `b.kind()`, it falls back to the generic
member. Inside `describe`, the compiler sees `Box<'a>` and chooses the generic
member there. Passing `a` later keeps that choice.

## Generic functions

Use a named type variable such as `'item` in an annotation. Repeating the name within a function means the types must agree.

```fsharp
let first (items: 'item list) : 'item option = List.tryHead items

let pair<'left, 'right> (left: 'left) (right: 'right) = (left, right)
let inferred = pair 42 "answer"
let explicit = pair<int, string> 42 "answer"
```

The order in `<'left, 'right>` determines the order of explicit type arguments. At a call, put the opening angle bracket immediately after the function name. Declared type parameters are unconstrained, so the function body must work for any type supplied in their place.

## Anonymous functions

```fsharp
let inc = fun x -> x + 1
```

Anonymous functions can also use a unit parameter:

```fsharp
let getAnswer = fun () -> 42
let answer = getAnswer ()
```

## Partial application

```fsharp
let add10 = add 10
let twelve = add10 2
```

## Recursive functions

```fsharp
let rec fib n =
  if n <= 1 then n
  else fib (n - 1) + fib (n - 2)
```

## Pipeline style

```fsharp
let text =
  "fscript"
  |> fun s -> String.toUpper s
  |> fun s -> $"{s}!"
```

## Closures

A function captures the bindings it uses from its surrounding scope:

```fsharp
let makeAdder amount = fun value -> value + amount
let addFive = makeAdder 5
let answer = addFive 37
```

## Mutual recursion

Use `and` to keep mutually recursive functions in one group:

```fsharp
let rec isEven n =
  if n = 0 then true else isOdd (n - 1)
and isOdd n =
  if n = 0 then false else isEven (n - 1)

let even = isEven 4
```

## Explicit contracts

Annotate a parameter inside parentheses and the return type after the last parameter.

```fsharp
let label (count: int) : string = $"count={count}"
```

You can also annotate [value bindings](./values-and-bindings#value-annotations), as in `let count: int = 3`. See [Type System](./type-system) for generalization and numeric constraints.

Next: [Indentation and Layout](./indentation-and-layout).
