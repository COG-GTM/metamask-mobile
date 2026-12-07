import { ChoosePasswordSelectorsIDs } from '../../selectors/Onboarding/ChoosePassword.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class CreatePasswordView {
  get container() {
    return Matchers.getElementByID(ChoosePasswordSelectorsIDs.CONTAINER_ID);
  }

  get newPasswordInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      ChoosePasswordSelectorsIDs.NEW_PASSWORD_INPUT_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get confirmPasswordInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      ChoosePasswordSelectorsIDs.CONFIRM_PASSWORD_INPUT_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get iUnderstandCheckbox() {
    return device.getPlatform() === 'ios'
      ? Matchers.getElementByID(
          ChoosePasswordSelectorsIDs.IOS_I_UNDERSTAND_BUTTON_ID,
        )
      : Matchers.getElementByID(
          ChoosePasswordSelectorsIDs.ANDROID_I_UNDERSTAND_BUTTON_ID,
        );
  }

  get submitButton() {
    return device.getPlatform() === 'ios'
      ? Matchers.getElementByID(ChoosePasswordSelectorsIDs.SUBMIT_BUTTON_ID)
      : Matchers.getElementByLabel(ChoosePasswordSelectorsIDs.SUBMIT_BUTTON_ID);
  }

  async enterPassword(password: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.newPasswordInput, password);
  }

  async reEnterPassword(password: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.confirmPasswordInput, password);
  }

  async tapIUnderstandCheckBox(): Promise<void> {
    await Gestures.waitAndTap(this.iUnderstandCheckbox);
  }

  async tapCreatePasswordButton(): Promise<void> {
    await Gestures.waitAndTap(this.submitButton);
  }
}

export default new CreatePasswordView();
