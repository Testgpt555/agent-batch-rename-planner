'use strict';
var assert = require('assert');
var L = require('../assets/logic.js');

var checks = 0;
function check(name, fn) {
  fn();
  checks++;
  console.log('ok - ' + name);
}

check('pad pads to width', function () {
  assert.strictEqual(L.pad(7, 3), '007');
  assert.strictEqual(L.pad(123, 2), '123');
  assert.strictEqual(L.pad(0, 4), '0000');
});

check('splitExt separates base and extension', function () {
  assert.deepStrictEqual(L.splitExt('photo.jpg'), { base: 'photo', ext: '.jpg' });
  assert.deepStrictEqual(L.splitExt('archive.tar.gz'), { base: 'archive.tar', ext: '.gz' });
  assert.deepStrictEqual(L.splitExt('noext'), { base: 'noext', ext: '' });
  assert.deepStrictEqual(L.splitExt('.hidden'), { base: '.hidden', ext: '' });
});

check('applyFindReplace replaces all occurrences', function () {
  assert.strictEqual(L.applyFindReplace('a-b-a', 'a', 'x'), 'x-b-x');
  assert.strictEqual(L.applyFindReplace('abc', '', 'x'), 'abc');
});

check('expandPattern substitutes tokens', function () {
  var out = L.expandPattern('{date}-{client}-{seq}-{name}{ext}', {
    date: '2024-05-01', client: 'acme', seq: '001', name: 'shot', ext: '.png'
  });
  assert.strictEqual(out, '2024-05-01-acme-001-shot.png');
});

check('buildPlan produces sequential names', function () {
  var rows = L.buildPlan(['a.jpg', 'b.jpg'], {
    pattern: '{client}-{seq}', client: 'acme', seqStart: 1, seqPad: 2, keepExt: true
  });
  assert.strictEqual(rows.length, 2);
  assert.strictEqual(rows[0].after, 'acme-01.jpg');
  assert.strictEqual(rows[1].after, 'acme-02.jpg');
});

check('buildPlan respects keepExt=false', function () {
  var rows = L.buildPlan(['a.jpg'], {
    pattern: '{name}-x', seqStart: 1, seqPad: 0, keepExt: false
  });
  assert.strictEqual(rows[0].after, 'a-x');
});

check('buildPlan applies find/replace before tokens', function () {
  var rows = L.buildPlan(['IMG_1.jpg'], {
    pattern: '{name}', find: 'IMG', replace: 'photo', seqStart: 1, seqPad: 0, keepExt: true
  });
  assert.strictEqual(rows[0].after, 'photo_1.jpg');
});

check('analyze flags collisions', function () {
  var rows = [
    { index: 1, before: 'a.jpg', after: 'same.jpg' },
    { index: 2, before: 'b.jpg', after: 'same.jpg' }
  ];
  var res = L.analyze(rows);
  assert.strictEqual(res.rows[0].status, 'bad');
  assert.strictEqual(res.rows[1].status, 'bad');
  assert.strictEqual(res.warnings.length, 1);
  assert.strictEqual(L.hasBlockingIssues(res), true);
});

check('analyze flags empty target', function () {
  var res = L.analyze([{ index: 1, before: 'a.jpg', after: '' }]);
  assert.strictEqual(res.rows[0].status, 'bad');
  assert.strictEqual(L.hasBlockingIssues(res), true);
});

check('analyze marks unchanged as warn, not blocking', function () {
  var res = L.analyze([{ index: 1, before: 'a.jpg', after: 'a.jpg' }]);
  assert.strictEqual(res.rows[0].status, 'warn');
  assert.strictEqual(L.hasBlockingIssues(res), false);
});

check('analyze passes clean plan', function () {
  var res = L.analyze([
    { index: 1, before: 'a.jpg', after: 'x.jpg' },
    { index: 2, before: 'b.jpg', after: 'y.jpg' }
  ]);
  assert.strictEqual(res.rows[0].status, 'ok');
  assert.strictEqual(res.rows[1].status, 'ok');
  assert.strictEqual(res.warnings.length, 0);
  assert.strictEqual(L.hasBlockingIssues(res), false);
});

check('toShellScript quotes and skips unchanged', function () {
  var out = L.toShellScript([
    { index: 1, before: "a b.jpg", after: "c d.jpg", status: 'ok', note: '' },
    { index: 2, before: 'same.jpg', after: 'same.jpg', status: 'warn', note: '' }
  ]);
  assert.ok(out.indexOf("mv -- 'a b.jpg' 'c d.jpg'") !== -1);
  assert.ok(out.indexOf('same.jpg') === -1);
});

check('toPowerShell quotes single quotes', function () {
  var out = L.toPowerShell([
    { index: 1, before: "it's.jpg", after: "x.jpg", status: 'ok', note: '' }
  ]);
  assert.ok(out.indexOf("Rename-Item -LiteralPath 'it''s.jpg' -NewName 'x.jpg'") !== -1);
});

check('toCsv escapes commas and quotes', function () {
  var out = L.toCsv([
    { index: 1, before: 'a,b.jpg', after: 'say "hi".jpg', status: 'ok', note: '' }
  ]);
  assert.ok(out.indexOf('"a,b.jpg"') !== -1);
  assert.ok(out.indexOf('"say ""hi"".jpg"') !== -1);
});

console.log('ok - ' + checks + ' checks passed');
