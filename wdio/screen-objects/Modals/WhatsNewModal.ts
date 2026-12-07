import Gestures from '../../helpers/Gestures';
import Selectors from '../../helpers/Selectors';
import { WhatsNewModalSelectorsIDs } from '../../../e2e/selectors/Onboarding/WhatsNewModal.selectors';

class WhatsNewModal {
  // Selectors (JS) infers `undefined` for unknown platforms; the modal only runs on iOS/Android.
  get container(): Promise<WebdriverIO.Element> {
    return Selectors.getXpathElementByResourceId(
      WhatsNewModalSelectorsIDs.CONTAINER,
    ) as Promise<WebdriverIO.Element>;
  }

  get closeButton() {
    return Selectors.getXpathElementByResourceId(
      WhatsNewModalSelectorsIDs.CLOSE_BUTTON,
    );
  }

  async waitForDisplay(): Promise<void> {
    const element = await this.container;
    await element.waitForDisplayed();
  }

  async waitForDisappear(): Promise<void> {
    const element = await this.container;
    await element.waitForExist({ reverse: true });
  }

  async tapCloseButton(): Promise<void> {
    await Gestures.waitAndTap(this.closeButton);
  }
}

export default new WhatsNewModal();
