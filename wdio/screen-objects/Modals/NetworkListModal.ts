import Selectors from '../../helpers/Selectors';
import Gestures from '../../helpers/Gestures';

import { NETWORK_TEST_SWITCH_ID } from '../testIDs/Components/NetworkListModal.TestIds';
import { ADD_NETWORK_BUTTON } from '../testIDs/Screens/NetworksScreen.testids';
import { CellComponentSelectorsIDs } from '../../../e2e/selectors/wallet/CellComponent.selectors';
import { NetworkListModalSelectorsText } from "../../../e2e/selectors/Network/NetworkListModal.selectors";

class NetworkListModal {
  get title() {
    return Selectors.getXpathElementByText(NetworkListModalSelectorsText.SELECT_NETWORK);
  }

  get addNetworkButton() {
    return Selectors.getElementByPlatform(ADD_NETWORK_BUTTON);
  }

  get testNetworkSwitch() {
    return Selectors.getXpathElementByResourceId(NETWORK_TEST_SWITCH_ID);
  }

  get networksButton() {
    return Selectors.getXpathByContentDesc(CellComponentSelectorsIDs.SELECT);
  }

  async changeNetwork(networkName: string): Promise<void> {
    await Gestures.tapTextByXpath(networkName);
  }

  async waitForDisplayed(): Promise<void> {
    const scroll = (await this.title)!;
    await scroll.waitForDisplayed();
  }

  async waitForDisappear(): Promise<void> {
    const scroll = (await this.title)!;
    await scroll.waitForDisplayed({ reverse: true });
  }

  async tapAddNetworkButton(): Promise<void> {
    await Gestures.waitAndTap(this.addNetworkButton);
  }

  async tapTestNetworkSwitch(): Promise<void> {
    await Gestures.waitAndTap(this.testNetworkSwitch);
  }

  async isTestNetworkToggle(value: string): Promise<void> {
    await expect(this.testNetworkSwitch).toHaveTextContaining(value);
  }

  async isNetworksDisplayed(value: number): Promise<void> {
    await expect(this.networksButton).toBeElementsArrayOfSize(value);
  }
}

export default new NetworkListModal();
