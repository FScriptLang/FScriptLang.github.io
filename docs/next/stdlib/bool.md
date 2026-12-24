---
id: stdlib-bool
title: Bool
slug: /stdlib/bool
---

A `bool` has two values, `true` and `false`. [Comparisons](../reference/syntax#comparisons) return a Boolean.

All members require [no host permissions](../embedding/host-permissions).

## Parsing and formatting

### `Bool.tryParse`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Bool.tryParse : string -> bool option
```

Parses `true` or `false` without regard to case. Invalid text returns `None`.

```fsharp
Bool.tryParse "true" // Some true
```

### `Bool.toString`

<a className="permission-tag permission-tag--none" href="../embedding/host-permissions#none" title="None permission definition">None</a>

```fsharp
Bool.toString : bool -> string
```

Formats a boolean as lowercase text.

```fsharp
Bool.toString true // "true"
```
