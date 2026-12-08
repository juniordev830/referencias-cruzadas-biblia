import assert from 'node:assert/strict';
import test from 'node:test';
import { searchConnections, themes } from '../src/links.ts';
import type { Connection, Passage } from '../src/links.ts';

const passage: Passage = { book: 'FICT', chapter: 1, start: 2, end: 4 };
const other: Passage = { book: 'TEST', chapter: 2, start: 1, end: 1 };
const sample: Connection = {
  id: 'sintetica', from: other, to: { ...passage, start: 4, end: 5 }, theme: themes[0], note: 'Dado fictício',
};

test('distingue um resultado ocultado pelo filtro de uma passagem sem conexões', () => {
  assert.deepEqual(searchConnections(passage, themes[1], [sample]), { rows: [], hiddenByTheme: true });
  assert.deepEqual(searchConnections({ ...passage, chapter: 2 }, themes[1], [sample]), { rows: [], hiddenByTheme: false });
});

test('mantém as conexões sobrepostas, filtradas ou sem filtro', () => {
  const expected = { rows: [{ connection: sample, other }], hiddenByTheme: false };
  assert.deepEqual(searchConnections(passage, themes[0], [sample]), expected);
  assert.deepEqual(searchConnections(passage, '', [sample]), expected);
});
