import { collectionCopy, type CollectionProductCopy } from '@/content/copy';

export type CollectionItem = CollectionProductCopy;

export const collection: readonly CollectionItem[] = collectionCopy.products;
export const discoverySet = collectionCopy.discoverySet;
