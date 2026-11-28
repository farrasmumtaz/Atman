import { collectionCopy } from '@/content/copy';
import { products, type Product } from '@/content/products';

export type CollectionItem = Product;

export const collection: readonly CollectionItem[] = products;
export const discoverySet = collectionCopy.discoverySet;
