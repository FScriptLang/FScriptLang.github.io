---
id: stdlib-guid
title: Guid
slug: /stdlib/guid
---

**Interpreter permissions**

`Guid.new` requires `IO` because it obtains randomness from the host. The CLI interpreter enforces these grants. Compiled programs run with OS permissions. See [Host permissions](../embedding/host-permissions).

## `Guid.new : 'a -> string option`

<a className="permission-tag permission-tag--io" href="../embedding/host-permissions#io" title="IO permission definition">IO</a>

Creates a GUID and returns it as a hyphenated string, for example `Some "b91b7ea0-8754-4cc3-ae37-068bed387017"`. The argument is ignored; use `()` to express that no input is needed.

```fsharp
let id = Guid.new ()
```

The polymorphic argument is part of the current signature; this function is not a script-side constructor for a CLR `Guid`. The returned value is an ordinary FScript string inside an option.
