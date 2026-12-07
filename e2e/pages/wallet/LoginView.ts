import { LoginViewSelectors } from '../../selectors/wallet/LoginView.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class LoginView {
  get container() {
    return Matchers.getElementByID(LoginViewSelectors.CONTAINER);
  }

  get passwordInput() {
    return Matchers.getElementByID(
      LoginViewSelectors.PASSWORD_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get resetWalletButton() {
    return Matchers.getElementByID(LoginViewSelectors.RESET_WALLET);
  }

  get rememberMeSwitch() {
    return Matchers.getElementByID(LoginViewSelectors.REMEMBER_ME_SWITCH);
  }

  async enterPassword(password: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.passwordInput, password);
  }

  async tapResetWalletButton(): Promise<void> {
    await Gestures.waitAndTap(this.resetWalletButton);
  }

  async toggleRememberMeSwitch(): Promise<void> {
    await Gestures.waitAndTap(this.rememberMeSwitch);
  }
}

export default new LoginView();
