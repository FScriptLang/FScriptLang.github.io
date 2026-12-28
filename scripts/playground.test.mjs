import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import * as fscript from '@magnusopera/fscript';

test('Published npm runtime evaluates the playground Values example', () => {
  const result = fscript.run('let add x y = x + y\nlet numbers = [1; 2; 3; 4]\nlet total = List.fold add 0 numbers\ntotal');
  assert.equal(fscript.formatValue(result), '10');
});

test('Published npm runtime resolves imports and retains interactive declarations', () => {
  const options = {rootDirectory: '/', entryFile: '/main.fss', sources: {'/shared.fss': 'let inc x = x + 1'}};
  assert.equal(fscript.formatValue(fscript.run('import "shared.fss" as Shared\n[<export>] let answer = Shared.inc 41\nanswer', options)), '42');
  const session = fscript.createSession(options);
  assert.equal(fscript.submit(session, 'let twice x = x * 2').hasValue, false);
  assert.equal(fscript.submit(session, 'twice 21').text, '42');
  fscript.resetSession(session);
  assert.throws(() => fscript.submit(session, 'twice 21'));
});

test('The newcomer script runs as documented and catches the suggested type mistake', () => {
  const tutorial = readFileSync(new URL('../docs/next/learn/first-script.md', import.meta.url), 'utf8');
  const source = /```fsharp\n([\s\S]*?)\n```/.exec(tutorial)?.[1];
  assert.ok(source, 'The first-script tutorial provides a runnable example');
  assert.equal(fscript.formatValue(fscript.run(source)), '228');
  assert.equal(fscript.formatValue(fscript.run(source.replace('quote 12', 'quote 3'))), '87');
  assert.equal(fscript.formatValue(fscript.run(source.replace('seats >= 10', 'seats >= 20'))), '348');
  assert.throws(() => fscript.run(source.replace('quote 12', 'quote "twelve"')));
});

test('The published runtime evaluates the shared tour examples and the two-file program', () => {
  const tutorial = readFileSync(new URL('../docs/next/learn/language-tour.md', import.meta.url), 'utf8');
  const snippets = [...tutorial.matchAll(/```fsharp\n([\s\S]*?)\n```/g)].map((match) => match[1]);
  const expected = [
    '"12 seats at 19 each cost 228."',
    '[261;190;228]',
    '[(9, 261, 261);(10, 190, 290);(11, 209, 319);(12, 228, 228)]',
    '[12;3;10]',
    '([228;87;190], 505)',
    '("A17: Seat count must be positive", "A17: total 228")',
    '(Some "A17", Some 228, None)',
  ];
  assert.equal(snippets.length, expected.length + 2);
  for (const [index, value] of expected.entries()) {
    assert.equal(fscript.formatValue(fscript.run(snippets[index])), value, `Tour example ${index + 1}`);
  }
  const [prices, main] = snippets.slice(-2);
  const advanced = readFileSync(new URL('../docs/next/advanced/overview.md', import.meta.url), 'utf8');
  assert.equal(advanced.match(/```fsharp\n([\s\S]*?)\n```/)[1], prices);
  const options = {rootDirectory: '/', entryFile: '/main.fss', sources: {'/prices.fss': prices}};
  const run = (source) => fscript.formatValue(fscript.run(source, options));
  const requests = '["12"; "bad"; "3"; "0"; "10"]';
  assert.equal(run(main), '([12;3;10], [228;87;190], 505)');
  assert.equal(run(main.replace(requests, '["9"; "10"]')), '([9;10], [261;190], 451)');
  assert.equal(run(main.replace(requests, '["bad"; "0"]')), '([], [], 0)');
});

test('The released interpreter inspects static export metadata without execution', () => {
  const source = `type Flag = Enabled
[<export([Flag.Enabled])>]
let run context = context
raise "inspection must not execute the script"`;
  const [exported] = fscript.inspectExports(source);
  assert.equal(exported.name, 'run');
  assert.equal(exported.metadataType, 'Flag list');
  assert.deepEqual(exported.signature.parameterNames, ['context']);
  assert.equal(exported.metadata.kind, 'list');
  assert.throws(() => fscript.inspectExports('[<export(getFlags ())>]\nlet run x = x'), error => error.phase === 'parse');
});

test('Published npm runtime checks bounded integers in the Stable palette example', () => {
  const page = readFileSync(new URL('../docs/stable/language/type-declarations.md', import.meta.url), 'utf8');
  const example = /## Bounded integers\n[\s\S]*?```fsharp\n([\s\S]*?)\n```/.exec(page)?.[1];
  assert.ok(example, 'The bounded integer section includes the palette example');
  assert.equal(fscript.formatValue(fscript.run(example)), '250');
  assert.throws(() => fscript.run(example.replace('bank = 3', 'bank = 16')), /outside 0\.\.15/);
  assert.throws(() => fscript.run(example.replace('offset = 240', 'offset = 250')), /outside byte/);
});

test('The quickstart runs in the published playground', () => {
  const page = readFileSync(new URL('../docs/next/learn/quickstart.md', import.meta.url), 'utf8');
  const source = /```fsharp\n([\s\S]*?)\n```/.exec(page)?.[1];
  assert.ok(source);
  assert.equal(fscript.formatValue(fscript.run(source)), '228');
});

test('String interpolation examples produce the documented messages', () => {
  const page = readFileSync(new URL('../docs/next/language/string-interpolation.md', import.meta.url), 'utf8');
  const examples = [...page.matchAll(/```fsharp\n([\s\S]*?)\n```/g)];
  const messages = examples.map(([, source]) => fscript.run(source).value);
  assert.deepEqual(messages, [
    '12 seats at 19 each cost 228.',
    'Plan: team. Total: 228.',
    'Replace {name} with "report.csv".',
    'Files (3): input.csv, report.csv, errors.log',
  ]);
});

test('Batch pricing handles valid orders, empty input and the price boundary', () => {
  const page = readFileSync(new URL('../docs/next/examples/batch-pricing.md', import.meta.url), 'utf8');
  const source = /```fsharp\n([\s\S]*?)\n```/.exec(page)?.[1];
  assert.ok(source);
  const evaluate = script => fscript.formatValue(fscript.run(script));
  assert.equal(evaluate(source), '([12;3;10], [228;87;190], 505)');
  assert.equal(evaluate(source.replace(/^let orders = .*$/m, 'let orders = ["bad"; "0"]')), '([], [], 0)');
  assert.equal(evaluate(source.replace(/^let orders = .*$/m, 'let orders = ["9"; "10"]')), '([9;10], [261;190], 451)');
});
