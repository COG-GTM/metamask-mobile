import {
  aesCryptoFormInputs,
  aesCryptoFormResponses,
  aesCryptoFormButtons,
  aesCryptoFormScrollIdentifier,
  accountAddress,
} from '../../selectors/Settings/AesCrypto.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class AesCryptoTestForm {
  get scrollViewIdentifier() {
    return Matchers.getIdentifier(aesCryptoFormScrollIdentifier);
  }

  // Get account address
  get accountAddress(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      accountAddress,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  // Generate salt getters
  get generateSaltBytesCountInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.saltBytesCountInput,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get generateSaltResponse(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormResponses.saltResponse,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get generateSaltButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormButtons.generateSaltButton,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  // Generate encryption key from password getters
  get generateEncryptionKeyPasswordInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.passwordInput,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get generateEncryptionKeySaltInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.saltInputForEncryptionKey,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get generateEncryptionKeyResponse(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormResponses.generateEncryptionKeyResponse,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get generateEncryptionKeyButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormButtons.generateEncryptionKeyButton,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  // Encrypt getters
  get encryptDataInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.dataInputForEncryption,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get encryptPasswordInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.passwordInputForEncryption,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get encryptResponse(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormResponses.encryptionResponse,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get encryptButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormButtons.encryptButton,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  // Decrypt getters
  get decryptPasswordInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.passwordInputForDecryption,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get decryptResponse(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormResponses.decryptionResponse,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get decryptButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormButtons.decryptButton,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  // Encrypt with key getters
  get encryptWithKeyEncryptionKeyInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.encryptionKeyInputForEncryptionWithKey,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get encryptWithKeyDataInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.dataInputForEncryptionWithKey,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get encryptWithKeyResponse(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormResponses.encryptionWithKeyResponse,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get encryptWithKeyButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormButtons.encryptWithKeyButton,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  // Decrypt with key getters
  get decryptWithKeyEncryptionKeyInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormInputs.encryptionKeyInputForDecryptionWithKey,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get decryptWithKeyResponse(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormResponses.decryptionWithKeyResponse,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get decryptWithKeyButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      aesCryptoFormButtons.decryptWithKeyButton,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async scrollUpToGenerateSalt() {
    await Gestures.scrollToElement(
      this.generateSaltBytesCountInput,
      this.scrollViewIdentifier,
      'up',
    );
  }

  async scrollUpToGenerateEncryptionKey() {
    await Gestures.scrollToElement(
      this.generateEncryptionKeyPasswordInput,
      this.scrollViewIdentifier,
      'up',
    );
  }

  async scrollToEncrypt() {
    await Gestures.scrollToElement(
      this.encryptButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToDecrypt() {
    await Gestures.scrollToElement(
      this.decryptButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToEncryptWithKey() {
    await Gestures.scrollToElement(
      this.encryptWithKeyButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToDecryptWithKey() {
    await Gestures.scrollToElement(
      this.decryptWithKeyButton,
      this.scrollViewIdentifier,
    );
  }

  async generateSalt(saltBytesCount: string) {
    await this.scrollUpToGenerateSalt();
    await Gestures.typeTextAndHideKeyboard(
      this.generateSaltBytesCountInput,
      saltBytesCount,
    );
    await Gestures.waitAndTap(this.generateSaltButton);

    const responseFieldAtts = await (
      await this.generateSaltResponse
    ).getAttributes();

    // @ts-expect-error - the label property does exist in this object.
    return responseFieldAtts.label;
  }

  async generateEncryptionKey(password: string, salt: string) {
    await this.scrollUpToGenerateEncryptionKey();
    await Gestures.typeTextAndHideKeyboard(
      this.generateEncryptionKeyPasswordInput,
      password,
    );
    await Gestures.typeTextAndHideKeyboard(
      this.generateEncryptionKeySaltInput,
      salt,
    );
    await Gestures.waitAndTap(this.generateEncryptionKeyButton);
    await Gestures.waitAndTap(this.generateEncryptionKeyResponse);

    const responseFieldAtts = await (
      await this.generateEncryptionKeyResponse
    ).getAttributes();

    // @ts-expect-error - the label property does exist in this object.
    return responseFieldAtts.label;
  }

  async encrypt(data: string, encryptionKey: string) {
    await this.scrollToEncrypt();
    await Gestures.typeTextAndHideKeyboard(this.encryptDataInput, data);
    await Gestures.typeTextAndHideKeyboard(
      this.encryptPasswordInput,
      encryptionKey,
    );
    await Gestures.waitAndTap(this.encryptButton);
  }

  async decrypt(encryptionKey: string) {
    await this.scrollToDecrypt();
    await Gestures.typeTextAndHideKeyboard(
      this.decryptPasswordInput,
      encryptionKey,
    );
    await this.scrollToDecrypt();
    await Gestures.waitAndTap(this.decryptButton);
  }

  async encryptWithKey(encryptionKey: string, data: string) {
    await this.scrollToEncryptWithKey();
    await Gestures.typeTextAndHideKeyboard(
      this.encryptWithKeyEncryptionKeyInput,
      encryptionKey,
    );
    await Gestures.typeTextAndHideKeyboard(this.encryptWithKeyDataInput, data);
    await Gestures.waitAndTap(this.encryptWithKeyButton);
  }

  async decryptWithKey(encryptionKey: string) {
    await this.scrollToDecryptWithKey();
    await Gestures.typeTextAndHideKeyboard(
      this.decryptWithKeyEncryptionKeyInput,
      encryptionKey,
    );
    await Gestures.waitAndTap(this.decryptWithKeyButton);
  }
}

export default new AesCryptoTestForm();
