import { tlc, toLowerCaseEquals } from '../../../util/general';
import { compareTokenIds } from '../../../util/tokens';

export interface IndexableCollectible {
  address?: unknown;
  tokenId?: unknown;
  isCurrentlyOwned?: boolean;
}

export interface OwnedCollectibleIndex<T extends IndexableCollectible> {
  owned: T[];
  byLowerCaseAddress: Map<string, T[]>;
  byAddressAndTokenId: Map<unknown, Map<string, T>>;
}

const EMPTY_COLLECTIBLES: never[] = [];

/**
 * Indexes the currently owned collectibles once so that per-row lookups in
 * the NFT contract list are O(1) instead of a scan over every collectible.
 * Insertion order matches `collectibles.filter(...)` / `collectibles.find(...)`.
 */
export const buildOwnedCollectibleIndex = <T extends IndexableCollectible>(
  collectibles: T[],
): OwnedCollectibleIndex<T> => {
  const owned: T[] = [];
  const byLowerCaseAddress = new Map<string, T[]>();
  const byAddressAndTokenId = new Map<unknown, Map<string, T>>();

  for (const collectible of collectibles) {
    if (collectible.isCurrentlyOwned !== true) continue;
    owned.push(collectible);

    const lowerCaseAddress = collectible.address
      ? tlc(collectible.address)
      : undefined;
    if (lowerCaseAddress) {
      const group = byLowerCaseAddress.get(lowerCaseAddress);
      if (group) {
        group.push(collectible);
      } else {
        byLowerCaseAddress.set(lowerCaseAddress, [collectible]);
      }
    }

    if (typeof collectible.tokenId === 'string') {
      let byTokenId = byAddressAndTokenId.get(collectible.address);
      if (!byTokenId) {
        byTokenId = new Map<string, T>();
        byAddressAndTokenId.set(collectible.address, byTokenId);
      }
      if (!byTokenId.has(collectible.tokenId)) {
        byTokenId.set(collectible.tokenId, collectible);
      }
    }
  }

  return { owned, byLowerCaseAddress, byAddressAndTokenId };
};

/**
 * Equivalent to
 * `owned.filter((c) => toLowerCaseEquals(c.address, contractAddress))`.
 */
export const getContractCollectibles = <T extends IndexableCollectible>(
  index: OwnedCollectibleIndex<T>,
  contractAddress: unknown,
): T[] => {
  const lowerCaseAddress = contractAddress ? tlc(contractAddress) : undefined;
  if (!lowerCaseAddress) {
    return index.owned.filter((collectible) =>
      toLowerCaseEquals(collectible.address, contractAddress),
    );
  }
  return index.byLowerCaseAddress.get(lowerCaseAddress) ?? EMPTY_COLLECTIBLES;
};

/**
 * Equivalent to
 * `owned.find((c) => compareTokenIds(favorite.tokenId, c.tokenId) && favorite.address === c.address)`.
 */
export const findOwnedCollectible = <T extends IndexableCollectible>(
  index: OwnedCollectibleIndex<T>,
  favorite: IndexableCollectible,
): T | undefined => {
  const { tokenId } = favorite;
  if (typeof tokenId !== 'number' && typeof tokenId !== 'string') {
    return index.owned.find(
      (collectible) =>
        compareTokenIds(tokenId as string, collectible.tokenId as string) &&
        favorite.address === collectible.address,
    );
  }
  return index.byAddressAndTokenId.get(favorite.address)?.get(String(tokenId));
};
