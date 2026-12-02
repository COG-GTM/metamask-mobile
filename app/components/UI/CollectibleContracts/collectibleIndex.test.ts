import { toLowerCaseEquals } from '../../../util/general';
import { compareTokenIds } from '../../../util/tokens';
import {
  buildOwnedCollectibleIndex,
  findOwnedCollectible,
  getContractCollectibles,
  IndexableCollectible,
} from './collectibleIndex';

const legacyOwned = (collectibles: IndexableCollectible[]) =>
  collectibles.filter((c) => c.isCurrentlyOwned === true);

const legacyContractCollectibles = (
  collectibles: IndexableCollectible[],
  contractAddress: unknown,
) =>
  legacyOwned(collectibles).filter((c) =>
    toLowerCaseEquals(c.address, contractAddress),
  );

const legacyFindFavorite = (
  collectibles: IndexableCollectible[],
  favorite: IndexableCollectible,
) =>
  legacyOwned(collectibles).find(
    ({ tokenId, address }) =>
      compareTokenIds(favorite.tokenId as string, tokenId as string) &&
      favorite.address === address,
  );

const ADDRESS_A = '0x72b1FDb6443338A158DeC2FbF411B71aeB157A42';
const ADDRESS_B = '0xBC4CA0EdA7647A8aB7C2061c2E118A18a936f13D';

describe('collectibleIndex', () => {
  const collectibles: IndexableCollectible[] = [
    { address: ADDRESS_A, tokenId: '1', isCurrentlyOwned: true },
    { address: ADDRESS_A.toLowerCase(), tokenId: '2', isCurrentlyOwned: true },
    { address: ADDRESS_A, tokenId: '3', isCurrentlyOwned: false },
    { address: ADDRESS_B, tokenId: '1', isCurrentlyOwned: true },
    { address: ADDRESS_B, tokenId: 7, isCurrentlyOwned: true },
    { address: ADDRESS_B, tokenId: '1', isCurrentlyOwned: true },
    { address: undefined, tokenId: '9', isCurrentlyOwned: true },
    { address: '', tokenId: '10', isCurrentlyOwned: true },
    { address: 123, tokenId: '11', isCurrentlyOwned: true },
    { address: ADDRESS_B, tokenId: undefined, isCurrentlyOwned: true },
  ];
  const index = buildOwnedCollectibleIndex(collectibles);

  it('keeps only currently owned collectibles in original order', () => {
    expect(index.owned).toEqual(legacyOwned(collectibles));
  });

  it.each([
    ADDRESS_A,
    ADDRESS_A.toLowerCase(),
    ADDRESS_A.toUpperCase(),
    ADDRESS_B,
    '0x0000000000000000000000000000000000000000',
    undefined,
    '',
    null,
    123,
  ])('matches the legacy per-row filter for contract %p', (address) => {
    const result = getContractCollectibles(index, address);
    const expected = legacyContractCollectibles(collectibles, address);
    expect(result).toEqual(expected);
    result.forEach((collectible, i) => expect(collectible).toBe(expected[i]));
  });

  it('returns the same array instance for repeated row lookups', () => {
    expect(getContractCollectibles(index, ADDRESS_A)).toBe(
      getContractCollectibles(index, ADDRESS_A.toLowerCase()),
    );
    expect(getContractCollectibles(index, '0xdead')).toBe(
      getContractCollectibles(index, '0xbeef'),
    );
  });

  it.each([
    { address: ADDRESS_A, tokenId: '1' },
    { address: ADDRESS_A, tokenId: 1 },
    { address: ADDRESS_A.toLowerCase(), tokenId: '1' },
    { address: ADDRESS_A.toLowerCase(), tokenId: 2 },
    { address: ADDRESS_A, tokenId: '3' },
    { address: ADDRESS_B, tokenId: '1' },
    { address: ADDRESS_B, tokenId: 7 },
    { address: ADDRESS_B, tokenId: '7' },
    { address: ADDRESS_B, tokenId: undefined },
    { address: undefined, tokenId: '9' },
    { address: '', tokenId: 10 },
  ])('matches the legacy favorite lookup for %p', (favorite) => {
    expect(findOwnedCollectible(index, favorite)).toBe(
      legacyFindFavorite(collectibles, favorite),
    );
  });

  it('matches the legacy lookups on randomized input', () => {
    let seed = 42;
    const random = () => {
      seed = (seed * 1103515245 + 12345) % 2 ** 31;
      return seed / 2 ** 31;
    };
    const addresses = [ADDRESS_A, ADDRESS_A.toLowerCase(), ADDRESS_B, '0xabc'];
    const pick = <T>(values: T[]) =>
      values[Math.floor(random() * values.length)];
    const tokenId = () =>
      random() < 0.5
        ? String(Math.floor(random() * 20))
        : Math.floor(random() * 20);
    const randomCollectibles = Array.from({ length: 500 }, () => ({
      address: pick(addresses),
      tokenId: tokenId(),
      isCurrentlyOwned: random() < 0.8,
    }));
    const randomIndex = buildOwnedCollectibleIndex(randomCollectibles);

    addresses.forEach((address) =>
      expect(getContractCollectibles(randomIndex, address)).toEqual(
        legacyContractCollectibles(randomCollectibles, address),
      ),
    );
    for (let i = 0; i < 200; i++) {
      const favorite = { address: pick(addresses), tokenId: tokenId() };
      expect(findOwnedCollectible(randomIndex, favorite)).toBe(
        legacyFindFavorite(randomCollectibles, favorite),
      );
    }
  });
});
