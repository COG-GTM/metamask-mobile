import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import {
  SettingsViewSelectorsIDs,
  SettingsViewSelectorsText,
} from '../../selectors/Settings/SettingsView.selectors';
import { CommonSelectorsText } from '../../selectors/Common.selectors';

class SettingsView {
  get generalSettingsButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.GENERAL,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get advancedButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.ADVANCED,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get contactsSettingsButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.CONTACTS,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get securityAndPrivacyButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.SECURITY,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get networksButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.NETWORKS,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get notificationsButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.NOTIFICATIONS,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get aesCryptoTestForm(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.AES_CRYPTO_TEST_FORM,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get lockSettingsButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.LOCK,
    ) as Promise<Detox.IndexableNativeElement>;
  }
  get contactSupportButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.CONTACT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get contactSupportSectionTitle(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      SettingsViewSelectorsText.CONTACT_SUPPORT_TITLE,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get backupAndSyncSectionButton(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      SettingsViewSelectorsIDs.BACKUP_AND_SYNC,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get alertButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'android'
        ? Matchers.getElementByText(CommonSelectorsText.YES_ALERT_BUTTON)
        : Matchers.getElementByLabel(CommonSelectorsText.YES_ALERT_BUTTON)
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get scrollViewIdentifier() {
    return Matchers.getIdentifier(SettingsViewSelectorsIDs.SETTINGS_SCROLL_ID);
  }

  async scrollToLockButton() {
    await Gestures.scrollToElement(
      this.lockSettingsButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToContactSupportButton() {
    await Gestures.scrollToElement(
      this.contactSupportButton,
      this.scrollViewIdentifier,
    );
  }

  async scrollToAesCryptoButton() {
    await Gestures.scrollToElement(
      this.aesCryptoTestForm,
      this.scrollViewIdentifier,
    );
  }

  async tapGeneralSettings() {
    await Gestures.waitAndTap(this.generalSettingsButton);
  }

  async tapAdvancedTitle() {
    await Gestures.waitAndTap(this.advancedButton);
  }

  async tapContactsSettings() {
    await Gestures.waitAndTap(this.contactsSettingsButton);
  }

  async tapSecurityAndPrivacy() {
    await Gestures.waitAndTap(this.securityAndPrivacyButton);
  }

  async tapNetworks() {
    await Gestures.waitAndTap(this.networksButton);
  }

  async tapNotifications() {
    await Gestures.waitAndTap(this.notificationsButton);
  }

  async tapContacts() {
    await Gestures.waitAndTap(this.contactsSettingsButton);
  }

  async tapAesCryptoTestForm() {
    await Gestures.waitAndTap(this.aesCryptoTestForm);
  }

  async tapLock() {
    await this.scrollToLockButton();
    await Gestures.waitAndTap(this.lockSettingsButton);
  }
  async tapContactSupport() {
    await this.scrollToLockButton();
    await Gestures.waitAndTap(this.contactSupportButton);
  }

  async tapYesAlertButton() {
    await Gestures.tap(this.alertButton);
  }

  async tapBackupAndSync() {
    await Gestures.tap(this.backupAndSyncSectionButton);
  }
}

export default new SettingsView();
