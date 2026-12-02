import {
  KeyringControllerState,
  KeyringTypes,
} from '@metamask/keyring-controller';
import {
  selectKeyrings,
  selectFlattenedKeyringAccounts,
  selectIsUnlocked,
  hasMultipleHDKeyrings,
} from './index';
import { RootState } from '../../reducers';
import {
  MOCK_KEYRINGS,
  MOCK_SIMPLE_ACCOUNTS,
  MOCK_QR_ACCOUNTS,
  MOCK_HD_ACCOUNTS,
  MOCK_KEYRINGS_WITH_METADATA,
  MOCK_KEYRING_CONTROLLER,
} from './testUtils';

describe('KeyringController Selectors', () => {
  describe('selectKeyrings', () => {
    it('returns keyrings', () => {
      expect(
        selectKeyrings({
          engine: {
            backgroundState: {
              KeyringController: MOCK_KEYRING_CONTROLLER,
            },
          },
        } as RootState),
      ).toEqual(MOCK_KEYRINGS_WITH_METADATA);
    });
  });
  describe('selectFlattenedKeyringAccounts', () => {
    it('returns flattened keyring accounts', () => {
      const expectedOrderedKeyringAccounts = [
        ...MOCK_SIMPLE_ACCOUNTS,
        ...MOCK_QR_ACCOUNTS,
        ...MOCK_HD_ACCOUNTS,
      ];
      expect(
        selectFlattenedKeyringAccounts({
          engine: {
            backgroundState: {
              KeyringController: MOCK_KEYRING_CONTROLLER,
            },
          },
        } as RootState),
      ).toEqual(expectedOrderedKeyringAccounts);
    });
  });
  describe('selectIsUnlocked', () => {
    it('returns isUnlocked', () => {
      expect(
        selectIsUnlocked({
          engine: {
            backgroundState: {
              KeyringController: MOCK_KEYRING_CONTROLLER,
            },
          },
        } as RootState),
      ).toEqual(MOCK_KEYRING_CONTROLLER.isUnlocked);
    });
  });
  describe('selectIsUnlocked memoization', () => {
    const buildState = (keyringControllerState: KeyringControllerState) =>
      ({
        engine: {
          backgroundState: {
            KeyringController: keyringControllerState,
          },
        },
      } as RootState);

    const withVaultReadCounter = (
      isUnlocked: boolean,
      counter: { reads: number },
    ) => {
      const keyringControllerState = {
        ...MOCK_KEYRING_CONTROLLER,
        isUnlocked,
      } as KeyringControllerState;
      Object.defineProperty(keyringControllerState, 'vault', {
        enumerable: true,
        get: () => {
          counter.reads += 1;
          return 'encrypted-vault-ciphertext';
        },
      });
      return keyringControllerState;
    };

    it('does not deep-compare the KeyringController state (vault) when its reference changes', () => {
      const counter = { reads: 0 };
      selectIsUnlocked(buildState(withVaultReadCounter(true, counter)));
      selectIsUnlocked(buildState(withVaultReadCounter(true, counter)));
      selectIsUnlocked(buildState(withVaultReadCounter(false, counter)));
      expect(counter.reads).toBe(0);
    });

    it('tracks isUnlocked across KeyringController state changes', () => {
      const counter = { reads: 0 };
      expect(
        selectIsUnlocked(buildState(withVaultReadCounter(true, counter))),
      ).toBe(true);
      expect(
        selectIsUnlocked(buildState(withVaultReadCounter(false, counter))),
      ).toBe(false);
      expect(
        selectIsUnlocked(buildState(withVaultReadCounter(true, counter))),
      ).toBe(true);
    });
  });
  describe('hasMultipleHDKeyrings', () => {
    const buildState = (keyrings: KeyringControllerState['keyrings']) =>
      ({
        engine: {
          backgroundState: {
            KeyringController: { ...MOCK_KEYRING_CONTROLLER, keyrings },
          },
        },
      } as RootState);

    it('returns false when there is a single HD keyring', () => {
      expect(hasMultipleHDKeyrings(buildState(MOCK_KEYRINGS))).toBe(false);
    });

    it('returns true when there is more than one HD keyring', () => {
      expect(
        hasMultipleHDKeyrings(
          buildState([
            ...MOCK_KEYRINGS,
            { accounts: ['0x7'], type: KeyringTypes.hd },
          ]),
        ),
      ).toBe(true);
    });

    it('updates when an HD keyring is added or removed', () => {
      expect(hasMultipleHDKeyrings(buildState(MOCK_KEYRINGS))).toBe(false);
      expect(
        hasMultipleHDKeyrings(
          buildState([
            ...MOCK_KEYRINGS,
            { accounts: ['0x7'], type: KeyringTypes.hd },
          ]),
        ),
      ).toBe(true);
      expect(hasMultipleHDKeyrings(buildState(MOCK_KEYRINGS))).toBe(false);
    });
  });
});
