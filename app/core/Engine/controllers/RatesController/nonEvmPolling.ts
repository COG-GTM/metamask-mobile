import { RatesController } from '@metamask/assets-controllers';
import type { AccountsControllerState } from '@metamask/accounts-controller';
import type { InternalAccount } from '@metamask/keyring-internal-api';
import { isEvmAccountType } from '@metamask/keyring-api';
import Logger from '../../../../util/Logger';
import type { BaseControllerMessenger } from '../../types';

/**
 * Returns whether the list contains at least one non-EVM (e.g. Bitcoin or Solana) account.
 *
 * @param accounts - Internal accounts to check.
 * @returns `true` if any account is not an EVM account type.
 */
export const hasNonEvmAccount = (accounts: InternalAccount[]): boolean =>
  accounts.some((account) => !isEvmAccountType(account.type));

const selectHasNonEvmAccount = (state: AccountsControllerState): boolean =>
  hasNonEvmAccount(Object.values(state.internalAccounts.accounts));

/**
 * Runs RatesController polling only while at least one non-EVM account exists.
 * Polling is started/stopped whenever the presence of non-EVM accounts changes.
 *
 * @param controllerMessenger - The Engine controller messenger.
 * @param ratesController - The RatesController instance to start/stop.
 * @param accountsControllerState - Current AccountsController state.
 */
export const setupNonEvmRatesPolling = (
  controllerMessenger: BaseControllerMessenger,
  ratesController: RatesController,
  accountsControllerState: AccountsControllerState,
): void => {
  let shouldPoll = selectHasNonEvmAccount(accountsControllerState);
  // Serialize start/stop so a stop issued while start() is awaiting its first fetch is not lost.
  // Each queued step applies the latest desired state, so superseded transitions are skipped.
  let pending: Promise<void> = Promise.resolve();

  const syncPolling = () => {
    pending = pending
      .then(() =>
        shouldPoll ? ratesController.start() : ratesController.stop(),
      )
      .catch((error) => {
        Logger.error(
          error as Error,
          'RatesController: Failed to update polling state',
        );
      });
  };

  if (shouldPoll) {
    syncPolling();
  }

  controllerMessenger.subscribe(
    'AccountsController:stateChange',
    (hasNonEvm: boolean) => {
      shouldPoll = hasNonEvm;
      syncPolling();
    },
    selectHasNonEvmAccount,
  );
};
