import TestHelpers from '../../helpers';
import Gestures from '../../utils/Gestures';
import Matchers from '../../utils/Matchers';
import { SendViewSelectorsIDs } from '../../selectors/SendFlow/SendView.selectors';
import { AddAddressModalSelectorsIDs } from '../../selectors/SendFlow/AddAddressModal.selectors';

class SendView {
  get cancelButton() {
    return Matchers.getElementByID(SendViewSelectorsIDs.SEND_CANCEL_BUTTON);
  }

  get addressInputField(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SendViewSelectorsIDs.ADDRESS_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get nextButton() {
    return device.getPlatform() === 'ios'
      ? Matchers.getElementByID(SendViewSelectorsIDs.ADDRESS_BOOK_NEXT_BUTTON)
      : Matchers.getElementByLabel(
          SendViewSelectorsIDs.ADDRESS_BOOK_NEXT_BUTTON,
        );
  }

  get backButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SendViewSelectorsIDs.SEND_BACK_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addAddressButton() {
    return Matchers.getElementByID(SendViewSelectorsIDs.ADD_ADDRESS_BUTTON);
  }

  get sendAddressConfirmation() {
    return Matchers.getElementByID(
      AddAddressModalSelectorsIDs.ADD_ADDRESS_BUTTON,
    );
  }

  get removeAddressButton() {
    return Matchers.getElementByID(SendViewSelectorsIDs.ADDRESS_REMOVE_BUTTON);
  }
  get contractWarning() {
    return Matchers.getElementByID(SendViewSelectorsIDs.ADDRESS_ERROR);
  }

  get CurrentAccountElement(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SendViewSelectorsIDs.MY_ACCOUNT_ELEMENT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get zeroBalanceWarning() {
    return Matchers.getElementByID(SendViewSelectorsIDs.NO_ETH_MESSAGE);
  }

  async tapCancelButton(): Promise<void> {
    await Gestures.waitAndTap(this.cancelButton);
  }

  async tapBackButton(): Promise<void> {
    await Gestures.TapAtIndex(this.backButton, 0);
  }

  async scrollToSavedAccount(): Promise<void> {
    await Gestures.swipe(this.CurrentAccountElement, 'up');
  }

  async tapAddressInputField(): Promise<void> {
    await Gestures.waitAndTap(this.addressInputField);
  }

  async tapAccountName(account: string): Promise<void> {
    const accountName = Matchers.getElementByText(account);
    await Gestures.waitAndTap(accountName);
  }

  async tapNextButton(): Promise<void> {
    await Gestures.waitAndTap(this.nextButton);
  }

  async inputAddress(address: string): Promise<void> {
    await Gestures.replaceTextInField(this.addressInputField, address);
  }

  async tapAddAddressToAddressBook(): Promise<void> {
    await Gestures.waitAndTap(this.addAddressButton);
  }

  async removeAddress(): Promise<void> {
    await Gestures.waitAndTap(this.removeAddressButton);
    await TestHelpers.delay(1000);
  }

  async splitAddressText(): Promise<string[]> {
    const attributes = await (
      await this.sendAddressConfirmation
    ).getAttributes();
    return await (attributes as { label: string }).label.split(' ');
  }
}
export default new SendView();
