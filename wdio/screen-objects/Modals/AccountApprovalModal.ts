import Selectors from '../../helpers/Selectors';
import Gestures from '../../helpers/Gestures';
import { ConnectAccountBottomSheetSelectorsIDs } from '../../../e2e/selectors/Browser/ConnectAccountBottomSheet.selectors';

class AccountApprovalModal {
  get modalContainer() {
    return Selectors.getXpathElementByResourceId(
      ConnectAccountBottomSheetSelectorsIDs.CONTAINER,
    );
  }

  get connectButton() {
    return Selectors.getElementByPlatform(ConnectAccountBottomSheetSelectorsIDs.CONNECT_BUTTON);
  }

  get connectMultipleAccountsButton() {
    return Selectors.getElementByPlatform(ConnectAccountBottomSheetSelectorsIDs.SELECT_MULTI_BUTTON);
  }

  get selectAllButton() {
    return Selectors.getElementByPlatform(ConnectAccountBottomSheetSelectorsIDs.SELECT_ALL_BUTTON);
  }

  get amountInputField() {
    return Selectors.getXpathElementByText('Enter a number here');
  }

  get nextButton() {
    return Selectors.getXpathElementByText('Next');
  }

  async tapConnectMultipleAccountsButton(): Promise<void> {
    await Gestures.waitAndTap(this.connectMultipleAccountsButton);
    const element = (await this.connectMultipleAccountsButton)!;
    await element.waitForExist({ reverse: true });
  }

  async tapConnectButtonByText(): Promise<void> {
    await Gestures.tapTextByXpath('Connect'); // needed for browser specific tests
  }

  async tapConfirmButtonByText(): Promise<void> {
    await Gestures.tapTextByXpath('Confirm'); // needed for browser specific tests
  }

  async tapUseDefaultApproveByText(): Promise<void> {
    await Gestures.tapTextByXpath('Use default'); // needed for browser specific tests
  }

  async setTokenAmount(amount: string): Promise<void> {
    await Gestures.typeText(this.amountInputField, amount);
  }

  async tapNextButtonByText(): Promise<void> {
    await Gestures.waitAndTap(this.nextButton);
  }

  async tapApproveButtonByText(): Promise<void> {
    await Gestures.tapTextByXpath('Approve'); // needed for browser specific tests
  }

  async isVisible(): Promise<void> {
    const modalContainer = (await this.modalContainer)!;
    await modalContainer.waitForDisplayed();
  }

  async waitForDisappear(): Promise<void> {
    const element = (await this.modalContainer)!;
    await element.waitForExist({ reverse: true });
  }

  async tapSelectAllButton(): Promise<void> {
    const selectAllButton = (await this.selectAllButton)!;
    await selectAllButton.waitForDisplayed();
    let text = await selectAllButton.getText();
    while (text === 'Select all') {
      await selectAllButton.click();
      await driver.pause(2000);
      text = await selectAllButton.getText();
    }
  }
}

export default new AccountApprovalModal();
