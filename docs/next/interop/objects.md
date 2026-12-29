---
id: objects
title: Objects, properties and indexers
slug: /interop/objects
---

Call a constructor through its qualified type name. Read a property without parentheses and call a parameterless method with `()`. Use the same qualified name for annotations.

```fsharp
import dotnet::System as Bcl

let describe (uri: Bcl.Uri) = (uri.Host, uri.AbsolutePath)
let page = Bcl.Uri "https://example.com/manual"
let date = Bcl.DateTime 2026 12 25
let addDays = date.AddDays
(describe page, (addDays 1.0).Day)
```

A bound method such as `addDays` captures its receiver once. A property expression runs each time it is evaluated. A getter can throw or perform work. Imported objects display as opaque type names. Compare selected properties or call a supported typed `Equals` method. A record with matching fields cannot substitute for a CLR object.

## Primitive receivers

Import `System` in the file to enable CLR members on `string`, `int`, `float` and `bool`. They correspond to `String`, `Int64`, `Double` and `Boolean`. Importing only `System.IO` or `System.Linq` does not enable them.

```fsharp
import dotnet::System as Bcl

let text = "  red, blue  ".Trim()
let words = text.Split "," (options: Bcl.StringSplitOptions.TrimEntries)
let n = 42
(words, n.ToString "X", text.Length)
```

Visible FScript extensions take priority. Primitive lookup excludes inherited `Object` members, bounded integer receivers and signatures requiring `Char`.

## What with changes

```fsharp
import dotnet::System as Bcl
import dotnet::System.Drawing as Drawing

let builder = Bcl.UriBuilder "https://example.com/"
let alias = builder
let changed = { builder with Port = 8080; Path = "manual" }
let point = Drawing.Point 1 2
let moved = { point with X = 10 }
(alias.Port, changed.Path, point.X, moved.X)
```

| Receiver | Effect of `with` |
| --- | --- |
| [FScript record](../language/type-declarations.md#nested-record-updates) | Copies the updated record path. |
| CLR class | Sets properties on the same instance. All aliases observe the writes. |
| CLR struct | Updates a shallow copy. References stored inside can still be shared. |

The receiver runs once. Each right-hand side runs just before its assignment in source order. A later expression can observe earlier writes through an alias. Earlier writes remain if a later setter fails. Only public writable instance properties qualify. Static, indexed, init-only and read-only assignments are rejected. Struct methods need readonly metadata.

For disposable objects plan [explicit cleanup](../language/resources.md). Avoid sharing mutable objects across tasks without a thread-safety guarantee from the library.

## Closed types and interfaces

```fsharp
import dotnet::System as Bcl
import dotnet::System.Text as Text
import dotnet::System.Globalization as Culture

let label: Bcl.Lazy<string> = Bcl.Lazy<string> "scores"
let pair = Bcl.Tuple<string,int> label.Value 42
let encoding: Text.Encoding = Text.Encoding.UTF8
let provider = Culture.CultureInfo.InvariantCulture
let date = Bcl.DateTime.ParseExact "20261225" (provider: provider) (format: "yyyyMMdd")
(pair.Item1, pair.Item2, encoding.GetBytes "A", date.Year)
```

Give a generic class or interface all its type arguments. Arguments can be supported scalar types, nominal imports, closed generic references, lists and maps. The CLR constraints must hold. A plain `T` keeps the chosen type. A nullable result can introduce an option. Collection projection takes priority over live collection objects.

An interface or abstract class can be the declared type of a result. Its members dispatch to the implementation. Construct a concrete class or use a factory such as `Encoding.UTF8`. In the example, `CultureInfo` satisfies `IFormatProvider` at the imported call. This preserves object identity. FScript function parameters and annotations still require exact types. There is no general downcast or implicit boxing.

## Explicit interface members

A library can expose a member only through a public interface. FScript discovers supported methods, properties and indexers on the concrete object, including these explicit implementations. A visible FScript extension takes priority, followed by applicable public members on the concrete type.

If two interfaces offer the same call, the error lists their names. Select the contract directly by putting the receiver first. For example, the following call selects `IDisposable` even if a script defines a `Dispose` extension.

```fsharp
import dotnet::System as Bcl
import dotnet::System.IO as IO

let stream = IO.MemoryStream()
Bcl.IDisposable.Dispose stream
stream.CanRead  // false
```

For a method with inputs, pass them after the receiver, as in `Lib.IPrinter.Print printer "hello"`. This also works for reading a property with `Lib.IPrinter.Name printer`. For indexers use brackets on a receiver of the intended interface type.

## Reading an indexer

```fsharp
import dotnet::System.Text.Json as Json

let document = Json.JsonDocument.Parse "{\"scores\":[41,42]}"
let scores = document.RootElement.GetProperty "scores"
let score = scores[1].GetInt32()
document.Dispose()
score
```

This returns `42`. `GetProperty` finds the array by name. The integer index then selects a public, single-argument getter on its default indexed property. The getter determines the result type. Both a missing JSON property and an out-of-range position cause the script to fail. [FScript list and map lookups](../language/collections.md) still return options. Index assignment, multiple keys in a single bracket and explicit accessor calls are unsupported.
