'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
const matter = require('gray-matter');
const backmatter = require('./index.js');

test('Frontmatter is unchanged', () => {
  const input = '---\ntitle: Home\n---\nThe writing.\n';
  const front = matter(input);
  const parsed = backmatter(input);
  assert.equal(parsed.backmatter, undefined);
  assert.deepEqual(parsed.data, front.data);
  assert.equal(parsed.content, front.content);
});

test('a trailing block is Backmatter', () => {
  const parsed = backmatter('The writing comes first.\n\n---\ntitle: any metadata\n---\n');
  assert.equal(parsed.backmatter, true);
  assert.deepEqual(parsed.data, { title: 'any metadata' });
  assert.equal(parsed.content, 'The writing comes first.\n\n');
});

test('root keys combine and Frontmatter wins a clash', () => {
  const input = [
    '---',
    'title: Front',
    'author: Ada',
    'meta:',
    '  keep: front',
    '  drop: no',
    '---',
    'Body',
    '',
    '---',
    'title: Back',
    'tags:',
    '  - note',
    'meta:',
    '  keep: back',
    '  extra: yes',
    '---',
    ''
  ].join('\n');
  const parsed = backmatter(input);
  assert.equal(parsed.backmatter, true);
  assert.deepEqual(parsed.data, {
    title: 'Front',
    author: 'Ada',
    tags: ['note'],
    meta: { keep: 'front', drop: 'no' }
  });
  assert.equal(parsed.content, 'Body\n\n');
});

test('a single closing fence stays in the body', () => {
  const input = 'Thanks for reading.\n\n---\n';
  const parsed = backmatter(input);
  assert.equal(parsed.backmatter, undefined);
  assert.deepEqual(parsed.data, {});
  assert.equal(parsed.content, input);
});

test('an empty front falls through to the tail', () => {
  const input = '---\n---\nThe writing.\n\n---\ntitle: End\n---\n';
  const parsed = backmatter(input);
  assert.equal(parsed.backmatter, true);
  assert.deepEqual(parsed.data, { title: 'End' });
  assert.equal(parsed.content, 'The writing.\n\n');
});

test('a block that is the whole document is Frontmatter', () => {
  const parsed = backmatter('---\ntitle: Only\n---\n');
  assert.equal(parsed.backmatter, undefined);
  assert.deepEqual(parsed.data, { title: 'Only' });
});

test('stringify places the block at the end', () => {
  const text = backmatter.stringify('The writing comes first.\n\n', { title: 'any metadata' });
  const parsed = backmatter(text);
  assert.equal(parsed.backmatter, true);
  assert.deepEqual(parsed.data, { title: 'any metadata' });
  assert.equal(parsed.content, 'The writing comes first.\n\n');
});

test('data from one document is not in the next result', () => {
  const doc = (front) => `---\n${front}\n---\nHello.\n\n---\ntags: [note]\n---\n`;
  assert.deepEqual(backmatter(doc('draft: true')).data, { draft: true, tags: ['note'] });
  assert.deepEqual(backmatter(doc('title: Two')).data, { title: 'Two', tags: ['note'] });
});

test('stringify gives the same text each time', () => {
  const text = 'Hello again.\n---\ntitle: Two\n---\n';
  assert.equal(backmatter.stringify('Hello again.\n', { title: 'Two' }), text);
  assert.equal(backmatter.stringify('Hello again.\n', { title: 'Two' }), text);
});

test('stringify is reachable as a named export', async () => {
  // cjs-module-lexer only exports what it can see statically, so this fails
  // unless index.js assigns module.exports.stringify explicitly.
  const mod = await import('./index.js');
  assert.equal(typeof mod.default, 'function');
  assert.equal(typeof mod.stringify, 'function');
  assert.equal(
    mod.stringify('Body.\n', { a: 1 }),
    'Body.\n---\na: 1\n---\n'
  );
});

// Edge cases from the Hugo parser's conformance run (hugo/backmatter.html).
// Each file in fixtures/ is one case; both parsers must give these results.
const fs = require('node:fs');
const path = require('node:path');

const fixture = (name) =>
  backmatter(fs.readFileSync(path.join(__dirname, 'fixtures', name + '.md'), 'utf8'));

const cases = {
  'collide': {
    data: { title: 'Front title', summary: 'only at the back', meta: { from: 'front' } },
    content: '\nBody between the blocks.\n\n',
    backmatter: true
  },
  'crlf': {
    data: { title: 'CRLF' },
    content: 'Windows line endings.\n\n',
    backmatter: true
  },
  'empty-block': {
    data: {},
    content: 'A body, then an empty block.\n\n',
    backmatter: true
  },
  'fence-indented': {
    data: {},
    content: 'An indented last line is not a fence.\n\n---\ntitle: "No"\n ---\n',
    backmatter: false
  },
  'fence-trailing': {
    data: { title: 'Trailing' },
    content: 'Fences with trailing spaces.\n\n',
    backmatter: true
  },
  'hr-in-body': {
    data: { title: 'Rule in the body', date: new Date('2026-11-21') },
    content: 'The writing comes first.\n\nA rule in the middle is not the block:\n\n---\n\nMore text after the rule.\n\n',
    backmatter: true
  },
  'no-block': {
    data: {},
    content: 'Just Markdown.\n\nNo metadata at all.\n',
    backmatter: false
  },
  'no-final-newline': {
    data: { title: 'Tight' },
    content: 'No trailing newline.\n\n',
    backmatter: true
  },
  'only-block': {
    data: { title: 'Only a block' },
    content: '',
    backmatter: false
  },
  // The block may hold any YAML, so a last paragraph between two rules is
  // read as the metadata: a YAML string.
  'prose-between-rules': {
    data: 'The last paragraph.',
    content: 'Prose, a rule, prose, a rule.\n\n',
    backmatter: true
  }
};

for (const [name, want] of Object.entries(cases)) {
  test(`fixture: ${name}`, () => {
    const parsed = fixture(name);
    assert.deepEqual(parsed.data, want.data);
    assert.equal(parsed.content, want.content);
    assert.equal(Boolean(parsed.backmatter), want.backmatter);
  });
}

test('every fixture has a case', () => {
  const files = fs.readdirSync(path.join(__dirname, 'fixtures'))
    .filter((f) => f.endsWith('.md'))
    .map((f) => f.slice(0, -3))
    .sort();
  assert.deepEqual(files, Object.keys(cases).sort());
});
