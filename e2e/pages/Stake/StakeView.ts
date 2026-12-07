import { StakeViewSelectors } from '../../selectors/Stake/StakeView.selectors';

import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class StakeView {
  get stakeContainer() {
    return Matchers.getElementByText(StakeViewSelectors.STAKE_CONTAINER);
  }

  get unstakeContainer() {
    return Matchers.getElementByText(StakeViewSelectors.UNSTAKE_CONTAINER);
  }

  get reviewButton() {
    return Matchers.getElementByText(StakeViewSelectors.REVIEW_BUTTON);
  }

  get continueButton() {
    return Matchers.getElementByText(StakeViewSelectors.CONTINUE);
  }

  async selectAmount(amount: string): Promise<void> {
    const amountButton = Matchers.getElementByText(amount);
    await Gestures.waitAndTap(amountButton);
  }

  async enterAmount(amount: string): Promise<void> {
    for (const digit of amount) {
      const digitElement = Matchers.getElementByText(digit);
      await Gestures.waitAndTap(digitElement);
    }
  }

  async tapReview(): Promise<void> {
    await Gestures.waitAndTap(this.reviewButton);
  }

  async tapContinue(): Promise<void> {
    await Gestures.waitAndTap(this.continueButton);
  }
}

export default new StakeView();
