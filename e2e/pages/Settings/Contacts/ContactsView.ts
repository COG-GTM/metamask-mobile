import TestHelpers from '../../../helpers';
import { ContactsViewSelectorIDs } from '../../../selectors/Settings/Contacts/ContacsView.selectors';
import Matchers from '../../../utils/Matchers';
import Gestures from '../../../utils/Gestures';

class ContactsView {
  get container(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      ContactsViewSelectorIDs.CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'ios'
        ? Matchers.getElementByID(ContactsViewSelectorIDs.ADD_BUTTON)
        : Matchers.getElementByLabel(ContactsViewSelectorIDs.ADD_BUTTON)
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapOnAlias(alias: string) {
    const contactAlias = Matchers.getElementByText(alias);
    await Gestures.waitAndTap(contactAlias);
  }

  async tapAddContactButton() {
    await Gestures.waitAndTap(this.addButton);
  }

  async isContactAliasVisible(alias: string) {
    await TestHelpers.checkIfElementWithTextIsVisible(alias);
  }

  async isContactAliasNotVisible(alias: string) {
    await TestHelpers.checkIfElementWithTextIsNotVisible(alias);
  }
}

export default new ContactsView();
