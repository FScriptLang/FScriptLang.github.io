---
id: stdlib-float
title: Float
slug: /stdlib/float
---

FScript uses IEEE 754 double precision. For a square root, use [`Float.sqrt`](#floatsqrt). Trigonometric functions use radians. The last bits of transcendental results can vary across platforms.

All members require [no host permissions](../embedding/host-permissions).

## Parsing and formatting

### `Float.tryParse`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.tryParse : string -> float option
```

Parses an invariant floating-point string. Invalid text returns `None`.

```fsharp
Float.tryParse "3.14" // Some 3.14
```

### `Float.toString`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.toString : float -> string
```

Formats a float using a round-trippable representation.

```fsharp
Float.toString 3.5 // "3.5"
```

## Conversions

To convert in the other direction, use [`Int.toFloat`](./int#inttofloat).

### `Float.tryToInt`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.tryToInt : float -> int option
```

Truncates toward zero and returns `Some int`. NaN, infinity, or an input outside `[-2^63, 2^63)` returns `None`.

```fsharp
Float.tryToInt (0.0 - 2.9)
// Some -2
```

## Sign and bounds

### `Float.abs`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.abs : float -> float
```

Returns the absolute value, propagating NaN.

```fsharp
Float.abs (0.0 - 3.0)
// 3
```

### `Float.sign`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.sign : float -> int
```

Returns `-1`, `0`, or `1`. NaN raises an error.

```fsharp
Float.sign (0.0 - 3.0)
// -1
```

### `Float.min`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.min : float -> float -> float
```

Returns the smaller value. Either NaN input produces NaN.

```fsharp
Float.min 2.0 3.0
// 2
```

### `Float.max`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.max : float -> float -> float
```

Returns the larger value. Either NaN input produces NaN.

```fsharp
Float.max 2.0 3.0
// 3
```

### `Float.clamp`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.clamp : float -> float -> float -> float
```

Bounds the value inclusively. Reversed or NaN bounds raise an error; a NaN value produces NaN.

```fsharp
Float.clamp 0.0 10.0 20.0
// 10
```

## Rounding

### `Float.floor`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.floor : float -> float
```

Rounds toward negative infinity; the result remains a float.

```fsharp
Float.floor 1.8
// 1
```

### `Float.ceil`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.ceil : float -> float
```

Rounds toward positive infinity; the result remains a float.

```fsharp
Float.ceil 1.2
// 2
```

### `Float.round`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.round : float -> float
```

Rounds to the nearest integer-valued float, with ties to even.

```fsharp
Float.round 2.5
// 2
```

### `Float.truncate`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.truncate : float -> float
```

Discards the fractional part toward zero; the result remains a float.

```fsharp
Float.truncate (0.0 - 1.8)
// -1
```

## Powers, roots and logarithms

### `Float.sqrt`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.sqrt : float -> float
```

Returns the square root. Negative inputs produce NaN.

```fsharp
Float.sqrt 9.0
// 3
```

### `Float.pow`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.pow : float -> float -> float
```

Raises the first argument to the power of the second.

```fsharp
Float.pow 2.0 3.0
// 8
```

### `Float.exp`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.exp : float -> float
```

Returns the natural exponential. Overflow produces positive infinity.

```fsharp
Float.exp 0.0
// 1
```

### `Float.log`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.log : float -> float
```

Returns the natural logarithm. Zero produces negative infinity; negative inputs produce NaN.

```fsharp
Float.log 1.0
// 0
```

### `Float.log10`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.log10 : float -> float
```

Returns the base-10 logarithm. Zero produces negative infinity; negative inputs produce NaN.

```fsharp
Float.log10 100.0
// 2
```

## Trigonometry and constants

### `Float.pi`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.pi : float
```

The double-precision constant π. This is a value, not a function.

```fsharp
Float.pi > 3.0 && Float.pi < 4.0
// true
```

### `Float.sin`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.sin : float -> float
```

Returns the sine of an angle in radians.

```fsharp
Float.sin 0.0
// 0
```

### `Float.cos`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.cos : float -> float
```

Returns the cosine of an angle in radians.

```fsharp
Float.cos 0.0
// 1
```

### `Float.tan`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.tan : float -> float
```

Returns the tangent of an angle in radians.

```fsharp
Float.tan 0.0
// 0
```

### `Float.asin`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.asin : float -> float
```

Returns the inverse sine in radians. Inputs outside `[-1, 1]` produce NaN.

```fsharp
Float.asin 0.0
// 0
```

### `Float.acos`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.acos : float -> float
```

Returns the inverse cosine in radians. Inputs outside `[-1, 1]` produce NaN.

```fsharp
Float.acos 1.0
// 0
```

### `Float.atan`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.atan : float -> float
```

Returns the inverse tangent in radians.

```fsharp
Float.atan 0.0
// 0
```

### `Float.atan2`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.atan2 : float -> float -> float
```

Returns the angle in radians for coordinates `(y, x)`: the first argument is y, the second x.

```fsharp
Float.atan2 0.0 1.0
// 0
```

## Predicates

### `Float.isNaN`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.isNaN : float -> bool
```

Tests for NaN.

```fsharp
Float.isNaN (Float.sqrt (0.0 - 1.0))
// true
```

### `Float.isInfinity`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.isInfinity : float -> bool
```

Tests for either positive or negative infinity.

```fsharp
Float.isInfinity (Float.exp 1000.0)
// true
```

### `Float.isFinite`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Float.isFinite : float -> bool
```

Tests that the value is neither NaN nor infinity.

```fsharp
Float.isFinite 1.0
// true
```
