---
id: overview
title: Advanced
slug: /advanced/overview
---

The [language tour](../learn/language-tour.md) used FScript functions to validate input and calculate prices. The next step is deciding where to implement operations that need external data, libraries or shared state.

Start with the standard library. If a framework API already does the work, import its .NET namespace. For a third-party library, add a NuGet package. When an application needs to control how an operation runs, expose a typed function through the foreign function interface (FFI).

The examples reuse the pricing module and show how to grant permissions and manage resource lifetimes.

Use the [Next .NET CLI](../learn/quickstart.md#run-next-examples-from-source) in a fresh `interop` directory. Copy `prices.fss` from the [language tour](../learn/language-tour.md#8-split-a-program-into-modules) into it. Save each new script beside that file and run the commands from this directory. The examples are independent so you can change one without affecting the others.

<details>
<summary>Starting here? Save this as prices.fss</summary>

```fsharp
let rate seats = if seats >= 10 then 19 else 29

let quote (seats: int) = seats * rate seats

let trySeats text =
    match Int.tryParse text with
    | Some n when n > 0 -> Some n
    | _ -> None
```

</details>

## 1. Decode and validate JSON with the standard library

Decoding and validation answer different questions. Does the JSON have the expected fields? Does the value in each field satisfy the application’s rules? A form can send `"12"` or `"twelve"`, so decode `Seats` as a string and use `Prices.trySeats` to validate it. Save `intake.fss`.

```fsharp
import "prices.fss" as Prices

type Signup = { Reference: string; Seats: string }

let estimate json =
    match Json.deserialize<Signup> json with
    | None -> "Unreadable request"
    | Some form ->
        match Prices.trySeats form.Seats with
        | None -> "Invalid seat count"
        | Some n -> $"{form.Reference}: total {Prices.quote n}"

let valid = "{\"Reference\":\"A17\",\"Seats\":\"12\"}"
(estimate valid, estimate "{}", estimate "{\"Reference\":\"B23\",\"Seats\":\"0\"}")
```

Run `fscript intake.fss`. You should see `("A17: total 228", "Unreadable request", "Invalid seat count")`.

`Json.deserialize<Signup>` uses the [JSON library](../stdlib/json.md) to decode a record. The outer `match` handles the empty object, which lacks the required fields. The last input has both fields, so it reaches the inner `match`. There `Prices.trySeats` rejects zero. Only the innermost `Some` contains a valid count.

Try replacing the digits `12` in `valid` with the letters `ten`, keeping the escaped quotes. Predict which message you’ll get before running again. No external library or extra permission is needed here.

## 2. Import a .NET namespace and call an instance method

Date arithmetic is a useful first example of a direct import. To calculate a deadline seven days before March 3, 2027, use `System.DateOnly`. Its `AddDays` method accounts for month lengths and leap years. Save `deadline.fss`.

```fsharp
import dotnet::System as Bcl

let startDate = Bcl.DateOnly 2027 3 3
let deadline = startDate.AddDays (0 - 7)
(deadline.Year, deadline.Month, deadline.Day)
```

**Run direct imports only in trusted scripts.** The interpreter requires `Native`. This gives .NET code the access of the running process, including file and network access even if the corresponding script permissions are absent. Compiled programs run with OS permissions. The browser playground has no .NET runtime.

```sh
fscript --permissions Native deadline.fss
```

The result is `(2027, 2, 24)`. Try changing the year to 2028. The deadline moves to February 25.

- `import dotnet::System as Bcl` gives the framework namespace a local name. There is no source file to copy or provider to build.
- `Bcl.DateOnly 2027 3 3` calls a constructor. Spaces separate its three arguments. FScript checks the conversions from its `int` to the narrower .NET integers.
- `startDate.AddDays (0 - 7)` calls an instance method. Parentheses keep the subtraction together as one argument. Use `()` for a method with no arguments.
- `deadline.Year` reads a property. The commas in the last line build one FScript tuple.

When several signatures share a name, FScript uses the argument types to select an overload before execution. See [call resolution](../interop/calls.md) for ambiguous calls and [type conversions](../interop/types.md) for the values that can cross this boundary.

## 3. Manage a disposable object with `use`

`DateOnly` is a value you can keep or discard. Other APIs return objects that need to be closed. A .NET `StringReader` demonstrates this lifetime without requiring a file. The function below reads and prices the first line of its input. Save `read.fss`.

```fsharp
import "prices.fss" as Prices
import dotnet::System.IO as IO

let firstQuote text =
    use reader = IO.StringReader text
    match reader.ReadLine() with
    | None -> None
    | Some line -> Prices.trySeats line |> Option.map Prices.quote

(firstQuote "12\n3", firstQuote "")
```

Run `fscript --permissions Native read.fss` to get `(Some 228, None)`. The first call reads only `12`. The second reaches the end immediately. `ReadLine()` can return .NET `null`, which arrives here as `None`. A blank line would be `Some ""` and fail later in `trySeats`.

`use` binds the reader like `let` and calls `Dispose()` on normal exit from `firstQuote`, including the `None` branch. Return the computed price while the reader is still in scope. Use `let` when the caller owns the object or you need to call `Dispose()` explicitly. See [resource lifetimes](../language/resources.md) for failure and asynchronous work.

## 4. Import a NuGet library

A date alone cannot identify an instant. Converting 09:00 in Paris to UTC also requires the time-zone rules for that date. This example uses Noda Time and its time-zone database to demonstrate how a NuGet dependency enters a script.

Save **calendar.toml**. Giving this file its own name keeps the package and its permissions specific to this exercise.

```toml
[runtime]
permissions = ["Native"]

[[runtime.packages]]
name = "NodaTime"
version = "3.2.0"
mode = "library"
```

`name` and `version` select the package to restore. `mode = "library"` makes its public .NET APIs available for direct import. The default provider mode looks for FScript registrations instead. Save **calendar.fss**.

```fsharp
import nuget::NodaTime as Time

let zone = Time.DateTimeZoneProviders.Tzdb["Europe/Paris"]
let localStart = Time.LocalDateTime 2027 3 3 9 0
let start = localStart.InZoneStrictly zone
let utc = start.ToInstant().InUtc()
(start.Hour, utc.Hour)
```

```sh
fscript --config calendar.toml calendar.fss
```

Allow access to the configured NuGet source for the first restore. Expect `(9, 8)`. Try July 3 instead and expect `(9, 7)`.

Here the package ID and imported namespace happen to share the name `NodaTime`. Use the namespace in source and the package ID in the manifest. `Tzdb["Europe/Paris"]` calls a .NET indexer with the library’s own missing-key behavior. `InZoneStrictly` rejects local times that occur twice or never occur during a clock change. Such an exception stops the script. Decide how to handle ambiguous times before accepting arbitrary user input.

Read [NuGet imports](../interop/packages.md) for package resolution and [objects and indexers](../interop/objects.md) for member access.

## 5. Encapsulate a shared operation in the host

A direct import works well when the library already exposes the operation the script needs. With shared state, the application may need to define that operation itself.

For example, consider two concurrent requests for twelve and three seats when fourteen remain. If both read availability before either records a reservation, both checks succeed. The application must check availability and reserve seats in a single atomic operation. The [FFI tutorial](./extending-fscript.md) implements that operation as `Booking.tryHold`.

| What the script needs | Where to put it |
| --- | --- |
| A pricing rule reused by other scripts | An imported `.fss` file |
| Data validation and transformation | [Standard library](../stdlib/overview.md) and script functions |
| An existing public framework or package API | [Direct .NET imports](../interop/overview.md) for trusted scripts |
| An operation on state already owned by an application | A function registered by the [embedding host](../embedding/register-externs.md) |
| The same kind of operation available to the CLI | An [FFI provider](./extending-fscript.md) selected through configuration |

After the reservation lesson, try [concurrent quotes](../language/tasks-and-concurrency.md), [check the permissions](./permissions-and-safety.md), and follow [which values are shared](./memory-model.md). Use [debugging](./debugging.md) to trace a decision without repeating a reservation.
