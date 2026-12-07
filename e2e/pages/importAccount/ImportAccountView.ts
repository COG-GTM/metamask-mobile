import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { ImportAccountFromPrivateKeyIDs } from '../../selectors/ImportAccount/ImportAccountFromPrivateKey.selectors';

class ImportAccountView {
  get container() {
    return Matchers.getElementByID(ImportAccountFromPrivateKeyIDs.CONTAINER);
  }

  get importButton() {
    return device.getPlatform() === 'ios'
      ? Matchers.getElementByID(ImportAccountFromPrivateKeyIDs.IMPORT_BUTTON)
      : Matchers.getElementByLabel(
          ImportAccountFromPrivateKeyIDs.IMPORT_BUTTON,
        );
  }

  get privateKeyField(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      ImportAccountFromPrivateKeyIDs.PRIVATE_KEY_INPUT_BOX,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapImportButton(): Promise<void> {
    await Gestures.waitAndTap(this.importButton);
  }

  async enterPrivateKey(privateKey: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.privateKeyField, privateKey);
  }
}

export default new ImportAccountView();
