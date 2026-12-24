---
id: stdlib-int
title: Int
slug: /stdlib/int
---

Use `int` for signed 64-bit integers. [Integer literals](../reference/syntax#integer-literals) can use hexadecimal digits and separators. String parsing follows its own rules.

All members require [no host permissions](../embedding/host-permissions).

## Parsing and formatting

### `Int.tryParse`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.tryParse : string -> int option
```

Parses decimal integer text. Invalid text returns `None`.

```fsharp
Int.tryParse "42" // Some 42
```

### `Int.toString`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.toString : int -> string
```

Formats an integer using invariant formatting.

```fsharp
Int.toString 42 // "42"
```

## Conversions

`Int.convert` and `Int.tryConvert` require an explicit destination type `T` for a source of type `S`. The source and destination can each be `int`, a named [bounded integer](../language/type-declarations#bounded-integers), or an inline range. You can convert directly between two ranges in one call.

### `Int.convert`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

`Int.convert<T> : S -> T`

`Int.convert<T> value` returns the value as `T`. An out-of-range value raises a runtime error. Use this function when a failed conversion should stop evaluation. Widening to `int` also requires an explicit conversion.

```fsharp
type byte = 0..255
let offset: byte = 42
let index = Int.convert<int> offset
let restored = Int.convert<byte> index // 42
```

### `Int.tryConvert`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

`Int.tryConvert<T> : S -> T option`

`Int.tryConvert<T> value` returns `Some value` when the value fits in `T` and `None` otherwise. Use it to validate input before using it as a bounded integer.

```fsharp
let selectBank n = Int.tryConvert<0..15> n
(selectBank 15, selectBank 16) // (Some 15, None)
```

FScript evaluates the argument first. If `b` is a byte with value 255, `Int.tryConvert<int> (b + 1)` fails during the addition. To compute 256, write `Int.convert<int> b + 1`.

### `Int.toFloat`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.toFloat : int -> float
```

Converts an integer to a float. Values beyond the exact integer range of a double may lose precision.

```fsharp
Int.toFloat 3
// 3
```

## Quotient and remainder

### `Int.mod`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.mod : int -> int -> (int * int)
```

Returns the quotient and remainder together. The quotient truncates toward zero. A nonzero remainder has the dividend’s sign, even when the divisor is negative.

```fsharp
let (q, r) = Int.mod 17 5
(q, r, 17 % 5) // (3, 2, 2)
```

```fsharp
Int.mod (-17) 5 // (-3, -2)
```

A zero divisor raises a runtime error. Dividing `-$8000000000000000` by `-1` also fails because the quotient exceeds the maximum integer. See [Arithmetic](../reference/syntax#arithmetic).

## Sign and magnitude

### `Int.sign`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.sign : int -> int
```

Returns `-1`, `0`, or `1`.

```fsharp
Int.sign (0 - 3)
// -1
```

### `Int.abs`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.abs : int -> int
```

Returns the absolute value. The minimum signed 64-bit integer raises an error because its positive value is out of range.

```fsharp
Int.abs (0 - 3)
// 3
```

## Bounds

### `Int.min`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.min : int -> int -> int
```

Returns the smaller value.

```fsharp
Int.min 2 3
// 2
```

### `Int.max`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.max : int -> int -> int
```

Returns the larger value.

```fsharp
Int.max 2 3
// 3
```

### `Int.clamp`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Int.clamp : int -> int -> int -> int
```

Bounds the value inclusively. Reversed bounds raise an error.

```fsharp
Int.clamp 0 10 20
// 10
```
