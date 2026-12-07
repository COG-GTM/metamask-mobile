import {
  ClearPrivacyModalSelectorsIDs,
  ClearPrivacyModalSelectorsText,
} from '../../../selectors/Settings/SecurityAndPrivacy/ClearPrivacyModal.selectors';
import Matchers from '../../../utils/Matchers';
import Gestures from '../../../utils/Gestures';

class ClearPrivacyModal {
  get container(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      ClearPrivacyModalSelectorsIDs.CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get clearButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      ClearPrivacyModalSelectorsText.CLEAR_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get cancelButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      ClearPrivacyModalSelectorsText.CANCEL_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapClearButton() {
    await Gestures.waitAndTap(this.clearButton);
  }
}

export default new ClearPrivacyModal();
