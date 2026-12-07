import Matchers from '../../../utils/Matchers';
import Gestures from '../../../utils/Gestures';
import {
  ImportTokenViewSelectorsIDs,
  ImportTokenViewSelectorsText,
} from '../../../selectors/wallet/ImportTokenView.selectors';

class ImportTokensView {
  get searchTokenResult() {
    return Matchers.getElementByID(
      ImportTokenViewSelectorsIDs.SEARCH_TOKEN_RESULT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get nextButton() {
    return Matchers.getElementByID(ImportTokenViewSelectorsIDs.NEXT_BUTTON);
  }

  get networkInput() {
    return Matchers.getElementByID(
      ImportTokenViewSelectorsIDs.SELECT_NETWORK_BUTTON,
    );
  }

  get symbolInput() {
    return Matchers.getElementByID(
      ImportTokenViewSelectorsIDs.SYMBOL_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get tokenSymbolText() {
    return Matchers.getElementByText(ImportTokenViewSelectorsText.TOKEN_SYMBOL);
  }

  get addressInput() {
    return Matchers.getElementByID(
      ImportTokenViewSelectorsIDs.ADDRESS_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get customTokenTab() {
    return Matchers.getElementByText(
      ImportTokenViewSelectorsText.CUSTOM_TOKEN_TAB,
    );
  }

  get searchTokenBar() {
    return Matchers.getElementByID(
      ImportTokenViewSelectorsIDs.SEARCH_BAR,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapSymbolInput(): Promise<void> {
    await Gestures.waitAndTap(this.symbolInput);
  }

  async tapTokenSymbolText(): Promise<void> {
    await Gestures.waitAndTap(this.tokenSymbolText);
  }

  async scrollDownOnImportCustomTokens(): Promise<void> {
    await Gestures.swipe(this.symbolInput, 'up', 'slow', 0.6);
  }

  async typeTokenAddress(address: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.addressInput, address);
  }

  async switchToCustomTab(): Promise<void> {
    await Gestures.waitAndTap(this.customTokenTab);
  }

  async searchToken(tokenName: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.searchTokenBar, tokenName);
  }

  async tapOnToken(): Promise<void> {
    await Gestures.TapAtIndex(this.searchTokenResult, 0);
  }

  async tapOnNextButton(): Promise<void> {
    await Gestures.waitAndTap(this.nextButton);
  }

  async tapOnNetworkInput(): Promise<void> {
    await Gestures.waitAndTap(this.networkInput);
  }

  async tapNetworkOption(networkName: string): Promise<void> {
    await Gestures.waitAndTap(Matchers.getElementByText(networkName));
  }
}

export default new ImportTokensView();
