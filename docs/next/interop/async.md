---
id: async
title: Callbacks, HTTP and tasks
slug: /interop/async
---

Choose a synchronous callback when .NET needs to run a function while the call is active. For a method that returns a task, use the FScript [Task module](../stdlib/task.md).

## Synchronous callbacks

```fsharp
import dotnet::System.Linq as Linq
import dotnet::System.Text.RegularExpressions as Rx

let factor = 2
let doubled = Linq.Enumerable.Select [1;2;3] (fun n -> n * factor)
let labels = Linq.Enumerable.Select doubled (fun n i -> $"{i}. {n}")
let text = Rx.Regex.Replace "Hello 42" "[0-9]+" (fun m -> $"[{m.Value}]")
(labels, text)
```

This returns `(["0. 2";"1. 4";"2. 6"], "Hello [42]")`. The second lambda has two parameters, selecting the indexed overload. The regex callback receives a match object.

| CLR parameter | Function shape |
| --- | --- |
| `Func<T,R>` | `T -> R` |
| `Func<T,U,R>` | `T -> U -> R` |
| `Action<T>` | `T -> unit` |
| `Predicate<T>` | `T -> bool` |
| `Comparison<T>` | `T -> T -> int` |

Use `()` for a parameterless delegate. Type annotations can disambiguate overloads. A callback runs on the calling thread during the CLR call, including enumeration of the result. It can capture values. A failure stops the call.

The supported callback sites are eligible methods on `Enumerable` and `Array`, plus `Regex.Replace`, `AggregateException.Handle` and `SpinWait.SpinUntil`. Events, escaped delegates, deferred callbacks, invocation from another thread and async delegates are unsupported. Passing a list to `Array.Sort` changes only the CLR copy.

## Awaiting results

Run the following offline example with `fscript --permissions Native,Threading content.fss`.

```fsharp
import dotnet::System.Net.Http as Http

let content = Http.StringContent "hello"
let pending = content.ReadAsStringAsync()
let text = Task.await pending
content.Dispose()
text
```

The result is `"hello"`. Calling the method starts the operation. `Task` becomes `unit task`, and `Task<T>` becomes a task of the projected result, including lists and options. Two calls started before `Task.awaitAll [first; second]` can overlap. Results follow input order. There is no need to wrap these calls in `Task.spawn`.

An omitted optional cancellation token receives `CancellationToken.None`. Supplying tokens, taking tasks as inputs, nested tasks, `ValueTask`, asynchronous streams and async methods with `out` parameters are unsupported. Starting the call can fail immediately. Faults, cancellation and result conversion errors propagate through the task. Ignoring the result does not suppress failures.

## HTTP lifetimes

The following function definitions send no requests until called. Direct .NET HTTP calls use the process's network access under `Native`. Use the [HTTP module](../stdlib/http.md) when you need the standard library's permission checks.

```fsharp
import dotnet::System.Net.Http as Http
import dotnet::System.IO as IO

let readSync (client: Http.HttpClient) (url: string) =
    let request = Http.HttpRequestMessage Http.HttpMethod.Get url
    let response = client.Send request
    let reader = IO.StreamReader (response.Content.ReadAsStream())
    let result = (response.IsSuccessStatusCode, reader.ReadToEnd())
    reader.Dispose()
    response.Dispose()
    request.Dispose()
    result

let readAsync (client: Http.HttpClient) (url: string) =
    let response = client.GetAsync url |> Task.await
    let body = response.Content.ReadAsStringAsync() |> Task.await
    let result = (response.IsSuccessStatusCode, body)
    response.Dispose()
    result

()
```

The caller owns the client and can reuse it across requests. Each function owns its response. `readSync` blocks the executing thread. `readAsync` awaits both operations before returning a pair. It reads the body before [disposing the response](../language/resources.md). To let the caller await later, the caller must also control the lifetime of every resource the operation needs.
