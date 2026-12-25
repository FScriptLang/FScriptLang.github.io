import assert from 'node:assert/strict';
import {test} from 'node:test';
import {legacyManualRedirect} from '../src/utils/legacyManualRedirect.mjs';

test('Previously published manual links go to the Stable docs landing page', () => {
  for (const pathname of [
    '/manual/0.84.0/compiler/optimizations',
    '/manual/0.84.0/compiler/optimizations/',
    '/manual/0.94.3',
    '/manual/0.94.3/',
    '/manual/v0.95.0/learn/quickstart',
  ]) {
    assert.equal(legacyManualRedirect(pathname), '/manual/');
  }
});

test('Current manuals and unrelated missing pages retain normal routing', () => {
  for (const pathname of [
    '/manual/',
    '/manual/next/',
    '/manual/next/missing-page',
    '/manual/compiler/optimizations',
    '/manual/0.84.0-not-a-version/page',
    '/missing-page',
    '/other/manual/0.84.0/page',
  ]) {
    assert.equal(legacyManualRedirect(pathname), null);
  }
});

test('Redirects respect a deployment base path', () => {
  assert.equal(legacyManualRedirect('/website/manual/0.84.0/compiler/optimizations', '/website/'), '/website/manual/');
  assert.equal(legacyManualRedirect('/manual/0.84.0/compiler/optimizations', '/website/'), null);
  assert.equal(legacyManualRedirect('/website/manual/', '/website/'), null);
});

test('Scalars bookmarks retain the edition, base path and member', () => {
  assert.equal(legacyManualRedirect('/manual/stdlib/scalars', '/', '#floatsqrt'), null);
  for (const root of ['/manual/next/', '/site/manual/next/']) {
    const base = root.startsWith('/site/') ? '/site/' : '/';
    const path = root + 'stdlib/scalars';
    for (const member of ['floatatan2', 'floatlog10']) {
      assert.equal(legacyManualRedirect(path, base, '#' + member), root + 'stdlib/float#' + member);
    }
    assert.equal(legacyManualRedirect(path, base, '#floatsqrt'), root + 'stdlib/float#floatsqrt');
    assert.equal(legacyManualRedirect(path + '/', base, '#int'), root + 'stdlib/int');
    assert.equal(legacyManualRedirect(path, base, '#booltryparse--string---bool-option'), root + 'stdlib/bool#booltryparse');
    assert.equal(legacyManualRedirect(path, base), root + 'stdlib/overview');
  }
});
