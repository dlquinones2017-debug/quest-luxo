import type { SourceLook } from "./sourceRequest.ts";

export interface SourceRequestExample {
  readonly brand: string;
  readonly collection: string;
  readonly model: string;
  readonly reference: string;
  readonly src: string;
  readonly alt: string;
  readonly styles: readonly SourceLook[];
}

export function selectSourceRequestExamples(
  examples: readonly SourceRequestExample[],
  options: {
    readonly look?: SourceLook | null;
    readonly brands?: readonly string[];
    readonly limit?: number;
  } = {}
): readonly SourceRequestExample[] {
  const limit = options.limit ?? 3;
  const look = options.look && options.look !== "known-model" ? options.look : null;
  const brandFilter = options.brands?.filter(Boolean) ?? [];

  const matched = examples.filter((example) => {
    if (look && !example.styles.includes(look)) return false;
    if (brandFilter.length > 0 && !brandFilter.includes(example.brand)) return false;
    return true;
  });

  const picked: SourceRequestExample[] = [];
  const usedBrands = new Set<string>();
  const usedCollections = new Set<string>();
  const collectionKey = (example: SourceRequestExample) => `${example.brand}|${example.collection}`;

  for (const example of matched) {
    if (picked.length >= limit) break;
    if (usedCollections.has(collectionKey(example))) continue;
    if (usedBrands.has(example.brand) && matched.some((candidate) => !usedBrands.has(candidate.brand) && !usedCollections.has(collectionKey(candidate)))) {
      continue;
    }
    picked.push(example);
    usedBrands.add(example.brand);
    usedCollections.add(collectionKey(example));
  }

  if (picked.length < limit) {
    for (const example of matched) {
      if (picked.length >= limit) break;
      if (usedCollections.has(collectionKey(example))) continue;
      picked.push(example);
      usedCollections.add(collectionKey(example));
    }
  }

  return Object.freeze(picked);
}
