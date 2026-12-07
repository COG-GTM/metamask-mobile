import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import {
  ADD_CONTACT_ADD_BUTTON,
  ADD_CONTACT_ADDRESS_INPUT,
  ADD_CONTACT_DELETE_BUTTON,
  ADD_CONTACT_NAME_INPUT,
  ADD_CONTACTS_CONTAINER_ID,
} from './testIDs/Screens/AddContact.testIds';
import { AddContactViewSelectorsIDs } from '../../e2e/selectors/Settings/Contacts/AddContactView.selectors';

class AddContacts {
  get container() {
    return Selectors.getElementByPlatform(ADD_CONTACTS_CONTAINER_ID);
  }

  get contactInputField() {
    return Selectors.getElementByPlatform(ADD_CONTACT_NAME_INPUT);
  }

  get addressInputField() {
    return Selectors.getElementByPlatform(ADD_CONTACT_ADDRESS_INPUT);
  }

  get addContactButton() {
    return Selectors.getElementByPlatform(ADD_CONTACT_ADD_BUTTON);
  }

  get deleteButton() {
    return Selectors.getElementByPlatform(ADD_CONTACT_DELETE_BUTTON);
  }

  get editButton() {
    return Selectors.getElementByPlatform(AddContactViewSelectorsIDs.EDIT_BUTTON);
  }

  async waitForDisplay(): Promise<void> {
    const element = (await this.container) as WebdriverIO.Element;
    await element.waitForDisplayed();
  }

  async tapAddContactButton(): Promise<void> {
    await Gestures.waitAndTap(this.addContactButton);
    await Gestures.waitAndTap(this.addContactButton);
  }

  async waitForAddContactButton(): Promise<void> {
    const element = (await this.addContactButton) as WebdriverIO.Element;
    await element.waitForDisplayed();
  }

  async fillContactNameField(name: string): Promise<void> {
    await Gestures.typeText(this.contactInputField, name);
    await driver.hideKeyboard();
  }

  async fillAddressField(address: string): Promise<void> {
    await Gestures.typeText(this.addressInputField, address);
    await driver.hideKeyboard();
  }

  async tapEditButton(): Promise<void> {
    await Gestures.waitAndTap(this.editButton);
  }

  async tapDeleteButton(): Promise<void> {
    await Gestures.waitAndTap(this.deleteButton);
  }
}

export default new AddContacts();
