---
id: interpret-ir
title: Interpret IR
slug: /compiler/interpret-ir
---

FScript maintainers use the intermediate representation (IR) to inspect compiler output, reproduce bugs, and test execution. For everyday script development, run the `.fss` file with `fscript` or choose a [compilation target](./compilation.md) when you need a build artifact.

To produce a versioned artifact for the low-level IR (LIR) interpreter, compile a complete FScript program:

```bash
fscript compile program.fss --target ir --output ./out
```

This writes `out/program.fsir`, a canonical JSON artifact containing metadata and validated executable LIR.

## Load from .NET

Reference both repository-local assemblies:

```xml
<ProjectReference Include="path/to/FScript.Compiler/FScript.Compiler.fsproj" />
<ProjectReference Include="path/to/FScript.Interpreter.Lir/FScript.Interpreter.Lir.fsproj" />
```

Then deserialize and execute:

```fsharp
open System.IO
open FScript.Compiler

match File.ReadAllBytes "out/program.fsir" |> IrArtifact.deserialize with
| Error diagnostics ->
    diagnostics
    |> List.iter (fun diagnostic ->
        eprintfn "%s: %s" diagnostic.Code diagnostic.Message)
| Ok program ->
    let context =
        { ScriptName = Some "program.fss"
          Arguments = [ "first"; "second" ] }

    match LirInterpreter.execute context program with
    | Error diagnostic ->
        eprintfn "%s: %s" diagnostic.Code diagnostic.Message
    | Ok execution ->
        execution.Stdout |> List.iter (printfn "%s")
        printfn "Result: %A" execution.Value
```

`ExecutionResult` contains the final typed `LirValue` and ordered `Console.writeLine` output. `Console.readLine` consumes process stdin and returns `None` at EOF; embedding hosts can control it with `Console.SetIn` around execution. The host supplies `Env.ScriptName` and `Env.Arguments` through `InterpreterContext`; execution does not read process arguments implicitly.

## Safety checks

Deserialization checks the artifact format and version, required metadata, DTO structure, and all LIR invariants. Execution validates caller-created LIR again.

- `FSA5xxx`: artifact failures;
- `FSL2xxx`: invalid LIR;
- `FSI3xxx`: execution failures.

The CLI rejects reachable target imports, Tasks and arbitrary host externs. An embedded interpreter can execute CLR imports with [matching bindings and permissions](../interop/tools.md#build-the-first-example). Pure core-language programs, portable builtins, console input/output, and read-only `Fs.readText` execute directly from LIR.

Version-1 `.fsir` is internal and does not promise backward compatibility. Use matching compiler and interpreter builds.

See the repository's [complete interpreter guide](https://github.com/FScriptLang/FScript/blob/main/docs/guides/interpret-ir.md).
