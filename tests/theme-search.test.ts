import assert from 'node:assert/strict';
import test from 'node:test';
import { searchConnections, themes } from '../src/links.ts';
import type { Connection, Passage } from '../src/links.ts';

const passage: Passage = { book: 'FICT', chapter: 1, start: 2, end: 4 };
const other: Passage = { book: 'TEST', chapter: 2, start: 1, end: 1 };
const sample: Connection = {
  id: 'sintetica', from: other, to: { ...passage, start: 4, end: 5 }, theme: themes[0], note: 'Dado fictício',
};

function counts(...values: number[]) {
  return Object.fromEntries(themes.map((theme, index) => [theme, values[index] ?? 0]));
}

test('distingue um resultado ocultado pelo filtro de uma passagem sem conexões', () => {
  assert.deepEqual(searchConnections(passage, themes[1], [sample]), { rows: [], hiddenByTheme: true, totalMatches: 1, themeCounts: counts(1) });
  assert.deepEqual(searchConnections({ ...passage, chapter: 2 }, themes[1], [sample]), { rows: [], hiddenByTheme: false, totalMatches: 0, themeCounts: counts() });
});

test('mantém as conexões sobrepostas, filtradas ou sem filtro', () => {
  const expected = { rows: [{ connection: sample, other }], hiddenByTheme: false, totalMatches: 1, themeCounts: counts(1) };
  assert.deepEqual(searchConnections(passage, themes[0], [sample]), expected);
  assert.deepEqual(searchConnections(passage, '', [sample]), expected);
});

test('informa o total para distinguir o recorte parcial da lista completa', () => {
  const extra: Connection = { ...sample, id: 'outra-ficticia', theme: themes[1] };
  const source = [sample, extra];
  assert.deepEqual(searchConnections(passage, themes[0], source), {
    rows: [{ connection: sample, other }], hiddenByTheme: false, totalMatches: 2, themeCounts: counts(1, 1),
  });
  assert.deepEqual(searchConnections(passage, '', source), {
    rows: [{ connection: sample, other }, { connection: extra, other }],
    hiddenByTheme: false, totalMatches: 2, themeCounts: counts(1, 1),
  });
});

test('conta conexões por tema antes de aplicar o filtro ativo', () => {
  const extra: Connection = { ...sample, id: 'outra-ficticia', theme: themes[1] };
  const result = searchConnections(passage, themes[1], [sample, extra]);
  assert.equal(result.themeCounts[themes[0]], 1);
  assert.equal(result.themeCounts[themes[1]], 1);
  assert.equal(result.themeCounts[themes[2]], 0);
  assert.equal(result.rows.length, 1);
});
