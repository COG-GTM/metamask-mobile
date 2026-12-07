import Gestures from '../helpers/Gestures';
import Selectors from '../helpers/Selectors';
import { EnableAutomaticSecurityChecksIDs } from '../../e2e/selectors/Onboarding/EnableAutomaticSecurityChecks.selectors';

class EnableAutomaticSecurityChecksScreen {
  get noThanksButton() {
    return Selectors.getXpathElementByResourceId(
      EnableAutomaticSecurityChecksIDs.NO_THANKS_BUTTON,
    );
  }
  get enableAutomaticSecurityChecksScreen() {
    return Selectors.getElementByPlatform(
      EnableAutomaticSecurityChecksIDs.CONTAINER,
    );
  }

  async tapNoThanksButton(): Promise<void> {
    const element = (await this.noThanksButton) as WebdriverIO.Element;
    await element.waitForExist({ timeout: 100000 });
    await Gestures.waitAndTap(this.noThanksButton);
  }

  async isVisible(): Promise<void> {
    await expect(this.enableAutomaticSecurityChecksScreen).toBeDisplayed();
  }
}
export default new EnableAutomaticSecurityChecksScreen();
