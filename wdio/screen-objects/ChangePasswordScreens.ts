import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import { I_UNDERSTAND_BUTTON_ID } from './testIDs/Screens/WalletSetupScreen.testIds';
import { ManualBackUpStepsSelectorsIDs } from '../../e2e/selectors/Onboarding/ManualBackUpSteps.selectors';

class ChangePasswordScreens {
  get passwordInput() {
    return Selectors.getElementByPlatform(ManualBackUpStepsSelectorsIDs.CONFIRM_PASSWORD_INPUT);
  }

  get confirmButton() {
    return Selectors.getElementByPlatform(ManualBackUpStepsSelectorsIDs.SUBMIT_BUTTON);
  }

  get termsAndConditionCheckBox() {
    return Selectors.getXpathElementByResourceId(I_UNDERSTAND_BUTTON_ID);
  }

  async typePassword(text: string): Promise<void> {
    const elem = (await this.passwordInput) as WebdriverIO.Element;
    await elem.waitForDisplayed();
    await Gestures.typeText(elem, text);
  }

  async tapConfirmButton(): Promise<void> {
    // await Gestures.tap(this.buttonCONFIRM);
    await driver.hideKeyboard();
    await Gestures.waitAndTap(this.confirmButton);
    await Gestures.waitAndTap(this.confirmButton);
  }

  async tapUnderstandTerms(): Promise<void> {
    await Gestures.waitAndTap(this.termsAndConditionCheckBox);
  }
}

export default new ChangePasswordScreens();
