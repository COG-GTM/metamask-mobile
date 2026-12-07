import Selectors from '../helpers/Selectors';
import Gestures from '../helpers/Gestures';
import {
  ToastSelectorsIDs,
  ToastSelectorsText,
} from '../../e2e/selectors/wallet/ToastModal.selectors';
import { CommonSelectorsIDs } from '../../e2e/selectors/Common.selectors';

class CommonScreen {
  get toast() {
    return Selectors.getXpathElementByResourceId(ToastSelectorsIDs.CONTAINER);
  }

  get androidProgressBar() {
    return Selectors.getElementByCss(CommonSelectorsIDs.ANDROID_PROGRESS_BAR);
  }

  get TokenNotificationTitle() {
    return Selectors.getElementByPlatform(ToastSelectorsIDs.NOTIFICATION_TITLE);
  }

  get toastCloseButton() {
    return Selectors.getXpathElementByText(ToastSelectorsText.CLOSE_BUTTON);
  }

  async waitForToastToDisplay(): Promise<void> {
    const element = (await this.toast) as WebdriverIO.Element;
    await element.waitForExist();
  }

  async tapToastCloseButton(): Promise<void> {
    await Gestures.waitAndTap(this.toastCloseButton);
  }

  async waitForToastToDisappear(): Promise<void> {
    const element = (await this.toast) as WebdriverIO.Element;
    await element.waitForExist({ reverse: true });
  }

  async waitForProgressBarToDisplay(): Promise<void> {
    const element = await this.androidProgressBar;
    await element.waitForExist();
    await element.waitForExist({ reverse: true });
  }

  async isTextDisplayed(text: string): Promise<void> {
    await expect(Selectors.getXpathElementByText(text)).toBeDisplayed();
  }

  async isTextElementNotDisplayed(text: string): Promise<void> {
    await expect(Selectors.getXpathElementByText(text)).not.toBeDisplayed();
  }

  async tapOnText(text: string): Promise<void> {
    // Taps only specified text
    await Gestures.tapTextByXpath(text);
  }

  async tapTextContains(text: string): Promise<void> {
    // Taps text that contains the string
    await Gestures.tapByTextContaining(text);
  }

  async longTapOnText(text: string): Promise<void> {
    // Taps only specified text
    await Gestures.tapTextByXpath(text, 'LONGPRESS');
  }

  async checkNoNotification(): Promise<void> {
    const notification = (await this.TokenNotificationTitle) as WebdriverIO.Element;
    await notification.waitForExist({ reverse: true });
  }
}

export default new CommonScreen();
