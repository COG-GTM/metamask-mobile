import Selectors from '../helpers/Selectors';
import Gestures from '../helpers/Gestures';
import {
  ADD_NETWORK_BUTTON,
  BLOCK_EXPLORER_FIELD,
  INPUT_CHAIN_ID_FIELD,
  INPUT_RPC_URL_FIELD,
  NAV_ANDROID_BACK_BUTTON,
  NETWORKS_SYMBOL_INPUT_FIELD,
  REMOVE_NETWORK_BUTTON,
} from './testIDs/Screens/NetworksScreen.testids';
import { NetworksViewSelectorsIDs } from '../../e2e/selectors/Settings/NetworksView.selectors';

class NetworksScreen {
  get container() {
    return Selectors.getElementByPlatform(NetworksViewSelectorsIDs.NETWORK_CONTAINER);
  }

  get getPopularNetworksTab() {
    return Selectors.getElementByPlatform('POPULAR');
  }

  get getCustomNetworks() {
    return Selectors.getElementByPlatform('CUSTOM NETWORKS');
  }

  get addNetworkButton() {
    return Selectors.getElementByPlatform(ADD_NETWORK_BUTTON);
  }

  get addCustomNetworkButton() {
    return Selectors.getElementByPlatform(NetworksViewSelectorsIDs.ADD_CUSTOM_NETWORK_BUTTON);
  }

  get networkNameInputField() {
    return Selectors.getElementByPlatform(NetworksViewSelectorsIDs.NETWORK_NAME_INPUT);
  }

  get rpcURLInputField() {
    return Selectors.getElementByPlatform(INPUT_RPC_URL_FIELD);
  }

  get inputChainIdField() {
    return Selectors.getElementByPlatform(INPUT_CHAIN_ID_FIELD);
  }

  get inputNetworkSymbolField() {
    return Selectors.getElementByPlatform(NETWORKS_SYMBOL_INPUT_FIELD);
  }

  get blockExplorerInputField() {
    return Selectors.getElementByPlatform(BLOCK_EXPLORER_FIELD);
  }

  get removeNetworkButton() {
    return Selectors.getElementByPlatform(REMOVE_NETWORK_BUTTON);
  }

  get networkScreenBackButton() {
    return Selectors.getElementByPlatform(NetworksViewSelectorsIDs.BACK_ARROW_BUTTON);
  }

  get settingsPageAndroidBackButton() {
    return Selectors.getElementByPlatform(NAV_ANDROID_BACK_BUTTON);
  }

  get saveNetworkButton() {
    return Selectors.getElementByPlatform(ADD_NETWORK_BUTTON);
  }

  get closeNetworkScreen() {
    return Selectors.getElementByPlatform(NetworksViewSelectorsIDs.CLOSE_ICON);
  }

  async waitForDisplayed(): Promise<void> {
    const element = (await this.container) as WebdriverIO.Element;
    await element.waitForDisplayed();
  }

  async isPopularNetworksTabVisible(): Promise<void> {
    const element = (await this.getPopularNetworksTab) as WebdriverIO.Element;
    await element.waitForDisplayed();
  }

  async isCustomNetworksTabVisible(): Promise<void> {
    const element = (await this.getCustomNetworks) as WebdriverIO.Element;
    await element.waitForDisplayed();
  }

  async selectNetwork(network: string): Promise<void> {
    await Gestures.tapTextByXpath(network);
  }

  async tapAndHoldNetwork(network: string): Promise<void> {
    await Gestures.tapTextByXpath(network);
  }

  async tapAddNetworkButton(): Promise<void> {
    await Gestures.waitAndTap(this.addNetworkButton);
  }

  async tapPopularNetworksTab(): Promise<void> {
    await Gestures.waitAndTap(this.getPopularNetworksTab);
  }

  async tapCustomNetworksTab(): Promise<void> {
    await Gestures.waitAndTap(this.getCustomNetworks);
  }

  async isNetworkNameVisible(): Promise<void> {
    await expect(this.networkNameInputField).toBeDisplayed();
  }

  async typeIntoNetworkName(text: string): Promise<void> {
    await Gestures.typeText(this.networkNameInputField, text);
  }

  async isRPCUrlFieldVisible(): Promise<void> {
    await expect(this.rpcURLInputField).toBeDisplayed();
  }

  async typeIntoRPCURLField(text: string): Promise<void> {
    await Gestures.typeText(this.rpcURLInputField, text);
  }

  async isChainIDInputVisible(): Promise<void> {
    await expect(this.inputChainIdField).toBeDisplayed();
  }

  async typeIntoCHAINIDInputField(text: string): Promise<void> {
    await driver.touchPerform([{ action: 'tap', options: { x: 399, y: 400 } }]); // this eliminates some flakiness. The keyboard sometimes blocks the RPC url input
    await Gestures.typeText(this.inputChainIdField, text);
  }

  async isNetworkSymbolFieldVisible(): Promise<void> {
    await expect(this.inputNetworkSymbolField).toBeDisplayed();
  }

  async typeIntoNetworkSymbol(text: string): Promise<void> {
    await Gestures.typeText(this.inputNetworkSymbolField, text);
  }

  async isBlockExplorerUrlVisible(): Promise<void> {
    await expect(this.blockExplorerInputField).toBeDisplayed();
  }

  async addButtonNetworkIsdisabled(): Promise<void> {
    await expect(this.addNetworkButton).toHaveAttrContaining(
      'clickable',
      'false',
    );
  }

  async tapCustomAddButton(): Promise<void> {
    await Gestures.waitAndTap(this.addCustomNetworkButton);
  }


  async isDeleteNetworkButtonVisible(): Promise<void> {
    await expect(this.removeNetworkButton).toBeDisplayed();
  }

  async tapDeleteNetworkButton(): Promise<void> {
    await Gestures.waitAndTap(this.removeNetworkButton);
  }

  async tapSaveNetworkButton(): Promise<void> {
    await Gestures.tap(this.saveNetworkButton);
  }

  async isSaveNetworkButtonVisible(): Promise<void> {
    await expect(this.saveNetworkButton).toBeDisplayed();
  }

  async tapRemoveNetworkButton(text: string): Promise<void> {
    await Gestures.tapTextByXpath(text);
  }

  async isButtonTextVisibleByXpath(text: string): Promise<void> {
    expect(await Selectors.getXpathElementByText(text)).toBeDisplayed();
  }

  async isNetworkRemoved(network: string): Promise<void> {
    const element = (await Selectors.getXpathElementByText(network)) as WebdriverIO.Element;
    await element.waitForExist({ reverse: true });
  }

  async tapOnNetwork(network: string): Promise<void> {
    await Gestures.tapTextByXpath(network);
  }

  async isNetworkVisible(network: string): Promise<void> {
    const networkElement = (await Selectors.getXpathElementByText(network)) as WebdriverIO.Element;
    await networkElement.waitForDisplayed();
  }

  async isNetworkNotVisible(text: string): Promise<void> {
    const networkElement = (await Selectors.getXpathElementByText(text)) as WebdriverIO.Element;
    await networkElement.waitForExist({ reverse: true });
  }

  async tapOptionInSettings(text: string): Promise<void> {
    await Gestures.tapTextByXpath(text);
  }

  async isNetworknameDisplayed(network: string): Promise<void> {
    expect(await Selectors.getXpathElementByText(network)).toBeDisplayed();
  }

  async tapBackButtonInNewScreen(): Promise<void> {
    await Gestures.waitAndTap(this.networkScreenBackButton);
  }

  async tapBackButtonInSettingsScreen(): Promise<void> {
    await Gestures.waitAndTap(this.settingsPageAndroidBackButton);
  }

  async tapCloseNetworkScreen(): Promise<void> {
    await Gestures.waitAndTap(this.closeNetworkScreen);
  }

  async tapBackButton(): Promise<void> {
    await Gestures.waitAndTap(this.networkScreenBackButton);
  }
}

export default new NetworksScreen();
