import { ChoosePasswordSelectorsIDs } from '../../selectors/Onboarding/ChoosePassword.selectors';
import { ImportFromSeedSelectorsIDs } from '../../selectors/Onboarding/ImportFromSeed.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class ImportWalletView {
  get container() {
    return Matchers.getElementByID(ImportFromSeedSelectorsIDs.CONTAINER_ID);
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

  get seedPhraseInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      ImportFromSeedSelectorsIDs.SEED_PHRASE_INPUT_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async enterPassword(password: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.newPasswordInput, password);
  }

  async reEnterPassword(password: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.confirmPasswordInput, password);
  }

  async enterSecretRecoveryPhrase(secretRecoveryPhrase: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(
      this.seedPhraseInput,
      secretRecoveryPhrase,
    );
  }
  async clearSecretRecoveryPhraseInputBox(): Promise<void> {
    await Gestures.clearField(this.seedPhraseInput);
  }
}

export default new ImportWalletView();
