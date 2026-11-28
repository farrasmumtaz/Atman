import { test } from 'node:test';
import assert from 'node:assert/strict';
import { products, findProduct } from '../src/content/products.ts';

test('catalog products remain concepts with matching slugs and three complete note layers', () => {
  assert.deepEqual(products.map((product) => product.slug), ['atman', 'fajar', 'teduh']);
  assert.equal(new Set(products.map((product) => product.slug)).size, products.length);
  for (const product of products) {
    assert.equal(product.status, 'concept');
    assert.match(product.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.equal(product.slug, product.name.toLowerCase());
    assert.deepEqual(product.notes.map((note) => note.layer), ['Top notes', 'Middle notes', 'Base notes']);
    assert.ok(product.notes.every((note) => note.title && note.ingredients && note.description));
    assert.equal(findProduct(product.slug), product);
  }
  assert.equal(findProduct('senja'), undefined);
  assert.equal(findProduct('hening'), undefined);
  assert.equal(findProduct('unknown-product'), undefined);
  assert.equal(findProduct('../atman'), undefined);
});
