import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import {
  AccountListBottomSheetSelectorsIDs,
} from '../../e2e/selectors/wallet/AccountListBottomSheet.selectors';

class AccountListComponent {
  get accountListContainer() {
    return Selectors.getXpathElementByResourceId(AccountListBottomSheetSelectorsIDs.ACCOUNT_LIST_ID);
  }

  get addAccountButton() {
    return Selectors.getXpathElementByResourceId(AccountListBottomSheetSelectorsIDs.ACCOUNT_LIST_ADD_BUTTON_ID);
  }

  async tapAddAccountButton(): Promise<void> {
    await Gestures.waitAndTap(this.addAccountButton);
  }

  async isComponentDisplayed(): Promise<void> {
    const container = (await this.accountListContainer) as WebdriverIO.Element;
    await container.waitForDisplayed();
  }

  async isComponentNotDisplayed(): Promise<void> {
    const element = (await this.accountListContainer) as WebdriverIO.Element;
    await element.waitForExist({ reverse: true });
  }
}

export default new AccountListComponent();
