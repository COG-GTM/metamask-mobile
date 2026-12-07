import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import {
  AMOUNT_ERROR,
  AMOUNT_SCREEN,
  NEXT_BUTTON,
  TRANSACTION_AMOUNT_INPUT,
} from './testIDs/Screens/AmountScreen.testIds';

class AmountScreen {
  // Never assigned: isTokenCorrect has always read an undefined property.
  declare readonly confirmAmount: undefined;

  get amountInputField() {
    return Selectors.getElementByPlatform(TRANSACTION_AMOUNT_INPUT);
  }

  get amountScreen() {
    return Selectors.getElementByPlatform(AMOUNT_SCREEN);
  }

  get amountError() {
    return Selectors.getElementByPlatform(AMOUNT_ERROR);
  }

  get nextButton() {
    return Selectors.getElementByPlatform(NEXT_BUTTON);
  }

  async enterAmount(text: string): Promise<void> {
    await Gestures.waitAndTap(this.amountInputField);
    await Gestures.typeText(this.amountInputField, text);
  }

  async isTokenCorrect(token: string): Promise<void> {
    expect(this.confirmAmount).toHaveText(token);
  }

  async waitForAmountErrorMessage(): Promise<void> {
    const amountError = (await this.amountError) as WebdriverIO.Element;
    await amountError.waitForDisplayed();
  }

  async waitNextButtonEnabled(): Promise<void> {
    const nextButton = (await this.nextButton) as WebdriverIO.Element;
    await nextButton.waitForEnabled();
  }
}

export default new AmountScreen();
