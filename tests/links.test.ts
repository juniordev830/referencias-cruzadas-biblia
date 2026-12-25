import assert from 'node:assert/strict';
import { test } from 'node:test';
import { books } from '../src/canon.ts';
import { connections, MAX_BACKUP_BYTES, decodeBackup, encodeBackup, exportLinks, exportReferencesOnly, label, parseSavedPassages, related, sourceLink, validate } from '../src/links.ts';
import { verseCounts } from '../src/verse-counts.ts';

test('carrega referências válidas e rejeita listas com registros inválidos', () => {
  const entry = connections[0].from;
  assert.deepEqual(parseSavedPassages(JSON.stringify([entry])), [entry]);
  assert.throws(() => parseSavedPassages('null'), /Formato inválido/);
  assert.throws(() => parseSavedPassages(JSON.stringify([entry, { ...entry, chapter: 500 }])), /Formato inválido/);
});

test('numeração cobre os 66 livros e confirma cada contagem de capítulos', () => {
  assert.equal(Object.keys(verseCounts).length, 66);
  for (const book of books) assert.equal(verseCounts[book.code].length, book.chapters);
});
test('rejeita capítulo, versículo e faixa inválidos', () => {
  assert.match(validate({ book: 'MT', chapter: 29, start: 1, end: 1 }), /Capítulo/);
  assert.match(validate({ book: 'JO', chapter: 15, start: 28, end: 28 }), /versículo/);
  assert.match(validate({ book: 'JO', chapter: 15, start: 0, end: 1 }), /versículo/);
  assert.match(validate({ book: 'JO', chapter: 15, start: 3, end: 2 }), /versículo/);
});
test('conexões são navegáveis nos dois sentidos e reconhecem versos dentro de faixas', () => {
  const link = connections.find(item => item.theme === 'Aliança')!;
  assert.ok(related({ ...link.to, start: 33, end: 33 }, '').some(item => item.connection.id === link.id));
  assert.ok(related(link.from, 'Aliança').some(item => item.connection.id === link.id));
  assert.deepEqual(related(link.from, 'Promessa e fé'), []);
});
test('todas as ligações apontam para versos válidos e para a comparação das duas passagens', () => {
  assert.equal(new Set(connections.map(item => item.id)).size, connections.length);
  for (const item of connections) {
    assert.equal(validate(item.from), '');
    assert.equal(validate(item.to), '');
    assert.equal(new URL(sourceLink(item)).searchParams.get('search'), label(item.from) + '; ' + label(item.to));
  }
});
test('exportação inclui referência, tema e fonte', () => {
  const passage = connections[0].from;
  assert.match(exportLinks(passage, related(passage, '')), /Mateus 4:4[\s\S]+Deuteronômio 8:3[\s\S]+Lei e deserto[\s\S]+biblegateway/);
});

test('exportação enxuta contém somente referências visíveis sem duplicatas', () => {
  const passage = { book: 'MT', chapter: 4, start: 4, end: 4 };
  const rows = related(passage, 'Lei e deserto');
  assert.equal(rows.length, 1);
  assert.equal(exportReferencesOnly(passage, [...rows, ...rows]),
    '# Referências de Mateus 4:4\n\n- Deuteronômio 8:3\n');
  assert.equal(exportReferencesOnly(passage, related(passage, 'Promessa e fé')),
    '# Referências de Mateus 4:4\n\n');
});

test('listas salvas rejeitam duplicatas e campos extras privados', () => {
  const entry = connections[0].from;
  assert.throws(() => parseSavedPassages(JSON.stringify([entry, entry])), /Formato inválido/);
  assert.throws(() => parseSavedPassages(JSON.stringify([{ ...entry, segredo: 'privado' }])), /Formato inválido/);
});

test('listas de referências salvas rejeitam objetos com campo ausente', () => {
  assert.throws(() => parseSavedPassages('[{"book":"MT","chapter":4,"start":4}]'), /Formato inválido/);
});


test('cópias versionadas distinguem as listas, preservam referências e limitam histórico', () => {
  const entries = [connections[0].from];
  assert.deepEqual(decodeBackup(encodeBackup('favoritos', entries), 'favoritos'), entries);
  assert.throws(() => decodeBackup(encodeBackup('favoritos', entries), 'historico'), /Cópia inválida/);
  assert.throws(() => decodeBackup(JSON.stringify({version:2,kind:'favoritos',entries}), 'favoritos'), /Cópia inválida/);
  assert.throws(() => decodeBackup(encodeBackup('historico', connections.slice(0,13).map(c=>c.from)), 'historico'), /Cópia inválida/);
  assert.throws(() => decodeBackup(encodeBackup('favoritos', [...entries,...entries]), 'favoritos'), /Formato inválido/);
});


test('limita a leitura da cópia por bytes antes de interpretar o JSON', () => {
  const raw = encodeBackup('favoritos', [connections[0].from]);
  assert.deepEqual(decodeBackup(raw.padEnd(MAX_BACKUP_BYTES, ' '), 'favoritos'), [connections[0].from]);
  assert.throws(() => decodeBackup(raw.padEnd(MAX_BACKUP_BYTES + 1, ' '), 'favoritos'), /Cópia inválida/);
});
