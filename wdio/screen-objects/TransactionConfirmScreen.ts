import Selectors from '../helpers/Selectors';
import {
  CONFIRM_TXN_AMOUNT,
  CONFIRM_TRANSACTION_BUTTON_ID,
} from './testIDs/Screens/TransactionConfirm.testIds';
import { ESTIMATED_FEE_TEST_ID } from './testIDs/Screens/TransactionSummaryScreen.testIds';
import { MAX_PRIORITY_FEE_INPUT_TEST_ID } from './testIDs/Screens/EditGasFeeScreen.testids';
import Gestures from '../helpers/Gestures';

class TransactionConfirmScreen {
  get confirmAmount() {
    return Selectors.getElementByPlatform(CONFIRM_TXN_AMOUNT);
  }

  get estimatedGasFee() {
    return Selectors.getElementByPlatform(ESTIMATED_FEE_TEST_ID);
  }

  get sendButton() {
    return Selectors.getElementByPlatform(CONFIRM_TRANSACTION_BUTTON_ID);
  }

  get estimatedGasLink() {
    return Selectors.getElementByPlatform(ESTIMATED_FEE_TEST_ID);
  }

  get suggestedGasOptions() {
    return Selectors.getElementByPlatform(MAX_PRIORITY_FEE_INPUT_TEST_ID);
  }

  async isCorrectTokenConfirm(token: string): Promise<void> {
    const confirmAmount = await this.confirmAmount;
    await confirmAmount!.waitForDisplayed();
    expect(confirmAmount).toHaveTextContaining(token);
  }

  async isCorrectTokenAmountDisplayed(amount: string): Promise<void> {
    const confirmAmount = await this.confirmAmount;
    await confirmAmount!.waitForDisplayed();
    expect(confirmAmount).toHaveTextContaining(amount);
  }

  async isConfirmScreenVisible(): Promise<void> {
    const confirmAmount = await this.confirmAmount;
    await confirmAmount!.waitForDisplayed();
  }

  async waitEstimatedGasFeeToDisplay(): Promise<void> {
    const estimatedGasFee = await this.estimatedGasFee;
    await estimatedGasFee!.waitForDisplayed();
  }

  async tapSendButton(): Promise<void> {
    await Gestures.waitAndTap(this.sendButton);
  }

  async tapEstimatedGasLink(): Promise<void> {
    await Gestures.waitAndTap(this.estimatedGasLink);
  }

  async areSuggestedGasOptionsNotVisible(): Promise<void> {
    const suggestedGasOptions = await this.suggestedGasOptions;
    await suggestedGasOptions!.waitForExist({ reverse: true });
  }

  async tapSaveGasButton(): Promise<void> {
    await Gestures.tapTextByXpath('Save');
  }
}

export default new TransactionConfirmScreen();
