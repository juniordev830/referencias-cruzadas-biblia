import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as links from '../src/links.ts';

test('endereço mantém caminho, parâmetros e âncora e abre os limites exatos da faixa', () => {
  const passage = { book: 'HB', chapter: 8, start: 8, end: 12 };
  const original = 'https://example.test/projeto/?modo=estudo&passagem=MT.4.4&passagem=MT.4.7#passagem';
  const address = new URL(links.passageAddress(original, passage));
  assert.equal(address.pathname, '/projeto/');
  assert.equal(address.searchParams.get('modo'), 'estudo');
  assert.equal(address.hash, '#passagem');
  assert.deepEqual(address.searchParams.getAll('passagem'), ['HB.8.8-12']);
  assert.deepEqual(links.passageFromSearch(address.search), passage);
  assert.equal(links.passageAddress(address.href, passage), address.href);
});

test('endereço aceita verso único e códigos sem distinção de caixa', () => {
  const passage = { book: 'DT', chapter: 8, start: 3, end: 3 };
  assert.deepEqual(links.passageFromSearch('?passagem=dt.8.3'), passage);
  assert.match(links.passageAddress('https://example.test/', passage), /\?passagem=DT\.8\.3$/);
});

test('endereço ausente, ambíguo ou inválido usa a passagem inicial', () => {
  const initial = links.connections[0].from;
  for (const search of ['', '?passagem=', '?passagem=XX.4.4', '?passagem=HB.80.8',
    '?passagem=HB.8.30', '?passagem=HB.8.12-8', '?passagem=HB.8.08',
    '?passagem=HB.8.8-', '?passagem=HB.8.8.8', '?passagem=HB.8.8&passagem=DT.8.3']) {
    assert.deepEqual(links.passageFromSearch(search), initial, search);
  }
});
