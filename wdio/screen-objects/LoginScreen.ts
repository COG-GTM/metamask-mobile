import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import { LoginViewSelectors } from '../../e2e/selectors/wallet/LoginView.selectors';

class LoginScreen {
  get loginScreen() {
    return Selectors.getXpathElementByResourceId(LoginViewSelectors.CONTAINER);
  }

  get resetWalletButton() {
    return Selectors.getXpathElementByResourceId(LoginViewSelectors.RESET_WALLET);
  }

  get passwordInput() {
    return Selectors.getXpathElementByResourceId(LoginViewSelectors.PASSWORD_INPUT);
  }

  get unlockButton() {
    return Selectors.getXpathElementByResourceId(LoginViewSelectors.LOGIN_BUTTON_ID);
  }

  get title() {
    return Selectors.getXpathElementByResourceId(LoginViewSelectors.TITLE_ID);
  }

  get rememberMeToggle() {
    return Selectors.getXpathElementByResourceId(LoginViewSelectors.REMEMBER_ME_SWITCH);
  }

  async isLoginScreenVisible(): Promise<void> {
    await expect(await this.loginScreen).toBeDisplayed();
  }

  async waitForScreenToDisplay(): Promise<void> {
    const element = (await this.loginScreen) as WebdriverIO.Element;
    await element.waitForDisplayed({ interval: 100 });
  }

  async tapResetWalletButton(): Promise<void> {
    await Gestures.waitAndTap(this.resetWalletButton);
  }

  async typePassword(password: string): Promise<void> {
    await this.isLoginScreenVisible()
    await Gestures.typeText(this.passwordInput, password);
  }

  async tapUnlockButton(): Promise<void> {
    await Gestures.waitAndTap(this.unlockButton);
  }

  async tapTitle(): Promise<void> {
    await Gestures.waitAndTap(this.title);
  }

  async tapRememberMeToggle(): Promise<void> {
    await Gestures.waitAndTap(this.rememberMeToggle);
  }
}

export default new LoginScreen();
