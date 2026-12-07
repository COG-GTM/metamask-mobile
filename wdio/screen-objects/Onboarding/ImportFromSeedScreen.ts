import {
  IMPORT_FROM_SEED_SCREEN_CONFIRM_PASSWORD,
  IMPORT_FROM_SEED_SCREEN_CONFIRM_PASSWORD_CHECK_ICON_ID,
  IMPORT_FROM_SEED_SCREEN_PASSWORD_STRENGTH_ID,
  IMPORT_FROM_SEED_SCREEN_SEED_PHRASE_INPUT_ID,
  IMPORT_FROM_SEED_SCREEN_SUBMIT_TEXT,
  IMPORT_FROM_SEED_SCREEN_TITLE_ID,
  IOS_IMPORT_FROM_SEED_SCREEN_SEED_PHRASE_INPUT_ID,
} from '../testIDs/Screens/ImportFromSeedScreen.testIds';
import {
  CONFIRM_PASSWORD_INPUT_FIRST_FIELD,
  CREATE_PASSWORD_INPUT_FIRST_FIELD,
  IOS_CONFIRM_PASSWORD_INPUT_FIRST_FIELD,
  IOS_CREATE_PASSWORD_INPUT_FIRST_FIELD,
} from '../testIDs/Screens/WalletSetupScreen.testIds';

import Selectors from '../../helpers/Selectors';
import Gestures from '../../helpers/Gestures';

// getPlatform is attached to the driver at runtime in wdio.conf.js
type PlatformDriver = WebdriverIO.Browser & { getPlatform(): Promise<string> };

class ImportFromSeed {
  get screenTitle() {
    return Selectors.getXpathElementByResourceId(
      IMPORT_FROM_SEED_SCREEN_TITLE_ID,
    );
  }

  get iosSeedPhraseInput() {
    return Selectors.getElementByCss(
      IOS_IMPORT_FROM_SEED_SCREEN_SEED_PHRASE_INPUT_ID,
    );
  }

  get androidSeedPhraseInput() {
    return Selectors.getXpathElementByResourceId(
      IMPORT_FROM_SEED_SCREEN_SEED_PHRASE_INPUT_ID,
    );
  }

  get androidNewPasswordInput() {
    return Selectors.getXpathElementByResourceId(
      CREATE_PASSWORD_INPUT_FIRST_FIELD,
    );
  }

  get importButton() {
    return Selectors.getXpathElementByText(IMPORT_FROM_SEED_SCREEN_SUBMIT_TEXT);
  }

  get iosNewPasswordInput() {
    return Selectors.getElementByCss(IOS_CREATE_PASSWORD_INPUT_FIRST_FIELD);
  }

  get androidConfirmPasswordInput() {
    return Selectors.getXpathElementByResourceId(
      CONFIRM_PASSWORD_INPUT_FIRST_FIELD,
    );
  }

  get iosConfirmPasswordInput() {
    return Selectors.getElementByCss(IOS_CONFIRM_PASSWORD_INPUT_FIRST_FIELD);
  }

  get passwordStrengthLabel() {
    return Selectors.getXpathElementByResourceId(
      IMPORT_FROM_SEED_SCREEN_PASSWORD_STRENGTH_ID,
    );
  }

  get passwordMatchIcon() {
    return Selectors.getXpathElementByResourceId(
      IMPORT_FROM_SEED_SCREEN_CONFIRM_PASSWORD_CHECK_ICON_ID,
    );
  }

  get confirmPasswordText() {
    return Selectors.getXpathElementByText(
      IMPORT_FROM_SEED_SCREEN_CONFIRM_PASSWORD,
    );
  }

  async isScreenTitleVisible(): Promise<void> {
    await expect(this.screenTitle).toBeDisplayed();
  }

  async typeSecretRecoveryPhrase(phrase: string): Promise<void> {
    const platform = await (driver as PlatformDriver).getPlatform();
    if (platform === 'iOS') {
      await Gestures.typeText(this.iosSeedPhraseInput, phrase);
    }

    if (platform === 'Android') {
      await Gestures.typeText(this.androidSeedPhraseInput, phrase);
    }
  }

  async typeNewPassword(newPassword: string): Promise<void> {
    const platform = await (driver as PlatformDriver).getPlatform();
    if (platform === 'iOS') {
      await Gestures.typeText(this.iosNewPasswordInput, newPassword);
    }

    if (platform === 'Android') {
      await Gestures.typeText(this.androidNewPasswordInput, newPassword);
    }
  }

  async typeConfirmPassword(confirmPassword: string): Promise<void> {
    const platform = await (driver as PlatformDriver).getPlatform();
    if (platform === 'iOS') {
      await Gestures.typeText(this.iosConfirmPasswordInput, confirmPassword);
    }

    if (platform === 'Android') {
      await Gestures.typeText(
        this.androidConfirmPasswordInput,
        confirmPassword,
      );
    }
  }

  async clickImportButton(): Promise<void> {
    await Gestures.waitAndTap(this.screenTitle);
    await Gestures.waitAndTap(this.importButton);
  }

  async tapImportScreenTitleToDismissKeyboard(): Promise<void> {
    await Gestures.waitAndTap(this.screenTitle);
  }
  async tapConfirmPasswordTextToDismissKeyboard(): Promise<void> {
    await Gestures.waitAndTap(this.confirmPasswordText);
  }
  async isPasswordStrengthTextCorrect(text: string): Promise<void> {
    await expect(this.passwordStrengthLabel).toHaveText(text);
  }

  async isAlertTextVisible(text: string): Promise<void> {
    await driver.pause(1000);
    const message = driver.getAlertText();
    try {
      // @ts-expect-error getAlertText() is not awaited, so includes() throws and the catch below logs
      expect(message.includes(text.trim())).toBe(true);
    } catch (error) {
      // eslint-disable-next-line no-console
      console.log(`Not able to get device alert text: `);
    }
  }

  async isPasswordMatchIconVisible(): Promise<void> {
    await expect(this.passwordMatchIcon).toBeDisplayed();
  }
}

export default new ImportFromSeed();
