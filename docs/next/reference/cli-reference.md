---
id: cli-reference
title: CLI Reference
slug: /reference/cli
---

For task-oriented guidance, start with [Interpreter](../interpreter/overview.md), then [Compiler](../compiler/compilation.md). To execute scripts inside your application through a host API, use [Embedded](../embedding/overview.md).

## Common commands

```bash
# Run script
fscript script.fss

# Pass arguments to script
fscript script.fss -- arg1 arg2

# Start REPL
fscript

# Run project tests
fscript test

# Print version
fscript version
```

## Test projects

```sh
fscript test [--file <path>] [--case <name> | --filter <substring>] [--profile]
             [--config <path> | --no-config] [--no-default-externs] [--permissions <names>] [--extern-assembly <path> ...]
```

Run the command from the project directory. The runner discovers `*_test.fss` files recursively, runs named cases, and reports failures with source locations. `--filter` matches a case-sensitive substring of the full case name. `--profile` shows file setup timings and the ten slowest selected cases. The command returns 0 when all selected cases pass, or 1 on failure or when no cases match. Use `--file` with a project-relative path to select a test file. Add `--case` for an exact case name in that file, such as `--case "doubling / positive"`.

The default `fscript.toml` is in the working directory. Use `--config` or `-c` to select a different manifest. Permission overrides and repeatable external-assembly flags work as in interpreted execution. See [Testing FScript projects](../interpreter/testing.md) for assertions, named data rows, and VS Code Test Explorer.

## Compile programs

`fscript compile program.fss` uses `[compile]` defaults from the selected `fscript.toml`. Without configuration, it emits a .NET assembly under `bin/program/dotnet/` beside the script. `--target` and `--output` override those defaults. Use `--no-aot`, `--no-size-optimized`, or `--no-single-file` to disable configured booleans. See [Compile defaults](./environment-configuration.md#compile-defaults) for the full schema and output convention.

Generate one versioned whole-program IR artifact:

```bash
fscript compile program.fss --target ir --output ./out
```

The IR target writes `out/program.fsir`. Unsupported features use structured compiler/backend diagnostic codes.

Generate a standalone .NET assembly or an independently buildable C# project:

```bash
fscript compile program.fss --target dotnet --output ./out/dotnet
dotnet ./out/dotnet/program.dll
fscript compile program.fss --target csharp --output ./out/csharp
dotnet run --project ./out/csharp/Program.csproj
```

Compiled executables display the final value by default. Compile with `--no-result` to suppress that display; explicit output such as `Console.writeLine` is preserved.

These targets support .NET FFI providers selected by the normal environment configuration. See [Compile to .NET](../compiler/compile-to-dotnet.md) and [Compile to C#](../compiler/compile-to-csharp.md).

For a self-contained executable, add `--single-file` to the .NET target. For a Native AOT executable, use `--aot`. Publishing defaults to the current platform; pass `--runtime <rid>` to select another target. An explicitly supplied `--runtime` requires a value. Runtime identifiers use .NET names such as `osx-arm64`, `linux-x64`, and `win-x64`. Both options require a .NET 11 SDK for publishing and are rejected for other backends. Add `--size-optimized` with `--aot` to use invariant globalization, resource-key framework errors, and disable runtime stack traces and EventSource. Ordinary `--aot` keeps those capabilities. See [Native AOT executable size](../compiler/compile-to-dotnet.md#native-aot-executable-size) for measurements and tradeoffs.

Continue with [Compilation](../compiler/compilation.md), [Compilation and optimizations](../compiler/compiler-optimizations.md), or [Interpret IR](../compiler/interpret-ir.md).

## From source

```bash
dotnet run --project src/FScript -- script.fss
```

## Options

| Option | Meaning |
| --- | --- |
| `--help` | Show usage and options |
| `--debug-adapter` | Run the DAP adapter used by editor integrations |
| `--debug-capabilities` | Print the debugger protocol capabilities as JSON |
| `--root <path>`, `-r <path>` | Override filesystem/import root |
| `--config <path>`, `-c <path>` | Override automatic selection with an explicit environment manifest |
| `--no-config` | Disable automatic manifest loading |
| `--no-default-externs` | Disable the [additional CLI modules](../stdlib/overview#availability) |
| `--extern-assembly <path>` | Add providers from an assembly; repeat to add more |
| `--` | End CLI parsing; following arguments become `Env.Arguments` |

Explicit flag paths and the positional script resolve from the working directory. The default root is the script's directory in file mode, and the working directory in stdin/REPL mode. `version` is a standalone command, not a script entry point.

## Invocation modes

| Input | Behavior |
| --- | --- |
| `fscript script.fss` | Parse, type-check, and execute the file, resolving imports |
| `cat script.fss \| fscript` | Execute redirected source with support for CLR imports. File imports require file mode. |
| `fscript` with terminal stdin | Start a persistent REPL |
| `fscript version` | Print the application version |
| `fscript test` | Discover and run project tests |

File/stdin execution prints the final value after any console output. Failures return nonzero with parse/type/evaluation diagnostics, including source locations when available.

## REPL

[Direct .NET imports](../interop/tools.md#repl) and live objects persist between successful submissions. Start a new session to change the package environment.

`>` starts a submission; `.` indicates pending multiline input. Bindings and type declarations persist after successful submissions. Expression results are printed; functions display an inferred signature. Complete input may run after each line; two blank lines force a pending submission. Type/evaluation errors clear pending input. EOF exits, attempting pending input first; Ctrl+C exits immediately.

REPL submissions do not resolve file imports. Use file mode for multi-file scripts. Arguments after `--` require file/stdin mode.

## Option examples

```bash
# Override root
dotnet run --project src/FScript -- --root /tmp/sandbox script.fss

# Disable additional CLI modules
dotnet run --project src/FScript -- --no-default-externs script.fss

# Add extern providers from assembly
dotnet run --project src/FScript -- --extern-assembly ./MyExterns.dll script.fss
```

## Script environment

When the CLI runs a script, it injects:

```fsharp
type Environment =
  { ScriptName: string option
    Arguments: string list }

let Env : Environment
```

- `Env.ScriptName` is `Some "script.fss"` (the filename, not the full path) for file execution.
- `Env.ScriptName` is `None` for stdin execution and the REPL.
- `Env.Arguments` contains arguments passed after `--`.

```bash
fscript script.fss -- alice
```

```fsharp
match Env.Arguments with
| name :: _ -> Console.writeLine $"hello {name}"
| [] -> Console.writeLine "hello"
```

## Shared external-function configuration

The CLI loads `fscript.toml` beside the script automatically. Stdin, REPL, and project tests use the working directory. It does not search parents or nested folders, and imported files retain the entry environment. Use `--config <path>` or `-c <path>` to override selection, or `--no-config` to disable it; combining them is an error:

```bash
fscript --config ./fscript.toml scripts/build.fss -- alice
fscript -c ./tools/fscript.toml --root /tmp/sandbox scripts/test.fss
```

```toml
[runtime]
root = "."
default-externs = true
extern-assemblies = ["./extensions/AppExterns.dll"]
```

The positional script remains the entry point. Without one, terminal input starts the REPL and redirected stdin runs as a script. Automatic discovery uses only the script directory or stdin/REPL/test working directory.

Manifest paths resolve from its directory. Explicit `--root` overrides the configured root; `--no-default-externs` always disables defaults. Configured assemblies and repeated `--extern-assembly` flags combine in that order with normalized duplicates removed. Invalid manifests or failed provider registration stop execution with a nonzero exit.

VS Code can select the same manifest for completion and type checking. See [Environment Configuration](./environment-configuration) for defaults, selection rules, trust, and embedding APIs.

## Debugging

Use the [VS Code debugger](../learn/debugging.md) to launch the installed CLI in an
integrated terminal. The adapter's protocol uses separate streams from script
input/output. Debugger modes are standalone invocations and cannot be combined
with ordinary file-execution flags.

## Results and shell status

Printing the final value is the default for interpreted file/stdin execution and compiled applications. Use `--no-result` to suppress that display:

```sh
fscript --no-result program.fss
fscript compile program.fss --target dotnet --no-result --output out/program
fscript compile program.fss --target csharp --no-result --output out/source
```

To set this in `fscript.toml`, use [`runtime.no-result`](./environment-configuration#interpreter-result-display) for interpreted scripts or [`compile.no-result`](./environment-configuration#compile-defaults) for C# and .NET builds.

The compilation flag is baked into the generated entry point; it is not consumed from a compiled application's arguments. Explicit `Console.writeLine` output and diagnostics remain visible. The REPL also accepts `--no-result`. IR artifacts retain their program values and do not accept this compilation flag.

The final value never becomes a process exit status. Successful execution returns `0` unless `Env.setExitCode` selects another status. An unhandled failure still returns a nonzero status, even if the program selected `0` beforehand. Suppressing a result does not suppress failures or stop evaluation. Compilers may remove discarded work only when it is proven pure and total.

```fsharp
Env.setExitCode 7
Console.writeLine "Evaluation continues."
42
```

This prints the explicit message and, by default, `42`; the shell receives status `7`. With `--no-result`, only the explicit message is printed and the status remains `7`.

## Analyze task sharing

```sh
fscript analyze program.fss
fscript analyze program.fss --config fscript.toml
```

The command checks potential sharing of host instances (`FST1001`) and host-function
state (`FST1002`) across concurrent tasks, without executing the script. Warnings
go to stderr and do not cause a nonzero exit status. Analysis is separate from
compilation; existing execution and compilation commands skip it.

See [Checking FFI Task Sharing](../learn/task-sharing-analysis.md) for the rationale,
examples, provider thread-safety contracts, hosting APIs, and limitations.

## Interpreter permission selection

Interpreted file execution, stdin, REPL, debugging, project tests, and static analysis default
to no permissions. Select an exact set on the command line:

```sh
fscript --permissions IO,Threading script.fss
fscript --permissions All script.fss
fscript analyze --permissions IO,Threading script.fss
```

Or declare the permissions in the selected manifest:

```toml
[runtime]
permissions = ["IO", "Threading"]
```

Explicit CLI permissions replace the manifest list; otherwise the manifest list
applies, falling back to `None`. `--no-config` ignores the manifest. Names are
case-insensitive: `Interactive`, `Threading`, `IO`, `Native`, `Network`, `All`, and `None`.
`All` and `None` must stand alone. TOML `[]` explicitly grants nothing. Unknown
names, wrong value types, and empty comma-separated CLI entries are errors,
validated before package restoration or provider initialization.

An automatically discovered manifest is trusted CLI configuration. A manifest
containing `Native` can authorize arbitrary provider code and child programs;
review configuration alongside scripts before running an unfamiliar repository.
Provider loading requires Native even when selected with `--extern-assembly`.

Compilation ignores `runtime.permissions` and remains unrestricted. The
`--permissions` option applies to interpreted execution, project tests, and `analyze`.
Use `--permissions All` to retain previous CLI execution behavior.
