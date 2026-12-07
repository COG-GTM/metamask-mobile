import { TermsOfUseModalSelectorsIDs } from '../../selectors/Onboarding/TermsOfUseModal.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class TermsOfUseModal {
  get container() {
    return Matchers.getElementByID(TermsOfUseModalSelectorsIDs.CONTAINER);
  }

  get checkbox() {
    return Matchers.getElementByID(TermsOfUseModalSelectorsIDs.CHECKBOX);
  }

  get scrollArrowButton() {
    return Matchers.getElementByID(
      TermsOfUseModalSelectorsIDs.SCROLL_ARROW_BUTTON,
    );
  }

  get acceptButton() {
    return Matchers.getElementByID(TermsOfUseModalSelectorsIDs.ACCEPT_BUTTON);
  }

  async tapAgreeCheckBox(): Promise<void> {
    await Gestures.waitAndTap(this.checkbox);
  }

  async tapScrollEndButton(): Promise<void> {
    await Gestures.waitAndTap(this.scrollArrowButton);
  }

  async tapAcceptButton(): Promise<void> {
    await Gestures.waitAndTap(this.acceptButton);
  }
}

export default new TermsOfUseModal();
