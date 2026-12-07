import {
  NetworksViewSelectorsIDs,
  NetworkViewSelectorsText,
} from '../../selectors/Settings/NetworksView.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { NetworkListModalSelectorsIDs } from '../../selectors/Network/NetworkListModal.selectors';

class NetworkView {
  get networkContainer(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.NETWORK_CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get networkFormContainer(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get rpcContainer(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.RPC_CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addNetworkButtonForm(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworkListModalSelectorsIDs.ADD_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addRpcDropDownButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.ICON_BUTTON_RPC,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addBlockExplorerDropDownButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.ICON_BUTTON_BLOCK_EXPLORER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addBlockExplorerButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.ADD_BLOCK_EXPLORER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addRpcButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.ADD_RPC_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get noMatchingText(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      NetworkViewSelectorsText.NO_MATCHING_SEARCH_RESULTS,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get emptyPopularNetworksText(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      NetworkViewSelectorsText.EMPTY_POPULAR_NETWORKS,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get closeIcon(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.CLOSE_ICON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get deleteNetworkButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.REMOVE_NETWORK_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get networkSearchInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.SEARCH_NETWORK_INPUT_BOX_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addNetworkButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'ios'
        ? Matchers.getElementByID(NetworksViewSelectorsIDs.ADD_NETWORKS_BUTTON)
        : Matchers.getElementByLabel(
            NetworksViewSelectorsIDs.ADD_NETWORKS_BUTTON,
          )
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get customNetworkTab(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      NetworkViewSelectorsText.CUSTOM_NETWORK_TAB,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get networkNameInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.NETWORK_NAME_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get rpcURLInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.RPC_URL_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get chainIDInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.CHAIN_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get networkSymbolInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.NETWORKS_SYMBOL_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get networkBlockExplorerInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.BLOCK_EXPLORER_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get rpcAddButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.ADD_CUSTOM_NETWORK_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get blockExplorer(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByLabel(
      NetworkViewSelectorsText.BLOCK_EXPLORER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get chainIdLabel(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByLabel(
      NetworkViewSelectorsText.CHAIN_ID_LABEL,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get rpcWarningBanner(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.RPC_WARNING_BANNER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get customNetworkList(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      NetworksViewSelectorsIDs.CUSTOM_NETWORK_LIST,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get removeNetwork(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      NetworkViewSelectorsText.REMOVE_NETWORK,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get saveButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      NetworkViewSelectorsText.SAVE_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async getnetworkName(
    networkName: string,
  ): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      networkName,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  async tapAddNetworkButton() {
    await Gestures.waitAndTap(this.addNetworkButton);
  }

  async tapAddNetworkFormButton() {
    await Gestures.waitAndTap(this.addNetworkButtonForm);
  }

  async tapRpcDropDownButton() {
    await Gestures.waitAndTap(this.addRpcDropDownButton);
  }

  async tapBlockExplorerDownButton() {
    await Gestures.waitAndTap(this.addBlockExplorerDropDownButton);
  }

  async tapBlockExplorerButton() {
    await Gestures.waitAndTap(this.addBlockExplorerButton);
  }

  async tapAddRpcButton() {
    await Gestures.waitAndTap(this.addRpcButton);
  }

  async switchToCustomNetworks() {
    await Gestures.waitAndTap(this.customNetworkTab);
  }

  async tapNetworkByName(networkName: string) {
    const network = this.getnetworkName(networkName);
    await Gestures.waitAndTap(network);
  }

  async SearchNetworkName(networkName: string) {
    await Gestures.typeTextAndHideKeyboard(
      this.networkSearchInput,
      networkName,
    );
  }
  async longPressToRemoveNetwork(networkName: string) {
    const network = this.getnetworkName(networkName);
    await Gestures.tapAndLongPress(network);
    await Gestures.waitAndTap(this.removeNetwork);
  }

  async tapDeleteButton() {
    await Gestures.waitAndTap(this.deleteNetworkButton);
  }

  async tapClearSearch() {
    await Gestures.waitAndTap(this.closeIcon);
  }
  async closePopularNetwork() {
    await Gestures.waitAndTap(this.closeIcon);
  }

  // CUSTOM NETWORK SCREEN
  async typeInNetworkName(networkName: string) {
    await Gestures.typeTextAndHideKeyboard(this.networkNameInput, networkName);
  }
  async typeInRpcUrl(rPCUrl: string) {
    await Gestures.typeTextAndHideKeyboard(this.rpcURLInput, rPCUrl);
  }
  async typeInChainId(chainID: string) {
    await Gestures.typeTextAndHideKeyboard(this.chainIDInput, chainID);
  }

  async typeInNetworkSymbol(networkSymbol: string) {
    await Gestures.typeTextAndHideKeyboard(
      this.networkSymbolInput,
      networkSymbol,
    );
  }

  async typeInNetworkBlockExplorer(networkBlockExplorer: string) {
    await Gestures.typeTextAndHideKeyboard(
      this.networkBlockExplorerInput,
      networkBlockExplorer,
    );
  }

  async clearRpcInputBox() {
    await Gestures.clearField(this.rpcURLInput);
  }

  async tapRpcNetworkAddButton() {
    await Gestures.waitAndTap(this.rpcAddButton);
  }

  async tapChainIDLabel() {
    // Because in bitrise the keyboard is blocking the "Add" CTA
    await Gestures.waitAndTap(this.chainIdLabel);
  }

  async tapSave() {
    device.getPlatform() === 'ios'
      ? await (async () => {
          //swipe to dismiss iOS keypad
          await Gestures.swipe(this.chainIDInput, 'up', 'fast', 0.3);
          await Gestures.doubleTap(this.saveButton);
        })()
      : await Gestures.waitAndTap(this.saveButton);
  }
}

export default new NetworkView();
