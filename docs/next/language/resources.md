---
id: resources
title: Managing resources with use
slug: /language/resources
---

Use `use` when a block owns a disposable .NET object. Choose `let` when cleanup belongs to the caller or when you need to close the object at a particular point. Both bindings are immutable.

## Keep the resource inside the block

Save this as `read.fss` and run `fscript --permissions Native read.fss` with a trusted [direct .NET import](../interop/overview.md).

```fsharp
import dotnet::System.IO as IO

let firstLine (text: string) =
    use reader: IO.StringReader = IO.StringReader text
    reader.ReadLine()

(firstLine "red\nblue", firstLine "")
```

This returns `(Some "red", None)`. Each call creates one reader, evaluates the final expression, saves the result, calls `IDisposable.Dispose()` and then returns the saved result. The string remains valid after disposal.

A local `use` covers the remaining statements of its indented block. End the block with an expression, using `()` for a unit result. A top-level `use` lasts through the file's final expression. Write `use name = expression`, add a type annotation as above, or use `use _ = expression` when only the lifetime matters. The initializer can be an indented block.

## Close dependent resources first

```fsharp
import dotnet::System.IO as IO

let write (data: IO.MemoryStream) =
    use stream = data
    use writer = IO.StreamWriter stream
    writer.Write "ok"
    stream.Length

let data = IO.MemoryStream()
let during = write data
(during, data.CanRead, data.ToArray())
```

This returns `(0, false, [111;107])`. The length was read while the writer still buffered the text. Cleanup runs in reverse order, so the writer flushes before the stream's scheduled disposal. The caller's `data` refers to that same stream. The function took responsibility for closing it.

## Control the lifetime explicitly

```fsharp
import dotnet::System.IO as IO

let stream = IO.MemoryStream()
let alias = stream
let before = alias.CanRead
stream.Dispose()
(before, alias.CanRead)
```

This returns `(true, false)`. A `let` binding schedules no cleanup. Calling `Dispose()` manually inside a `use` scope still leaves the automatic call scheduled. Shadowing the name or defining a `Dispose` extension also leaves the original cleanup in place.

## Lifetime limits

- The static type must implement `IDisposable`. Match an option or await a task first. Objects implementing both disposal interfaces use synchronous disposal. Async-only disposal is unsupported.
- Returning an alias, a closure or a JSON element backed by a document does not keep the resource open. Extract independent values inside the block.
- Await work that depends on the resource before leaving its scope. See [async calls](../interop/async.md).
- Cleanup runs on normal completion. FScript is fail-fast. If acquisition, evaluation or disposal fails, pending cleanup is not guaranteed. Keep ownership in the host when failure-time cleanup is essential.
