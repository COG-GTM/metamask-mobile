import { AccountActionsBottomSheetSelectorsIDs } from '../../selectors/wallet/AccountActionsBottomSheet.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { EditAccountNameSelectorIDs } from '../../selectors/wallet/EditAccountName.selectors';
import TestHelpers from '../../helpers';
import EditAccountNameView from './EditAccountNameView';

class AccountActionsBottomSheet {
  get editAccount() {
    return Matchers.getElementByID(
      AccountActionsBottomSheetSelectorsIDs.EDIT_ACCOUNT,
    );
  }

  get showPrivateKey() {
    return Matchers.getElementByID(
      AccountActionsBottomSheetSelectorsIDs.SHOW_PRIVATE_KEY,
    );
  }

  get showSrp() {
    return Matchers.getElementByID(
      AccountActionsBottomSheetSelectorsIDs.SHOW_SECRET_RECOVERY_PHRASE,
    );
  }

  async tapEditAccount(): Promise<void> {
    await Gestures.waitAndTap(this.editAccount);
  }

  async tapShowPrivateKey(): Promise<void> {
    await Gestures.waitAndTap(this.showPrivateKey);
  }

  async tapShowSRP(): Promise<void> {
    await Gestures.waitAndTap(this.showSrp);
  }

  async renameActiveAccount(newName: string): Promise<void> {
    await this.tapEditAccount();
    await Gestures.clearField(EditAccountNameView.accountNameInput);
    await TestHelpers.typeTextAndHideKeyboard(
      EditAccountNameSelectorIDs.ACCOUNT_NAME_INPUT,
      newName,
    );
    await EditAccountNameView.tapSave();
  }
}

export default new AccountActionsBottomSheet();
