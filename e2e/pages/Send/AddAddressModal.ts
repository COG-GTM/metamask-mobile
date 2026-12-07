import { AddAddressModalSelectorsIDs } from '../../selectors/SendFlow/AddAddressModal.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class AddAddressModal {
  get container() {
    return Matchers.getElementByID(AddAddressModalSelectorsIDs.CONTAINER);
  }

  get aliasInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      AddAddressModalSelectorsIDs.ENTER_ALIAS_INPUT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get saveButton() {
    return device.getPlatform() === 'android'
      ? Matchers.getElementByLabel(AddAddressModalSelectorsIDs.SAVE_BUTTON)
      : Matchers.getElementByID(AddAddressModalSelectorsIDs.SAVE_BUTTON);
  }

  get title() {
    return Matchers.getElementByID(AddAddressModalSelectorsIDs.TITLE);
  }

  async typeInAlias(name: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.aliasInput, name);
  }

  async tapSaveButton(): Promise<void> {
    await Gestures.waitAndTap(this.saveButton);
  }

  async tapTitle(): Promise<void> {
    await Gestures.waitAndTap(this.title);
  }
}

export default new AddAddressModal();
