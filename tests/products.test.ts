import { test } from 'node:test';
import assert from 'node:assert/strict';
import { products, findProduct } from '../src/content/products.ts';

test('primary concept product ATMAN exposes three concept character stages without legacy variants', () => {
  assert.deepEqual(products.map((product) => product.slug), ['atman']);
  for (const product of products) {
    assert.equal(product.status, 'concept');
    assert.equal(product.subtitle, 'Signature 01');
    assert.equal(product.developmentStatus, 'Sedang dikembangkan');
    assert.deepEqual(product.notes.map((note) => note.stage), ['01 / Kesegaran', '02 / Karakter', '03 / Kesan']);
    assert.ok(product.notes.every((note) => note.title && note.tags && note.description));
    assert.equal(findProduct(product.slug), product);
  }
  assert.equal(findProduct('fajar'), undefined);
  assert.equal(findProduct('teduh'), undefined);
  assert.equal(findProduct('senja'), undefined);
  assert.equal(findProduct('hening'), undefined);
  assert.equal(findProduct('../atman'), undefined);
});
