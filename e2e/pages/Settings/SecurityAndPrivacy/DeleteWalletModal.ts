import {
  DeleteWalletModalSelectorsIDs,
  DeleteWalletModalSelectorsText,
} from '../../../selectors/Settings/SecurityAndPrivacy/DeleteWalletModal.selectors';
import Matchers from '../../../utils/Matchers';
import Gestures from '../../../utils/Gestures';

class DeleteWalletModal {
  get container(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      DeleteWalletModalSelectorsIDs.CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get understandButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      DeleteWalletModalSelectorsText.UNDERSTAND_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get deleteWalletButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      DeleteWalletModalSelectorsText.DELETE_MY,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get deleteInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      DeleteWalletModalSelectorsIDs.INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapIUnderstandButton() {
    await Gestures.waitAndTap(this.understandButton);
  }

  async tapDeleteMyWalletButton() {
    await Gestures.waitAndTap(this.deleteWalletButton);
  }

  async typeDeleteInInputBox() {
    await Gestures.typeTextAndHideKeyboard(this.deleteInput, 'delete');
  }
}

export default new DeleteWalletModal();
