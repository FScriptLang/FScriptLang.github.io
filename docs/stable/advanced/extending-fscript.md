---
id: extending-fscript
title: Expose a Host Function through FFI
slug: /advanced/extending-fscript
---

A pricing function can be evaluated repeatedly with the same input and return the same result. A reservation changes what subsequent calls can do. This distinction determines which part of the application should own the state.

A **foreign function interface (FFI)** lets a script call code implemented in another language. In FScript, the host can register a typed function, also called an **extern**, under a name like `Booking.tryHold`. The script sees an ordinary function. Its implementation can use private application state, a database transaction or an API that [direct .NET imports](../interop/limitations.md) cannot express.

When an existing .NET method already provides the right contract, [import it directly](./overview.md). A custom function is useful when several lower-level calls must act as one operation or when the script should work with an application service through a small, stable API. Here the host checks availability and updates inventory under one lock.

## 1. Define the script-facing contract

Keep `prices.fss` from the [previous lesson](./overview.md). Save **reserve.fss** beside it.

```fsharp
import "prices.fss" as Prices

let reserve text =
    match Prices.trySeats text with
    | None -> "Invalid request"
    | Some n when Booking.tryHold n -> $"Held {n} for {Prices.quote n}"
    | Some _ -> "Waitlist"

["12"; "bad"; "3"; "2"] |> List.map reserve
```

The contract is `Booking.tryHold : int -> bool`. Pass a positive count. A result of `true` means the provider has **already reserved** the whole group. A result of `false` means nothing changed.

1. `None` filters out bad requests before they reach the host.
2. `Some n when ...` calls the function once for a valid request. If it succeeds, the branch computes the price.
3. When the guard fails, the final `Some _` puts the group on the waitlist. Calling `tryHold` a second time to check the result would attempt another reservation.

There is no `import` for `Booking`. The selected environment supplies the name and signature before type checking. If you run the script now, FScript cannot resolve that name. Let’s supply it.

## 2. Register the function in an F# provider

A **provider** is a .NET assembly that registers functions with FScript. The CLI loads the assembly when the selected environment requests it.

Install the .NET 11 SDK. From `interop`, create a directory named `BookingProvider`. Save these two files inside it.

**BookingProvider/BookingProvider.fsproj**

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net11.0</TargetFramework>
  </PropertyGroup>
  <ItemGroup>
    <Compile Include="Provider.fs" />
    <PackageReference Include="MagnusOpera.FScript.Extensibility" Version="3.0.1" />
  </ItemGroup>
</Project>
```

**BookingProvider/Provider.fs** is F# code. The mutable binding, assignment and lock live entirely in this project.

```fsharp
namespace Workshops

open FScript.Extensibility

type BookingProvider =
    [<FScriptExternProvider>]
    static member Provide() : ExtensionRegistration =
        let gate = obj()
        let mutable available = 14L

        let tryHold (count: int64) =
            lock gate (fun () ->
                if count <= 0L || count > available then false
                else
                    available <- available - count
                    true)

        let hold = HostFunctions.create HostInterop.empty "Booking.tryHold" tryHold
        { HostInterop.empty with Functions = [hold] }
```

Read the provider from the outside in.

- The loader finds the static method marked `[<FScriptExternProvider>]`. It calls `Provide` to discover what this assembly offers. Registration can happen during tooling or compilation, so keep real bookings inside `tryHold`.
- `available` starts at fourteen for each registration. The returned function keeps that binding and the lock alive between calls. Holding the same lock through the check and subtraction prevents two callers sharing this registration from claiming the same seats.
- `HostFunctions.create` derives the FScript signature from the F# function. F# `int64` corresponds to FScript `int`. The result is a Boolean. `"Booking.tryHold"` gives the function its qualified script name.
- The returned registration starts from `HostInterop.empty` and adds just this function. The loader handles the standard functions separately.

Run from **interop**, one directory above the project. The first build restores the SDK package.

```sh
dotnet build BookingProvider -c Release
```

## 3. Configure the CLI and verify state changes

Save **fscript.toml** next to **reserve.fss**. The CLI discovers this filename automatically. The assembly path is relative to the manifest.

```toml
[runtime]
permissions = ["Native"]
extern-assemblies = ["./BookingProvider/bin/Release/net11.0/BookingProvider.dll"]
```

**Review the script and provider before granting `Native`.** Loading the provider executes .NET code with process privileges. A short list of registered functions makes the API easier to use, but `Native` also allows direct imports. Interpreter file and network checks cannot confine arbitrary .NET code.

Run `fscript reserve.fss`. Follow the balance as `List.map` processes the requests in order.

| Request | Result | Seats left |
| --- | --- | ---: |
| `"12"` | `Held 12 for 228` | 2 |
| `"bad"` | `Invalid request` | 2 |
| `"3"` | `Waitlist` | 2 |
| `"2"` | `Held 2 for 58` | 0 |

The final group proves the failed request for three left the last two seats available. Try swapping the first and third requests. Which group now goes on the waitlist? Restore the original order before compiling.

Every fresh CLI run starts with fourteen seats. **This example stores inventory in memory.** A real service needs a shared, durable transaction across processes. Give each request a stable identifier so a retry after a lost reply can retrieve the first result without charging or reserving twice.

## 4. Compile the same script

```sh
fscript compile reserve.fss --target dotnet --output out/holds
dotnet out/holds/reserve.dll
```

With the original request order, both execution modes produce the same result.

```text
["Held 12 for 228";"Invalid request";"Waitlist";"Held 2 for 58"]
```

The interpreter reads script edits on the next run. Rebuild the provider after editing F# and recompile the application to update compiled output. Compiled programs run with OS privileges. For trimming and Native AOT, review [typed FFI bindings](../compiler/compile-to-dotnet.md#prunable-typed-ffi-bindings).

If the assembly is missing, check the Release build and the target framework in its path. If `Booking` is unknown, check that the CLI selected this manifest and that the registered name matches exactly. `--no-config` skips automatic discovery. For editor diagnostics, [select the same environment in VS Code](./extension-environments.md).

## Choose the integration boundary

| Situation | How the function reaches the script |
| --- | --- |
| The CLI loads a local provider | `extern-assemblies` points to the built DLL, as above. |
| Several projects share a packaged provider | Use a runtime package in `provider` mode. Use [library mode](../interop/packages.md) for ordinary CLR imports. |
| Your .NET application owns the booking service | [Register a function directly](../embedding/register-externs.md) that captures the existing service. The host chooses the functions and permissions. |
| Your browser or Node application owns the service | Supply [JavaScript externs](../embedding/fable-javascript.md) through the npm host API. |

Direction matters. An extern lets the script call the host. `[<export>]` lets the host discover a [script binding](../language/modules-imports-exports.md). A [source resolver](../embedding/resolver-and-includes.md) controls where the script finds other source files.

## When the host has more work to do

- **Authenticated services.** Keep credentials, connection pools and retry rules in the application. Expose one [asynchronous operation](../embedding/async-libraries.md) that returns a booking result. Include a reason when callers must distinguish insufficient capacity from a service outage.
- **Long-lived resources.** If the application owns a session, expose a [host-managed type](../embedding/host-managed-types.md) and operations on it. Specify who closes the session and which thread may use it.
- **Graphics and native libraries.** A host can convert script lists to buffers, keep callbacks alive and release GPU objects on the rendering thread. The [teapot example](../examples/ffi-graphics.md) shows how a script describes geometry while the provider manages OpenGL.

Next, [run independent quotes concurrently](../language/tasks-and-concurrency.md) and see why a lock alone cannot promise first-come, first-served ordering.
