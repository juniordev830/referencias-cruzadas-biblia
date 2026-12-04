import assert from 'node:assert/strict';
import { test } from 'node:test';
import { storeIfUnchanged } from '../src/storage.ts';

function memory(initial: string | null) {
  let value = initial;
  let writes = 0;
  return {
    getItem: () => value,
    setItem: (_key: string, next: string) => { value = next; writes++; },
    writes: () => writes,
  };
}

test('uma aba antiga não sobrescreve gravação de outra', () => {
  const storage = memory(null);
  assert.equal(storeIfUnchanged(storage, 'favoritos', null, '["A"]'), true);
  assert.equal(storeIfUnchanged(storage, 'favoritos', null, '["B"]'), false);
  assert.equal(storage.getItem(), '["A"]');
  assert.equal(storage.writes(), 1);
});

test('grava apenas mudanças que ainda usam a versão lida', () => {
  const storage = memory('["A"]');
  assert.equal(storeIfUnchanged(storage, 'favoritos', '["A"]', '["A","B"]'), true);
  assert.equal(storeIfUnchanged(storage, 'favoritos', '["A"]', '["A","B"]'), true);
  assert.equal(storage.getItem(), '["A","B"]');
  assert.equal(storage.writes(), 1);
});

test('preserva exclusões externas e dados ilegíveis que surgiram após abertura', () => {
  for (const raw of [null, '{inválido']) {
    const storage = memory(raw);
    assert.equal(storeIfUnchanged(storage, 'favoritos', '["A"]', '["A","B"]'), false);
    assert.equal(storage.getItem(), raw);
    assert.equal(storage.writes(), 0);
  }
});
