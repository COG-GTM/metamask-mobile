import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import {
  SECURITY_PRIVACY_DELETE_WALLET_BUTTON,
  SECURITY_PRIVACY_REMEMBER_ME_TOGGLE,
  SECURITY_PRIVACY_VIEW_ID,
} from './testIDs/Screens/SecurityPrivacy.testIds';

class SecurityAndPrivacyScreen {
  get rememberMeToggle() {
    return Selectors.getElementByPlatform(SECURITY_PRIVACY_REMEMBER_ME_TOGGLE);
  }

  get container() {
    return Selectors.getElementByPlatform(SECURITY_PRIVACY_VIEW_ID);
  }

  get deleteWalletButton() {
    return Selectors.getElementByPlatform(
      SECURITY_PRIVACY_DELETE_WALLET_BUTTON,
    );
  }

  async tapChangePassword(): Promise<void> {
    await Gestures.swipe({ x: 200, y: 1000 }, { x: 200, y: 200 });
    await Gestures.tapTextByXpath('Change password');
  }

  async isChangePasswordTextVisible(text: string): Promise<void> {
    const changePasswordText = await Selectors.getXpathElementByText(text);
    await expect(changePasswordText).toBeDisplayed();
  }

  async tapRememberToggle(): Promise<void> {
    const element = (await this.rememberMeToggle) as WebdriverIO.Element;
    while (!(await element.isDisplayed())) {
      await Gestures.swipeUp();
    }

    await Gestures.waitAndTap(element);
  }

  async tapDeleteWalletButton(): Promise<void> {
    const element = (await this.deleteWalletButton) as WebdriverIO.Element;
    while (!(await element.isDisplayed())) {
      await Gestures.swipeUp(0.75);
    }

    await Gestures.waitAndTap(element);
  }

  async tapToskipVideo(): Promise<void> {
    await this.isScreenDisplayed();
    await driver.pause(1000);
    await Gestures.tapByCoordinatesPercentage(12.3, 48);
    await driver.pause(1000);
    await Gestures.tapByCoordinatesPercentage(12.3, 48);
  }

  async isRememberMeToggle(value: string): Promise<void> {
    await expect(this.rememberMeToggle).toHaveText(value);
    await driver.pause(1000);
  }

  async isScreenDisplayed(): Promise<void> {
    const element = (await this.container) as WebdriverIO.Element;
    await element.waitForDisplayed({ interval: 1000 });
  }
}

export default new SecurityAndPrivacyScreen();
