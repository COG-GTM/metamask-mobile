import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import {
  CONTACT_ADD_BUTTON,
  CONTACTS_CONTAINER_ID,
} from './testIDs/Screens/Contacts.testids';

class Contacts {
  get container() {
    return Selectors.getElementByPlatform(CONTACTS_CONTAINER_ID);
  }

  get addContactButton() {
    return Selectors.getElementByPlatform(CONTACT_ADD_BUTTON);
  }

  async waitForDisplayed(): Promise<void> {
    const screen = (await this.container) as WebdriverIO.Element;
    await screen.waitForDisplayed();
  }

  async tapAddContactButton(): Promise<void> {
    await Gestures.waitAndTap(this.addContactButton);
  }

  async tapOnText(text: string): Promise<void> {
    await Gestures.tapTextByXpath(text);
  }
}

export default new Contacts();
