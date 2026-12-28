---
id: overview
title: Advanced
slug: /advanced/overview
---

Ada wants twelve places at the workshop. The quote is 228, but the reply still needs a deadline, a start time the mailing service can convert for each attendee and a guarantee that twelve seats are available. Which parts should the script handle itself?

Use the [Next .NET CLI](../learn/quickstart.md#run-next-examples-from-source) in a fresh `workshop` directory. Copy `prices.fss` from the [language tour](../learn/language-tour.md#8-give-the-pricing-rule-a-home) into it. Save each new script beside that file and run the commands from this directory. The examples are independent so you can change one without affecting the others.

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

## 1. Read the signup with the standard library

The form sends JSON. A text box can contain `"12"` or `"twelve"`, so keep `Seats` as a string until the pricing module validates it. Save `intake.fss`.

```fsharp
import "prices.fss" as Prices

type Signup = { Name: string; Seats: string }

let estimate json =
    match Json.deserialize<Signup> json with
    | None -> "Unreadable request"
    | Some form ->
        match Prices.trySeats form.Seats with
        | None -> "Invalid seat count"
        | Some n -> $"{form.Name} owes {Prices.quote n}"

let valid = "{\"Name\":\"Ada\",\"Seats\":\"12\"}"
(estimate valid, estimate "{}", estimate "{\"Name\":\"Bo\",\"Seats\":\"0\"}")
```

Run `fscript intake.fss`. You should see `("Ada owes 228", "Unreadable request", "Invalid seat count")`.

Read the two matches from the outside in. `Json.deserialize<Signup>` asks the [JSON library](../stdlib/json.md) for a particular record shape. The empty object lacks the required fields, so the first match returns the unreadable message. Bo’s form has both fields. It reaches the second match, where `Prices.trySeats` rejects zero. Only the innermost `Some` has a count we can price.

Try replacing the digits `12` in `valid` with the letters `ten`, keeping the escaped quotes. Predict which message you’ll get before running again. No external library or extra permission is needed here.

## 2. Calculate the deadline with .NET

The workshop starts on March 3, 2027. Registration closes a week earlier, across a month boundary. Let the framework handle month lengths and leap years. Save `deadline.fss`.

```fsharp
import dotnet::System as Bcl

let workshop = Bcl.DateOnly 2027 3 3
let deadline = workshop.AddDays (0 - 7)
(deadline.Year, deadline.Month, deadline.Day)
```

**Run direct imports only in trusted scripts.** The interpreter requires `Native`. This gives .NET code the access of the running process, including file and network access even if the corresponding script permissions are absent. Compiled programs run with OS permissions. The browser playground has no .NET runtime.

```sh
fscript --permissions Native deadline.fss
```

The result is `(2027, 2, 24)`. Try changing the year to 2028. The deadline moves to February 25.

- `import dotnet::System as Bcl` gives the framework namespace a local name. There is no source file to copy or provider to build.
- `Bcl.DateOnly 2027 3 3` calls a constructor. Spaces separate its three arguments. FScript checks the conversions from its `int` to the narrower .NET integers.
- `workshop.AddDays (0 - 7)` calls an instance method. Parentheses keep the subtraction together as one argument. Use `()` for a method with no arguments.
- `deadline.Year` reads a property. The commas in the last line build one FScript tuple.

When several signatures share a name, FScript uses the argument types to select an overload before execution. See [call resolution](../interop/calls.md) for ambiguous calls and [type conversions](../interop/types.md) for the values that can cross this boundary.

## 3. Read one line and release the reader

Suppose an integration delivers counts one per line. We can practice with a .NET `StringReader` over a string, without opening a file. Save `read.fss`.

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

## 4. Publish a start time with a NuGet library

The workshop starts at 09:00 in Paris. Our mailing service expects UTC. We want a time-zone database so a summer date will work too. Use Noda Time to turn a local date and a zone into an instant.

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

## 5. Decide who can promise a seat

Imagine two people both see fourteen free seats. Ada asks for twelve and Bo asks for three. Both requests look valid in isolation. If each caller checks availability and then records a booking separately, the workshop could sell fifteen seats.

One operation needs to check **and** reserve the seats together. In the [next lesson](./extending-fscript.md) we’ll give FScript a typed function called `Booking.tryHold`. The host will own the inventory.

| What the script needs | Where to put it |
| --- | --- |
| A pricing rule reused by other scripts | An imported `.fss` file |
| Data validation and transformation | [Standard library](../stdlib/overview.md) and script functions |
| An existing public framework or package API | [Direct .NET imports](../interop/overview.md) for trusted scripts |
| An operation on state already owned by an application | A function registered by the [embedding host](../embedding/register-externs.md) |
| The same kind of operation available to the CLI | An [FFI provider](./extending-fscript.md) selected through configuration |

After the reservation lesson, try [concurrent quotes](../language/tasks-and-concurrency.md), [check the permissions](./permissions-and-safety.md), and follow [which values are shared](./memory-model.md). Use [debugging](./debugging.md) to trace a decision without repeating a reservation.
