---
id: string-interpolation
title: String Interpolation
slug: /language/string-interpolation
---

Use an interpolated string to combine text and calculated values. Put `$` immediately before the opening quote and wrap each expression in braces.

```fsharp
let seats = 12
let price = 19
$"{seats} seats at {price} each cost {seats * price}."
```

The result is `"12 seats at 19 each cost 228."`. The interpreter displays the surrounding quotes because the result is a string. The quotes are not part of the message.

## What goes inside the braces?

Each placeholder contains one FScript expression. It can read a binding, call a function or choose a value with `if`. The type checker checks the expression just as it would outside the string.

```fsharp
let seats = 12
let quote n = if n >= 10 then n * 19 else n * 29
$"Plan: {if seats >= 10 then "team" else "standard"}. Total: {quote seats}."
```

This produces `"Plan: team. Total: 228."`. Inside the braces, `"team"` and `"standard"` are ordinary string literals. Their quotes need no escaping. If a calculation makes the line hard to read, give it a name with `let` first.

Placeholders run from left to right when the string is built.

## Literal braces and quotes

Double a brace to include it in the text. In the text outside a placeholder, use `\"` for a double quote and `\\` for a backslash.

```fsharp
let name = "report.csv"
$"Replace {{name}} with \"{name}\"."
```

The doubled braces preserve the literal placeholder. The escaped quotes surround the file name.

```text
Replace {name} with "report.csv".
```

The single braces evaluate `name` and insert its value. You can also use `\n` for a line break and `\t` for a tab. In a plain string such as `"Hello {name}"` the braces are already literal.

## Formatting a collection

Interpolation inserts a string's contents directly and uses a display representation for other values. Use [`String.concat`](../stdlib/string.md) to choose the separator for a list of strings.

```fsharp
let files = ["input.csv"; "report.csv"; "errors.log"]
let listing = String.concat ", " files
$"Files ({List.length files}): {listing}"
```

The result is `"Files (3): input.csv, report.csv, errors.log"`. To print a message from a script, pass it to [`Console.writeLine`](../stdlib/console.md) and grant `IO` in the interpreter. Constructing the string itself needs no permissions.

## Common mistakes

| Symptom | What to check |
| --- | --- |
| The output still says `{name}` | Put `$` before the opening quote and use single braces for a placeholder. |
| An empty placeholder fails to parse | Write `{{}}` for literal braces or put an expression between them. |
| `{price:F2}` fails to parse | FScript expects an expression. .NET format specifiers are unsupported. |
| `"Hello " + name` fails to type-check | `+` is numeric. Use `$"Hello {name}"`. |

Continue with [Functions](./functions.md).
