import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import {
  ImportTokenViewSelectorsIDs,
  ImportTokenViewSelectorsText
} from '../../e2e/selectors/wallet/ImportTokenView.selectors';

class AddCustomImportToken {
  get customTokenAddressField() {
    return Selectors.getElementByPlatform(ImportTokenViewSelectorsIDs.ADDRESS_INPUT);
  }

  get importButton() {
    return Selectors.getXpathElementByText(ImportTokenViewSelectorsText.IMPORT_BUTTON);
  }

  get symbolField() {
    return Selectors.getElementByPlatform(ImportTokenViewSelectorsIDs.SYMBOL_INPUT);
  }

  async typeCustomTokenAddress(text: string): Promise<void> {
    await Gestures.typeText(this.customTokenAddressField, text);
  }

  async tapImportButton(): Promise<void> {
    await Gestures.waitAndTap(this.importButton);
  }

  async tapTokenSymbolField(): Promise<void> {
    await Gestures.waitAndTap(this.symbolField);
  }

  async waitForImportButtonEnabled(): Promise<void> {
    const importButton = (await this.importButton) as WebdriverIO.Element;
    await importButton.waitForEnabled();
  }

  async isTokenSymbolFieldNotNull(): Promise<void> {
    await expect(this.symbolField).not.toHaveText('GNO');
  }
}

export default new AddCustomImportToken();
