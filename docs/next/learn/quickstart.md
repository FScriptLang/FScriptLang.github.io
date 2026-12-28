---
id: quickstart
title: Quickstart
slug: /learn/quickstart
---

An FScript file can contain a function and a single expression that calls it. This quickstart shows how to run the file, change an input and inspect the result in a debugger.

The example calculates a group price. Each seat costs 29 for groups of fewer than ten. At ten seats, the rate drops to 19 for **every** seat. This makes the boundary easy to test.

Start with a text editor and a terminal. VS Code is optional. If you have the .NET 11 SDK, install the released command-line tool and check the version.

```sh
dotnet tool install --global MagnusOpera.FScript
fscript version
```

Already installed? Skip the install command. For Homebrew and VS Code, see [editor setup](./editor-setup.md).

## From an empty file to a result

Save this as `pricing.fss` in a new folder. The first line names the function and its input. The indented lines form its body. The last line calls it.

```fsharp
let quote seats =
  let pricePerSeat = if seats >= 10 then 19 else 29
  pricePerSeat * seats

quote 12
```

Run `fscript pricing.fss` from that folder. You should see `228`. Change `12` to `3` and you'll see `87`. The interpreter displays the final expression, so this example needs no console permissions.

**Running from source?** From the [FScript repository](https://github.com/FScriptLang/FScript) root, use `dotnet run --project src/FScript -- samples/batch-pricing.fss` with the .NET 11 SDK. The sample prices three valid orders for a total of `505`.

## Run Next examples from source

You can finish the [language tour](./language-tour.md) with the released CLI. The [booking report](../language/booking-report.md) and [direct .NET imports](../advanced/overview.md) use features under development. If your installed version lacks them, check out the matching [FScript source revision](https://github.com/FScriptLang/FScript) and build it with the .NET 11 SDK from the repository root.

```sh
dotnet build src/FScript/FScript.fsproj -c Release
```

Keep the installed CLI for released scripts. From the folder containing your scripts, replace `fscript` in the lessons with `dotnet` and the absolute path to the built DLL. For example, if the checkout is at `/work/FScript`, run the two-file program like this.

```sh
dotnet /work/FScript/src/FScript/bin/Release/net11.0/fscript.dll main.fss
```

This keeps the working directory where you saved the examples, which matters for test discovery and relative paths.

## Continue at your own pace

| Step | What you will do | Success looks like |
| --- | --- | --- |
| [Install FScript and VS Code](./editor-setup.md) | Install the CLI and editor extension, then open a working folder. | `fscript version` works and VS Code recognizes `.fss` files. |
| [Run Your First Script](./first-script.md) | Write a pricing calculation, run it, and change its inputs. | The terminal prints `228`; a deliberate type mistake produces a diagnostic. |
| [Debug in VS Code](./debugging.md) | Set a breakpoint, inspect arguments, and step back to the caller. | You can explain where the result came from. |

You do not need a project file, manifest, external library, or application host for these steps. The sample uses pure calculations, so it needs no permission grants.

> **Try the language before installing:** the [browser playground](/sandbox) lets you evaluate small examples immediately. Local VS Code debugging uses the installed CLI; it is the final step of this quickstart.

Already comfortable running a script? Continue with the [Language Tour](./language-tour.md) or try the [batch pricing exercise](../examples/batch-pricing.md).
