import { SECURITY_PRIVACY_DELETE_WALLET_BUTTON } from '../../../../wdio/screen-objects/testIDs/Screens/SecurityPrivacy.testIds';
import {
  SecurityPrivacyViewSelectorsIDs,
  SecurityPrivacyViewSelectorsText,
} from '../../../selectors/Settings/SecurityAndPrivacy/SecurityPrivacyView.selectors';
import Matchers from '../../../utils/Matchers';
import Gestures from '../../../utils/Gestures';

class SecurityAndPrivacy {
  get changePasswordButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.CHANGE_PASSWORD_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get revealSecretRecoveryPhraseButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.REVEAL_SEED_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get clearPrivacyDataButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.CLEAR_PRIVACY_DATA_BUTTON,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get securityAndPrivacyHeading(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      SecurityPrivacyViewSelectorsText.SECURITY_AND_PRIVACY_HEADING,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get deleteWalletButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'ios'
        ? Matchers.getElementByID(SECURITY_PRIVACY_DELETE_WALLET_BUTTON)
        : Matchers.getElementByLabel(SECURITY_PRIVACY_DELETE_WALLET_BUTTON)
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get metaMetricsToggle(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.METAMETRICS_SWITCH,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get scrollViewIdentifier() {
    return Matchers.getIdentifier(
      SecurityPrivacyViewSelectorsIDs.SECURITY_SETTINGS_SCROLL,
    );
  }

  get autoLockSection(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.AUTO_LOCK_SECTION,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get autoLockDefault30Seconds(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      SecurityPrivacyViewSelectorsText.AUTO_LOCK_30_SECONDS,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get rememberMeToggle(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.REMEMBER_ME_TOGGLE,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get changePasswordSection(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.CHANGE_PASSWORD_CONTAINER,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get securitySettingsScroll(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.SECURITY_SETTINGS_SCROLL,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get showPrivateKey(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      'Show private key',
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get showPrivateKeyButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      // @ts-expect-error - SHOW_PRIVATE_KEY is not defined on SecurityPrivacyViewSelectorsText (pre-existing; resolves to undefined at runtime)
      SecurityPrivacyViewSelectorsText.SHOW_PRIVATE_KEY,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get backUpNow(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      SecurityPrivacyViewSelectorsText.BACK_UP_NOW,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get privacyHeader(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      SecurityPrivacyViewSelectorsText.PRIVACY_HEADING,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get clearBrowserCookiesButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      SecurityPrivacyViewSelectorsText.CLEAR_BROWSER_COOKIES,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get revealPrivateKeyButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SecurityPrivacyViewSelectorsIDs.SHOW_PRIVATE_KEY,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapRevealSecretRecoveryPhraseButton() {
    await Gestures.waitAndTap(this.revealSecretRecoveryPhraseButton);
  }

  async tapChangePasswordButton() {
    await Gestures.waitAndTap(this.changePasswordButton);
  }

  async tapDeleteWalletButton() {
    await Gestures.waitAndTap(this.deleteWalletButton);
  }

  async scrollToRevealPrivateKey() {
    await Gestures.scrollToElement(
      this.revealPrivateKeyButton,
      this.scrollViewIdentifier,
    );
  }
  async scrollToChangePasswordView() {
    await Gestures.scrollToElement(
      this.changePasswordButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToDeleteWalletButton() {
    await Gestures.scrollToElement(
      this.deleteWalletButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToTurnOnRememberMe() {
    await Gestures.scrollToElement(
      this.rememberMeToggle,
      this.scrollViewIdentifier,
    );
  }

  async scrollToClearPrivacyData() {
    await Gestures.scrollToElement(
      this.clearPrivacyDataButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToMetaMetrics() {
    await Gestures.scrollToElement(
      this.metaMetricsToggle,
      this.scrollViewIdentifier,
    );
  }

  async scrollToAutoLockSection() {
    await Gestures.scrollToElement(
      this.autoLockSection,
      this.scrollViewIdentifier,
    );
  }

  async tapAutoLock30Seconds() {
    await Gestures.waitAndTap(this.autoLockDefault30Seconds);
  }

  async tapMetaMetricsToggle() {
    await Gestures.waitAndTap(this.metaMetricsToggle);
  }
  async tapClearPrivacyData() {
    await Gestures.waitAndTap(this.clearPrivacyDataButton);
  }

  async tapTurnOnRememberMeToggle() {
    await Gestures.waitAndTap(this.rememberMeToggle);
  }

  async tapShowPrivateKeyButton() {
    await Gestures.waitAndTap(this.showPrivateKey);
  }
}

export default new SecurityAndPrivacy();
