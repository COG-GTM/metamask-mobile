import Selectors from '../helpers/Selectors';

class ActivityScreen {

  async isTransactionDisplayed(text: string): Promise<void> {
    await expect(Selectors.getXpathElementByText(text)).toBeDisplayed();
  }
}

export default new ActivityScreen();
