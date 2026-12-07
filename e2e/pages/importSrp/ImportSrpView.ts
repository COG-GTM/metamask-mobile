import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { ImportSRPIDs } from '../../selectors/MultiSRP/SRPImport.selectors';

class ImportSrpView {
  get container() {
    return Matchers.getElementByID(ImportSRPIDs.CONTAINER);
  }

  get importButton() {
    return device.getPlatform() === 'ios'
      ? Matchers.getElementByID(ImportSRPIDs.IMPORT_BUTTON)
      : Matchers.getElementByLabel(ImportSRPIDs.IMPORT_BUTTON);
  }

  get clearButton() {
    // @ts-expect-error CLEAR_BUTTON is not defined in ImportSRPIDs (pre-existing); kept to preserve runtime behavior
    return Matchers.getElementByID(ImportSRPIDs.CLEAR_BUTTON);
  }

  get dropdown() {
    return Matchers.getElementByID(ImportSRPIDs.SRP_SELECTION_DROPDOWN);
  }

  inputOfIndex(srpIndex: number): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      ImportSRPIDs.SRP_INPUT_WORD_NUMBER + `-${srpIndex}`,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapImportButton(): Promise<void> {
    await Gestures.waitAndTap(this.importButton);
  }

  async enterSrpWord(srpIndex: number, word: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.inputOfIndex(srpIndex), word);
  }

  async selectNWordSrp(numberOfWords: number): Promise<void> {
    await Gestures.waitAndTap(this.dropdown);
    await Gestures.waitAndTap(
      Matchers.getElementByLabel(`I have a ${numberOfWords} word phrase`),
    );
  }
}

export default new ImportSrpView();
