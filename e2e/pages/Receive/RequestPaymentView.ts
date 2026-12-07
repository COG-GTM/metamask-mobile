import { RequestPaymentViewSelectors } from '../../selectors/Receive/RequestPaymentView.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

class RequestPaymentView {
  get backButton() {
    return Matchers.getElementByID(RequestPaymentViewSelectors.BACK_BUTTON_ID);
  }

  get tokenSearchInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RequestPaymentViewSelectors.TOKEN_SEARCH_INPUT_BOX,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get requestAmountInput(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      RequestPaymentViewSelectors.REQUEST_AMOUNT_INPUT_BOX_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get requestPaymentContainer() {
    return Matchers.getElementByID(
      RequestPaymentViewSelectors.REQUEST_PAYMENT_CONTAINER_ID,
    );
  }

  get requestAssetList() {
    return Matchers.getElementByID(
      RequestPaymentViewSelectors.REQUEST_ASSET_LIST_ID,
    );
  }

  async tapBackButton(): Promise<void> {
    await Gestures.waitAndTap(this.backButton);
  }

  async searchForToken(token: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.tokenSearchInput, token);
  }

  async tapOnToken(token: string): Promise<void> {
    const tokenElement = Matchers.getElementByText(token, 1);
    await Gestures.waitAndTap(tokenElement);
  }

  async typeInTokenAmount(amount: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.requestAmountInput, amount);
  }
}

export default new RequestPaymentView();
