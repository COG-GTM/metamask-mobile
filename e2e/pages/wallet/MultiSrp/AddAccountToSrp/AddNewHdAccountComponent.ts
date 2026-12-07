import { AddNewAccountIds } from '../../../../selectors/MultiSRP/AddHdAccount.selectors';
import Matchers from '../../../../utils/Matchers';
import Gestures from '../../../../utils/Gestures';

class AddNewHdAccountComponent {
  get container() {
    return Matchers.getElementByID(AddNewAccountIds.CONTAINER);
  }

  get srpSelector() {
    return Matchers.getElementByID(AddNewAccountIds.SRP_SELECTOR);
  }

  get cancelButton() {
    return Matchers.getElementByID(AddNewAccountIds.CANCEL);
  }

  get confirmButton() {
    return Matchers.getElementByID(AddNewAccountIds.CONFIRM);
  }

  get nameInput() {
    return Matchers.getElementByID(
      AddNewAccountIds.NAME_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapSrpSelector(): Promise<void> {
    await Gestures.waitAndTap(this.srpSelector);
  }

  async tapCancel(): Promise<void> {
    await Gestures.waitAndTap(this.cancelButton);
  }

  async tapConfirm(): Promise<void> {
    await Gestures.waitAndTap(this.confirmButton);
  }

  async enterName(accountName: string): Promise<void> {
    await Gestures.clearField(this.nameInput);
    await Gestures.typeTextAndHideKeyboard(this.nameInput, accountName);
  }
}

export default new AddNewHdAccountComponent();
