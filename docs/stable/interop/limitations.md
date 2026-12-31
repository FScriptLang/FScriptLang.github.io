---
id: limitations
title: Limits and troubleshooting
slug: /interop/limitations
---

A visible type can have both supported and unsupported overloads. Check the exact member, parameter types, return type and target.

## Which assemblies are available?

`dotnet::` searches public types in `System` namespaces in the framework assemblies containing `Object`, `Console`, `Uri`, `File`, `Regex`, `SHA256`, `Process`, `IPAddress`, `HttpClient`, `JsonDocument`, `Point` and `Enumerable`. It does not scan every assembly installed on the machine. `nuget::` searches explicitly configured [library roots](./packages.md). Use a namespace alias for each file that needs one.

## Common failures

| Symptom | Check or change |
| --- | --- |
| Namespace not found | Import the precise namespace. For a package, check its ID, `mode = "library"` and the selected manifest. |
| A package requires an attributed provider | The default mode is `provider`. Choose `library` for an ordinary managed assembly. |
| A string has no CLR member | Import `System` in this file. Check for an FScript extension with the same name. |
| A call still has a function type | A required argument may be missing. Supply `()` for a parameterless method. See [resolution](./calls.md). |
| No matching overload | Check each argument's type, parameter name and position. Try an annotation on a callback, an empty list or the result. |
| An overload remains ambiguous | Inspect the projected signatures. Two CLR integer widths can both appear as `int`. Choose a different API or a wrapper with a unique signature. |
| A call returns an option | Match the result. A nullable input can also change the result type. |
| A JSON lookup fails | `JsonElement` takes an integer array index. Use `element.GetProperty "name"` for an object property. |
| A resource is already closed | Read the result and await dependent work before [calling `Dispose()`](../language/resources.md). |
| A method works in a script but fails in a published app | Check package assets, trimming and Native AOT compatibility on the deployment platform. |

## Boundaries to plan for

- **Types.** General-purpose generic structs, open types, arbitrary nested types, `System.Object` boxing, `Char`, `Decimal`, spans, pointers and byref-like types have no general projection. [Paired read-only span overloads](./calls.md#read-only-span-overloads) can receive ordinary lists and strings. Nested public enums are supported. FScript cannot derive a CLR class or implement an interface.
- **Parameters.** Only pure output references on methods become results. `ref`, explicit `in` references, by-reference returns and by-reference constructor parameters are excluded. Pass an explicit list for a parameter array.
- **State.** There is no index assignment, event subscription, arbitrary field access or automatic lifetime extension. Some struct methods lack the readonly metadata required for safe calls.
- **Collections.** Use finite sequences. Multidimensional arrays, conflicting enumerable element types, recursive collection shapes and arbitrary dictionary key types are unsupported.
- **Execution.** See the [callback and task restrictions](./async.md). APIs requiring dynamic code or unreferenced metadata are unavailable. For JSON, try [the standard library](../stdlib/json.md) or `JsonDocument` when reflection-based serializer overloads are unavailable.

When a library needs a different calling convention or a narrower permission boundary, expose a small [host API](../advanced/extending-fscript.md) that accepts and returns supported FScript values.
