import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { EditAccountNameSelectorIDs } from '../../selectors/wallet/EditAccountName.selectors';

class EditAccountNameView {
  get saveButton() {
    return Matchers.getElementByID(
      EditAccountNameSelectorIDs.EDIT_ACCOUNT_NAME_SAVE,
    );
  }
  get accountNameInput() {
    return Matchers.getElementByID(
      EditAccountNameSelectorIDs.ACCOUNT_NAME_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapSave(): Promise<void> {
    await Gestures.waitAndTap(this.saveButton);
  }

  async updateAccountName(accountName: string): Promise<void> {
    await Gestures.clearField(this.accountNameInput);
    await Gestures.typeTextAndHideKeyboard(this.accountNameInput, accountName);
  }
}

export default new EditAccountNameView();
