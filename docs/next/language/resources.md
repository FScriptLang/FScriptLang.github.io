---
id: resources
title: Managing resources
slug: /language/resources
---

A `let` binding gives a resource a name. The owner decides when to close it. When you create a disposable .NET object, call `Dispose()` after the last operation that needs it. If a function returns the open object, document that its caller owns it.

## Read the result before closing

Save this as `read.fss` and run `fscript --permissions Native read.fss` with a trusted [direct .NET import](../interop/overview.md).

```fsharp
import dotnet::System.IO as IO

let firstLine (text: string) =
    let reader = IO.StringReader text
    let line = reader.ReadLine()
    reader.Dispose()
    line

(firstLine "red\nblue", firstLine "")
```

This returns `(Some "red", None)`. Both results are independent of the reader. A JSON element backed by a document still needs its document, so extract the data before closing the document.

## Share a pattern with a function

If several operations need the same setup and cleanup, pass the work as a function. The helper owns the reader. The callback borrows it for the duration of the call.

```fsharp
import dotnet::System.IO as IO

let withReader (text: string) action =
    let reader = IO.StringReader text
    let result = action reader
    reader.Dispose()
    result

withReader "red\nblue" (fun (reader: IO.StringReader) -> reader.ReadLine())
```

This returns `Some "red"`. Keep dependent work inside the callback, including any [awaits](../interop/async.md). Returning a closure that reads from `reader` would leave it pointing at a closed object.

## Control the lifetime explicitly

```fsharp
import dotnet::System.IO as IO

let stream = IO.MemoryStream()
let alias = stream
let before = alias.CanRead
stream.Dispose()
(before, alias.CanRead)
```

This returns `(true, false)`. Both names refer to the same object. Assigning another name, copying a containing record or passing the object to a function does not give it a separate lifetime.

## Know who closes what

- Check whether a wrapper owns the underlying resource. For example, disposing a default `StreamWriter` flushes the buffer and closes its stream.
- When a .NET class implements `IDisposable` explicitly, `stream.Dispose()` still works. To select the interface directly, import `System` as `Bcl` and call `Bcl.IDisposable.Dispose stream`. See [interface members](../interop/objects.md#explicit-interface-members).
- FScript does not track ownership or prevent repeated disposal. Async-only disposal is unsupported.
- Execution stops on failure. A later `Dispose()` call may never run, even inside a helper. Keep ownership in the host or an [FFI function](../advanced/extending-fscript.md) when cleanup must run on failure.
