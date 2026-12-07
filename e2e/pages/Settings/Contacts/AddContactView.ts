import Matchers from '../../../utils/Matchers';
import {
  AddContactViewSelectorsIDs,
  AddContactViewSelectorsText,
} from '../../../selectors/Settings/Contacts/AddContactView.selectors';
import Gestures from '../../../utils/Gestures';

class AddContactView {
  get container(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      AddContactViewSelectorsIDs.CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'ios'
        ? Matchers.getElementByID(AddContactViewSelectorsIDs.ADD_BUTTON)
        : Matchers.getElementByLabel(AddContactViewSelectorsIDs.ADD_BUTTON)
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get editButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'ios'
        ? Matchers.getElementByID(AddContactViewSelectorsIDs.EDIT_BUTTON)
        : Matchers.getElementByLabel(AddContactViewSelectorsText.EDIT_BUTTON)
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get editContact(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      AddContactViewSelectorsText.EDIT_CONTACT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get deleteButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'ios'
        ? Matchers.getElementByID(AddContactViewSelectorsIDs.DELETE_BUTTON)
        : Matchers.getElementByLabel(AddContactViewSelectorsIDs.DELETE_BUTTON)
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get nameInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      AddContactViewSelectorsIDs.NAME_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get memoLabel(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      AddContactViewSelectorsText.MEMO,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get memoInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      AddContactViewSelectorsIDs.MEMO_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get addressInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      AddContactViewSelectorsIDs.ADDRESS_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapAddContactButton() {
    await Gestures.waitAndTap(this.addButton);
  }

  async tapEditButton() {
    await Gestures.waitAndTap(this.editButton);
  }

  async tapEditContactCTA() {
    await Gestures.waitAndTap(this.editContact); // edit CTA button after you make changes to a contact
  }

  async tapDeleteContactCTA() {
    await Gestures.waitAndTap(this.deleteButton);
  }

  async typeInName(name: string) {
    await Gestures.replaceTextInField(this.nameInput, name);
  }

  async typeInMemo(memo: string) {
    await Gestures.replaceTextInField(this.memoInput, memo);
    await Gestures.waitAndTap(this.memoLabel);
  }

  async typeInAddress(address: string) {
    await Gestures.replaceTextInField(this.addressInput, address);
  }

  async clearAddressInputBox() {
    await Gestures.clearField(this.addressInput);
  }
}

export default new AddContactView();
