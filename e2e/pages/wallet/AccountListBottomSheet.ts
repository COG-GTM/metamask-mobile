import { CellComponentSelectorsIDs } from '../../selectors/wallet/CellComponent.selectors';
import {
  AccountListBottomSheetSelectorsIDs,
  AccountListBottomSheetSelectorsText,
} from '../../selectors/wallet/AccountListBottomSheet.selectors';
import { WalletViewSelectorsIDs } from '../../selectors/wallet/WalletView.selectors';
import { ConnectAccountBottomSheetSelectorsIDs } from '../../selectors/Browser/ConnectAccountBottomSheet.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import TestHelpers from '../../helpers';

class AccountListBottomSheet {
  get accountList() {
    return Matchers.getElementByID(
      AccountListBottomSheetSelectorsIDs.ACCOUNT_LIST_ID,
    );
  }

  get accountTypeLabel() {
    return Matchers.getElementByID(
      AccountListBottomSheetSelectorsIDs.ACCOUNT_TYPE_LABEL,
    );
  }

  get accountTagLabel() {
    return Matchers.getElementByID(CellComponentSelectorsIDs.TAG_LABEL);
  }

  get title() {
    return Matchers.getElementByText(
      AccountListBottomSheetSelectorsText.ACCOUNTS_LIST_TITLE,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addAccountButton() {
    return Matchers.getElementByID(
      AccountListBottomSheetSelectorsIDs.ACCOUNT_LIST_ADD_BUTTON_ID,
    );
  }

  get removeAccountAlertText() {
    return Matchers.getElementByText(
      AccountListBottomSheetSelectorsText.REMOVE_IMPORTED_ACCOUNT,
    );
  }

  get connectAccountsButton() {
    return Matchers.getElementByID(
      ConnectAccountBottomSheetSelectorsIDs.SELECT_MULTI_BUTTON,
    );
  }

  async getAccountElementByAccountName(accountName: string) {
    return Matchers.getElementByIDAndLabel(
      CellComponentSelectorsIDs.BASE_TITLE,
      accountName,
    );
  }

  getSelectElement(index: number) {
    return Matchers.getElementByID(
      CellComponentSelectorsIDs.SELECT,
      index,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  getMultiselectElement(index: number) {
    return Matchers.getElementByID(
      CellComponentSelectorsIDs.MULTISELECT,
      index,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  /**
   * Retrieves the title/name of an element using the `cellbase-avatar-title` ID.
   * Note: The `select-with-menu` ID element seems to never receive the tap event,
   * so this method fetches the title/name instead.
   *
   * @param index - The index of the element to retrieve.
   * @returns The matcher for the element's title/name.
   */
  getSelectWithMenuElementName(index: number) {
    return Matchers.getElementByID(
      CellComponentSelectorsIDs.BASE_TITLE,
      index,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapEditAccountActionsAtIndex(index: number): Promise<void> {
    const accountActionsButton = Matchers.getElementByID(
      `${WalletViewSelectorsIDs.ACCOUNT_ACTIONS}-${index}`,
    );
    await Gestures.waitAndTap(accountActionsButton);
  }

  async accountNameInList(accountName: string) {
    return Matchers.getElementByText(accountName, 1);
  }
  async tapAccountIndex(index: number): Promise<void> {
    await Gestures.tap(this.getMultiselectElement(index));
  }

  async tapToSelectActiveAccountAtIndex(index: number): Promise<void> {
    await Gestures.tap(this.getSelectWithMenuElementName(index));
  }

  async longPressAccountAtIndex(index: number): Promise<void> {
    await Gestures.tapAndLongPress(this.getSelectWithMenuElementName(index));
  }

  async tapAddAccountButton(): Promise<void> {
    await Gestures.waitAndTap(this.addAccountButton);
  }

  async longPressImportedAccount(): Promise<void> {
    await Gestures.tapAndLongPress(this.getSelectElement(1));
  }

  async swipeToDismissAccountsModal(): Promise<void> {
    await Gestures.swipe(this.title, 'down', 'fast', 0.6);
    await TestHelpers.delay(2000);
  }

  async tapYesToRemoveImportedAccountAlertButton(): Promise<void> {
    await Gestures.waitAndTap(this.removeAccountAlertText);
  }

  async tapConnectAccountsButton(): Promise<void> {
    await Gestures.waitAndTap(this.connectAccountsButton);
  }
}

export default new AccountListBottomSheet();
