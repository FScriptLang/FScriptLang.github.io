---
id: memory-model
title: Memory Model and Resource Lifetimes
slug: /advanced/memory-model
---

FScript bindings and ordinary data are immutable, but a program can still share
mutable state through `Ref`, imported .NET objects and foreign-function interfaces (FFI). This page
explains what stays alive, what is shared, and what to expect when tasks or .NET
libraries use the same values.

The .NET interpreter and generated .NET/C# programs use .NET memory management.
The browser playground and JavaScript package use the JavaScript runtime instead;
they do not provide the built-in `Ref` or task execution described below. See
[Fable and JavaScript Hosts](../embedding/fable-javascript.md).

## Managed memory and reachability

On .NET, the garbage collector reclaims managed objects when they are no longer
reachable. Leaving a lexical block does not promise immediate reclamation.
A returned closure, a collection, a reference cell, a pending task, or host code
can keep a value reachable after the expression that created it has finished.
Cycles alone do not prevent collection when the whole cycle is unreachable.
See Microsoft's [garbage collection fundamentals](https://learn.microsoft.com/en-us/dotnet/standard/garbage-collection/fundamentals).

FScript has no script-level allocation/free protocol, ownership transfer, or
borrow checker. Passing a value does not consume it. Stack versus heap placement,
boxing, object layout, and allocation counts are implementation details; the
interpreter and compilers can represent the same language value differently.
Do not use CLR wrapper identity or assume that every `let` allocates a new object.

Garbage collection also does not bound memory use. Retained collections, cached
host values, closures, and task results can keep large object graphs alive.
Long-running hosts should manage retained script/session state and apply their
own memory and execution limits. Script permissions do not impose a memory quota.

## Immutable data can contain shared state

In the [booking report](../language/booking-report.md), updating `Buyer.Email` leaves the original request intact. Now imagine reserving seats twice using the counts from two copies of a valid request. Both calls to the [booking provider](./extending-fscript.md) reach the same inventory. Copying a request neither snapshots the provider nor reverses an earlier hold. The lifetime of that state depends on the host that registered the function.

A `let` binding cannot be reassigned. Ordinary records, lists, maps, tuples, and
unions have immutable value semantics: an update produces another value and
leaves the original unchanged. Implementations may share unchanged storage.

This does not make every value reachable through a record deeply immutable.
A record field can hold a `Ref` or a host-managed resource. Copying or updating
the surrounding record preserves that resource unless you explicitly replace it:

```fsharp
type Counter = { Count: Ref<int>; Label: string }
let original = { Count = Ref.create 0; Label = "original" }
let renamed = { original with Label = "renamed" }
Ref.set 1 renamed.Count
(original.Label, Ref.get original.Count, Ref.get renamed.Count)
// ("original", 1, 1)
```

Likewise, putting a resource into a list or passing it to a function does not
request a deep clone. A closure that captures the resource retains access to it;
returning that closure can extend the resource's lifetime.

## Ref is a shared cell

`Ref.create value` creates fresh mutable storage. `Ref.get cell` reads its current
contents; `Ref.set value cell` replaces them. All aliases observe the same cell:

```fsharp
let count = Ref.create 0
let alias = count
let before = Ref.get count
Ref.set 42 alias
(before, Ref.get count)
// (0, 42)
```

The binding `count` stays unchanged; the cell's contents change. A reference keeps
one element type across reads and writes. Separate `Ref.create` calls produce
independent cells, and reference equality compares cell identity. Ref is an
opaque runtime type, not a .NET by-reference parameter (`ref`, `out`, or `byref`),
a raw pointer, or an ownership annotation. Its contents are accessed through the
registered functions rather than a script-visible `Value` field.

`Ref.get` and `Ref.set` provide **no synchronization guarantee**. In particular,
reading, computing, and writing is not an atomic operation:

```fsharp
let count = Ref.create 0
let increment () = Ref.set (Ref.get count + 1) count
let first = Task.spawn increment
let second = Task.spawn increment
Task.awaitAll [first; second] |> ignore
Ref.get count
// Unsafe: two increments are not guaranteed to produce 2.
```

Both workers can read the same old value and overwrite each other's update.
Do not rely on write visibility or ordering while accesses overlap. A delay is
not synchronization, and garbage collection does not make shared mutation safe.
Use a [Mailbox](../stdlib/mailbox.md) to serialize state changes, or a provider API
that implements and documents suitable locking or atomic operations. See the
[Ref reference](../stdlib/ref.md) for availability and signatures.

### Capturing a reference in a closure

Each call to `makeCounter` creates a fresh reference. The returned function keeps it alive. In the .NET CLI, run this script without any additional permissions.

```fsharp
let makeCounter () =
  let n = Ref.create 0
  fun () ->
    Ref.set (Ref.get n + 1) n
    Ref.get n

let next = makeCounter ()
let again = next
let other = makeCounter ()
let first = next ()
let second = again ()
(first, second, other ()) // (1, 2, 1)
```

`again` and `next` call the same closure. On the same thread a later read observes the latest write to that cell. `other` closes over its own cell.

## Tasks share values, not copies

When possible, return a result from each worker and combine the results after waiting. Run this example with `fscript --permissions Threading example.fss`.

```fsharp
let subtotal values = List.fold (fun total n -> total + n) 0 values
let left = Task.spawn (fun () -> subtotal [1; 2])
let right = Task.spawn (fun () -> subtotal [3; 4])
let a = Task.await left
let b = Task.await right
a + b // 10
```

Each worker computes an independent subtotal. The caller adds the two results without sharing a counter.

`Task.spawn` executes a closure concurrently on the .NET thread pool. Captured
values are not isolated snapshots: captured references and opaque host resources
remain shared with the parent and sibling tasks. Immutable data can be read by
multiple tasks, provided its reachable host payloads and callbacks are also safe
to use concurrently. There is no promise that a callback runs on the calling
thread or on a particular worker thread.

`Task.await` waits for that task to finish before the following expression runs.
This gives an explicit ordering point for later access to state used by that
worker, provided no other task or host thread is still accessing it:

```fsharp
let count = Ref.create 0
let worker = Task.spawn (fun () -> Ref.set 42 count)
Task.await worker
Ref.get count
// 42: this read follows the worker's completed write.
```

Awaiting a task does not retroactively make overlapping operations safe, and
awaiting one worker does not wait for every sibling. `whenAny` leaves losing
candidates running. Use `Task.awaitAll` when subsequent code needs every input
operation to have completed.

At top-level evaluator execution, evaluator calls to exported functions, and
generated program `Run` boundaries, the runtime joins tracked work before
returning, including unobserved tasks and asynchronous I/O exposed through the
runtime. Returning from foreground code or ignoring a task does not detach it.
Failures are reported after joining; a nonterminating operation can prevent the
boundary from returning. Tracked tasks and their results may retain captured data
until the scope releases them.

Native exported functions called separately by a .NET host retain host-owned CLR
task lifetimes. Threads and tasks started independently by a provider are also the
provider/host's responsibility. See [Task](../stdlib/task.md) for the exact joining
and failure rules.

For interpreted examples using `Task.*`, grant `Threading`, for example
`fscript --permissions Threading example.fss`. This permission authorizes task
operations; it does not certify thread safety. Optional
[task-sharing analysis](../learn/task-sharing-analysis.md) warns about potentially
shared host state, including refs, but adds no locks and is not a proof of safety.

## Imported .NET objects and disposal

An immutable binding can point to a mutable object. If two names refer to the same CLR class instance, both observe property changes made with `with`. Struct updates copy the value, but references inside the copy still point to the same objects. [Nested record updates](../language/type-declarations.md#nested-record-updates) rebuild the record path and leave unrelated fields shared. A record copy does not isolate a mutable class stored inside it.

[Projected lists and maps](../interop/types.md) are snapshots. A snapshot of object references still shares the objects. FScript adds no synchronization to a shared CLR instance. Finish any tasks using it before leaving its [`use` scope](../language/resources.md). Disposal releases resources independently of garbage collection. Other aliases can still refer to the disposed instance.

## FFI values and their .NET payloads

FFI is an explicit typed bridge, not unrestricted access to arbitrary CLR objects
or methods. Providers declare functions and projected types. The conversion
contract determines whether a value is copied as data or retains a host payload:

| Value crossing the bridge | Lifetime and sharing expectations |
| --- | --- |
| Ordinary projected records and containers | Converted as data. In the typed interpreter bridge, visible arrays and containers become snapshots; later CLR mutations do not update those snapshots. |
| Opaque host-managed values | Carry a visible field snapshot and a retained hidden payload. Passing the whole value preserves access to that payload; it does not clone the underlying resource. |
| A container with opaque elements | The container conversion does not clone the elements' hidden resources. |
| SDK task and callback handles | Authenticated runtime handles with origin and active-evaluation restrictions; keeping the wrapper alive does not extend its authority. |

An opaque value's visible fields can remain unchanged while its hidden resource
changes. Re-wrap it to publish a new snapshot. Equality is also type-dependent:
ordinary non-generic host-managed values compare visible fields, while generic
opaque values such as `Ref` compare payload identity. Equality is not a general
test for whether two handles own the same external resource. See
[Host-Provided Types](../embedding/host-managed-types.md).

A .NET object remaining reachable does not guarantee that its file, socket,
window, or native buffer is still usable. The provider must document ownership,
explicit close/dispose operations, behavior after closing, and whether handles
may be shared across tasks or used only on a particular thread. Ordinary `let` bindings schedule no disposal. For opaque handles, call the
provider's cleanup API or keep ownership in the host. Scoped [`use`](../language/resources.md)
requires a directly imported disposable CLR object.
The .NET guidance on [unmanaged resource cleanup](https://learn.microsoft.com/en-us/dotnet/standard/garbage-collection/unmanaged)
explains why garbage collection alone is insufficient. Native allocation,
pinning, and pointer validity remain the provider's responsibility.

For SDK 3 asynchronous libraries, `ExposeAsync` wraps a platform
`Task<ScriptValue>` in a tracked script task without scheduling a worker.
Invocation contexts expire when the extern handler returns. Async continuations
should retain operation data and the supplied cancellation token, rather than
retain the context or call `context.Apply` after returning. Keeping a callback
handle in a field does not make it valid in a later evaluation. See
[Create Async Libraries](../embedding/async-libraries.md) and
[Register Externs](../embedding/register-externs.md).

A provider's purity declaration, thread-safety contract, and permission
requirements describe different properties. None automatically supplies the
others or changes the resource's lifetime. Native providers execute trusted
.NET/native code inside the host process; script permissions do not provide
process isolation. See [Permissions and Safety](./permissions-and-safety.md).
