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
  for (const root of ['/manual/', '/manual/next/']) {
    const path = root + 'stdlib/scalars';
    for (const member of ['floatatan2', 'floatlog10']) {
      assert.equal(legacyManualRedirect(path, '/', '#' + member), root + 'stdlib/float#' + member);
    }
    assert.equal(legacyManualRedirect(path, '/', '#floatsqrt'), root + 'stdlib/float#floatsqrt');
    assert.equal(legacyManualRedirect(path + '/', '/', '#int'), root + 'stdlib/int');
    assert.equal(legacyManualRedirect(path, '/', '#booltryparse--string---bool-option'), root + 'stdlib/bool#booltryparse');
    assert.equal(legacyManualRedirect('/site' + path, '/site/'), '/site' + root + 'stdlib/overview');
  }
});
