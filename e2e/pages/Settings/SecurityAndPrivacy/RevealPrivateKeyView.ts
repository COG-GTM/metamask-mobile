import {
  RevealSeedViewSelectorsIDs,
  RevealSeedViewSelectorsText,
} from '../../../selectors/Settings/SecurityAndPrivacy/RevealSeedView.selectors';
import Matchers from '../../../utils/Matchers';
import Gestures from '../../../utils/Gestures';

class RevealPrivateKey {
  get container(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RevealSeedViewSelectorsIDs.REVEAL_CREDENTIAL_CONTAINER_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get passwordInputToRevealCredential(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RevealSeedViewSelectorsIDs.PASSWORD_INPUT_BOX_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get passwordWarning(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RevealSeedViewSelectorsIDs.PASSWORD_WARNING_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get scrollViewIdentifier() {
    return Matchers.getIdentifier(
      RevealSeedViewSelectorsIDs.REVEAL_CREDENTIAL_SCROLL_ID,
    );
  }

  get privateKey(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      RevealSeedViewSelectorsIDs.REVEAL_CREDENTIAL_TEXT,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get revealPrivateKeyButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RevealSeedViewSelectorsIDs.REVEAL_CREDENTIAL_BUTTON_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get revealCredentialCopyToClipboardButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RevealSeedViewSelectorsIDs.REVEAL_CREDENTIAL_COPY_TO_CLIPBOARD_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get revealCredentialQRCodeTab(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      RevealSeedViewSelectorsText.REVEAL_CREDENTIAL_QR_CODE_TAB_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get revealCredentialQRCodeImage(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RevealSeedViewSelectorsIDs.REVEAL_CREDENTIAL_QR_CODE_IMAGE_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get doneButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      RevealSeedViewSelectorsText.REVEAL_CREDENTIAL_DONE,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapDoneButton() {
    await Gestures.waitAndTap(this.doneButton);
  }

  async tapToReveal() {
    await Gestures.waitAndTap(this.revealPrivateKeyButton);
  }

  async tapToCopyCredentialToClipboard() {
    await Gestures.tap(this.revealCredentialCopyToClipboardButton);
  }

  async tapToRevealPrivateCredentialQRCode() {
    await Gestures.tap(this.revealCredentialQRCodeTab);
  }

  async scrollToDone() {
    await Gestures.scrollToElement(this.doneButton, this.scrollViewIdentifier);
  }
  async enterPasswordToRevealSecretCredential(password: string) {
    await Gestures.typeTextAndHideKeyboard(
      this.passwordInputToRevealCredential,
      password,
    );
  }
}

export default new RevealPrivateKey();
