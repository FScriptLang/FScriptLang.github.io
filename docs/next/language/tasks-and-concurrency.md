---
id: tasks-and-concurrency
title: Tasks and Concurrency
slug: /language/tasks-and-concurrency
---

Use tasks after you are comfortable with functions and your execution mode. Tasks let independent operations run concurrently and let you coordinate their results.

To await [imported .NET APIs](../interop/async.md) in the interpreter, grant both `Native` and `Threading`. Await work that depends on a [scoped resource](./resources.md) before the scope ends.

For interpreted CLI examples, grant `Threading`: `fscript --permissions Threading work.fss`. Examples that also call `Console.writeLine` need `IO,Threading`. An embedded .NET host must expose the task APIs and grant the same capabilities. Compiled programs use OS permissions. See [Permissions and Safety](../advanced/permissions-and-safety.md).

The CLI enables the `Task` functions by default. An embedding host can choose which functions to expose.

## Quote two sessions independently

Save `parallel.fss` beside [prices.fss](../learn/language-tour.md#8-split-a-program-into-modules). The morning and afternoon groups use the same pricing rule. Neither group needs the other’s result.

```fsharp
import "prices.fss" as Prices

let total seats =
    seats |> List.map Prices.quote |> List.fold (fun acc price -> acc + price) 0

let morning = Task.spawn (fun () -> total [12;3])
let afternoon = Task.spawn (fun () -> total [10])
Task.await morning + Task.await afternoon
```

Run `fscript --no-config --permissions Threading parallel.fss`. Both tasks are started before we wait for either. The morning total is `315` and the afternoon total is `190`. Adding them gives `505` whichever finishes first. `--no-config` keeps the [reservation provider](../advanced/extending-fscript.md) out of this run.

These sums are small enough that scheduling work can cost more than doing it directly. The useful question is whether the work can finish in any order. If two people compete for the last seats, the provider’s lock prevents overbooking, but either caller might get the lock first. Process holds in arrival order when that order matters. See [task sharing analysis](../learn/task-sharing-analysis.md) for what a task captures.

## Task type

Task values use the native postfix type form:

```fsharp
'a task
```

Examples:

```fsharp
int task
string list task
```

Tasks are opaque handles. Create concurrent work with `Task.spawn`, completed values with `Task.fromResult`, and timers with `Task.delay`. Compose tasks with `continueWith`, `whenAll`, and `whenAny`; observe results with `await` or `awaitAll`.

## Spawning work

`Task.spawn` schedules a thunk for concurrent execution and returns immediately.

```fsharp
let work =
  Task.spawn (fun () -> 21 * 2)
let answer = Task.await work
```

Signature:

```fsharp
Task.spawn : (unit -> 'a) -> 'a task
```

FScript writes `unit -> 'a` in the type, and `fun () -> ...` is the preferred way to express that thunk.

## Awaiting results

Use `Task.await` to wait for completion and extract the result value.

```fsharp
let work = Task.spawn (fun () -> 21 * 2)
let answer = Task.await work
Console.writeLine $"{answer}"
```

Signature:

```fsharp
Task.await : 'a task -> 'a
```

## Concurrency model

- Spawned thunks run concurrently on the host runtime thread pool.
- Side effects may interleave across tasks and with the main script.
- `Task.await` is the explicit synchronization point for a task result.

## Failure model

FScript errors are fatal. Tasks follow the same rule.

- If a spawned thunk fails, the task has failed.
- `Task.await` on that task fails the script with the same fatal runtime error.
- Before returning, the runtime joins unobserved tasks and collects all fatal failures.

There is no catch/recovery mechanism in FScript today.

## Example

```fsharp
let a = Task.spawn (fun () -> 40 + 2)
let b = Task.spawn (fun () -> 10 * 3)

let result = (Task.await a, Task.await b)
Console.writeLine $"{result}"
```

For a larger example, see [`samples/parallel-quicksort.fss`](https://github.com/FScriptLang/FScript/blob/main/samples/parallel-quicksort.fss).

Continue with [Guided Examples](../examples/guided-examples) to combine these features, or consult the [Stdlib Overview](../stdlib/overview) for available operations.

## Sharing FFI values between tasks

Immutable bindings can refer to mutable host resources. Use `fscript analyze program.fss`
to check potential cross-task instance and function sharing before execution. See
[Checking FFI Task Sharing](../learn/task-sharing-analysis.md) for the warning codes,
ordering examples, and the limits of this optional static check.

## Task composition

Callbacks receive values and return the result of the newly created task:

```fsharp
let delayed = Task.delay 10 |> Task.continueWith (fun () -> 20)
let ready = Task.fromResult 22
let total = [delayed; ready] |> Task.whenAll (List.fold (fun sum value -> sum + value) 0)
Task.await total
// 42
```

`whenAll` and `awaitAll` retain input order and allow empty lists. `whenAny` requires a nonempty list, selects the first completion, and passes that result to its callback. Use a user-defined discriminated union to combine different source result types. Other candidates keep running and are joined by the runtime before execution returns. Await them explicitly when their results are needed. Nested task results require separate awaits to retrieve their values. See the [Task reference](../stdlib/task) for every signature, unit-task examples, failure rules, and lifetime behavior.

For capture lifetimes, shared refs, and .NET resource ownership, see
[Memory Model and Resource Lifetimes](../advanced/memory-model.md).
