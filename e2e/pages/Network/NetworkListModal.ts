import {
  NetworkListModalSelectorsIDs,
  NetworkListModalSelectorsText,
} from '../../selectors/Network/NetworkListModal.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import TestHelpers from '../../helpers';
import { NetworksViewSelectorsIDs } from '../../selectors/Settings/NetworksView.selectors';

// Matchers JSDoc returns NativeElement unions but Gestures JSDoc expects IndexableNativeElement; only NativeElement APIs are used.
type GestureTarget = Promise<Detox.IndexableNativeElement>;

class NetworkListModal {
  get networkScroll() {
    return Matchers.getElementByID(NetworkListModalSelectorsIDs.SCROLL);
  }

  get closeIcon() {
    return Matchers.getElementByID(NetworksViewSelectorsIDs.CLOSE_ICON);
  }

  get deleteNetworkButton() {
    return Matchers.getElementByText(
      NetworkListModalSelectorsText.DELETE_NETWORK,
    );
  }

  get addPopularNetworkButton() {
    return Matchers.getElementByText(
      NetworkListModalSelectorsText.ADD_POPULAR_NETWORK_BUTTON,
    );
  }

  get networkSearchInput() {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.SEARCH_NETWORK_INPUT_BOX_ID,
    );
  }

  get selectNetwork() {
    return Matchers.getElementByText(
      NetworkListModalSelectorsText.SELECT_NETWORK,
    );
  }

  get testNetToggle() {
    return Matchers.getElementByID(
      NetworkListModalSelectorsIDs.TEST_NET_TOGGLE,
    );
  }

  get deleteButton() {
    return Matchers.getElementByID('delete-network-button');
  }

  async getCustomNetwork(network: string, custom = false) {
    if (device.getPlatform() === 'android' || !custom) {
      return Matchers.getElementByText(network);
    }

    return Matchers.getElementByID(
      NetworkListModalSelectorsIDs.CUSTOM_NETWORK_CELL(network),
    );
  }

  async tapDeleteButton(): Promise<void> {
    await Gestures.waitAndTap(this.deleteNetworkButton);
  }

  async scrollToTopOfNetworkList(): Promise<void> {
    await Gestures.swipe(this.networkScroll as GestureTarget, 'down', 'fast');
  }

  async changeNetworkTo(networkName: string, custom?: boolean): Promise<void> {
    const elem = this.getCustomNetwork(networkName, custom);
    await TestHelpers.delay(3000);
    await Gestures.waitAndTap(elem);
    await TestHelpers.delay(3000);
  }

  async scrollToBottomOfNetworkList(): Promise<void> {
    await Gestures.swipe(this.networkScroll as GestureTarget, 'up', 'fast');
  }

  async swipeToDismissModal(): Promise<void> {
    await Gestures.swipe(
      this.selectNetwork as GestureTarget,
      'down',
      'slow',
      0.9,
    );
  }

  async tapTestNetworkSwitch(): Promise<void> {
    await Gestures.waitAndTap(this.testNetToggle);
  }

  async longPressOnNetwork(networkName: string): Promise<void> {
    const network = Matchers.getElementByText(networkName);
    await Gestures.tapAndLongPress(network as GestureTarget);
  }

  async SearchNetworkName(networkName: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(
      this.networkSearchInput as GestureTarget,
      networkName,
    );
  }

  async tapClearSearch(): Promise<void> {
    await Gestures.waitAndTap(this.closeIcon);
  }

  async tapAddNetworkButton(): Promise<void> {
    await TestHelpers.delay(3000);
    await Gestures.waitAndTap(this.addPopularNetworkButton);
  }
  async deleteNetwork(): Promise<void> {
    await Gestures.waitAndTap(this.deleteButton);
  }
}

export default new NetworkListModal();
