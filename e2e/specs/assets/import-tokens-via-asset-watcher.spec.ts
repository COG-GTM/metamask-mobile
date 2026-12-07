('use strict');
import { SmokeNetworkAbstractions } from '../../tags';
import TestHelpers from '../../helpers';
import { loginToApp } from '../../viewHelper';
import FixtureBuilder from '../../fixtures/fixture-builder';
import {
  withFixtures,
  defaultGanacheOptions,
} from '../../fixtures/fixture-helper';
import { SMART_CONTRACTS } from '../../../app/util/test/smart-contracts';

import TabBarComponent from '../../pages/wallet/TabBarComponent';
import TestDApp from '../../pages/Browser/TestDApp';
import Assertions from '../../utils/Assertions';
import AssetWatchBottomSheet from '../../pages/Transactions/AssetWatchBottomSheet';
import WalletView from '../../pages/wallet/WalletView';
import { buildPermissions } from '../../fixtures/utils';
import type ContractAddressRegistry from '../../../app/util/test/contract-address-registry';

// fixture-helper's JSDoc only declares fixture/restartDevice/launchArgs
type WithFixturesOptions = Parameters<typeof withFixtures>[0];

const ERC20_CONTRACT = SMART_CONTRACTS.HST;

describe(SmokeNetworkAbstractions('Asset Watch:'), () => {
  beforeAll(async () => {
    jest.setTimeout(170000);
    await TestHelpers.reverseServerPort();
  });

  it('Should Import ERC20 Token via Dapp', async () => {
    await withFixtures(
      {
        dapp: true,
        fixture: new FixtureBuilder()
          .withGanacheNetwork()
          .withPermissionControllerConnectedToTestDapp(
            buildPermissions(['0x539']),
          )
          .build(),
        restartDevice: true,
        ganacheOptions: defaultGanacheOptions,
        smartContract: ERC20_CONTRACT,
      } as WithFixturesOptions,
      async ({
        contractRegistry,
      }: {
        contractRegistry: ContractAddressRegistry;
      }) => {
        const hstAddress = await contractRegistry.getContractAddress(
          ERC20_CONTRACT,
        );
        await loginToApp();

        // Navigate to the browser screen
        await TabBarComponent.tapBrowser();
        await TestDApp.navigateToTestDappWithContract({
          contractAddress: hstAddress,
        });
        await TestHelpers.delay(3000); // Because loading the dapp is slow on CI

        await TestDApp.tapAddERC20TokenToWalletButton();
        await Assertions.checkIfVisible(AssetWatchBottomSheet.container);
        await AssetWatchBottomSheet.tapAddTokenButton();
        await Assertions.checkIfNotVisible(
          AssetWatchBottomSheet.container as Promise<Detox.IndexableNativeElement>,
        );

        await TabBarComponent.tapWallet();
        await Assertions.checkIfVisible(WalletView.tokenInWallet('100 TST'));
      },
    );
  });
});
