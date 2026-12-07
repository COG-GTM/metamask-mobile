import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { BuildQuoteSelectors } from '../../selectors/Ramps/BuildQuote.selectors';

class BuildQuoteView {
  get amountToBuyLabel() {
    return Matchers.getElementByText(BuildQuoteSelectors.AMOUNT_TO_BUY_LABEL);
  }

  get amountToSellLabel() {
    return Matchers.getElementByText(BuildQuoteSelectors.AMOUNT_TO_SELL_LABEL);
  }

  get getQuotesButton() {
    return Matchers.getElementByText(BuildQuoteSelectors.GET_QUOTES_BUTTON);
  }

  get cancelButton() {
    return Matchers.getElementByText(BuildQuoteSelectors.CANCEL_BUTTON_TEXT);
  }

  get selectRegionDropdown() {
    return Matchers.getElementByText(BuildQuoteSelectors.SELECT_REGION);
  }

  get selectPaymentMethodDropdown() {
    return Matchers.getElementByText(BuildQuoteSelectors.SELECT_PAYMENT_METHOD);
  }

  get selectCurrencyDropdown() {
    return Matchers.getElementByID(BuildQuoteSelectors.SELECT_CURRENCY);
  }

  get amountInput() {
    return Matchers.getElementByID(BuildQuoteSelectors.AMOUNT_INPUT);
  }

  get regionDropdown() {
    return Matchers.getElementByID(BuildQuoteSelectors.REGION_DROPDOWN);
  }

  get minLimitErrorMessage() {
    return Matchers.getElementByID(BuildQuoteSelectors.MIN_LIMIT_ERROR);
  }

  get maxLimitErrorMessage() {
    return Matchers.getElementByID(BuildQuoteSelectors.MAX_LIMIT_ERROR);
  }

  get insufficientBalanceErrorMessage() {
    return Matchers.getElementByID(
      BuildQuoteSelectors.INSUFFICIENT_BALANCE_ERROR,
    );
  }

  get keypadDeleteButton() {
    return Matchers.getElementByID(BuildQuoteSelectors.KEYPAD_DELETE_BUTTON);
  }

  get quickAmount25() {
    return Matchers.getElementByLabel('25%');
  }

  get quickAmount50() {
    return Matchers.getElementByLabel('50%');
  }

  get quickAmount75() {
    return Matchers.getElementByLabel('75%');
  }

  get quickAmountMax() {
    return Matchers.getElementByLabel('MAX');
  }

  async tapCancelButton(): Promise<void> {
    await Gestures.waitAndTap(this.cancelButton);
  }

  async selectToken(token: string): Promise<void> {
    const tokenOption = Matchers.getElementByText(token);
    await Gestures.waitAndTap(tokenOption);
  }

  async tapTokenDropdown(token: string): Promise<void> {
    const tokenOption = Matchers.getElementByText(token);
    await Gestures.waitAndTap(tokenOption);
  }

  async tapSelectRegionDropdown(): Promise<void> {
    await Gestures.waitAndTap(this.selectRegionDropdown);
  }

  async tapCurrencySelector(): Promise<void> {
    await Gestures.waitAndTap(this.selectCurrencyDropdown);
  }

  async enterAmount(amount: string): Promise<void> {
    await Gestures.waitAndTap(
      Matchers.getElementByID(BuildQuoteSelectors.AMOUNT_INPUT),
    );
    for (const digit of amount) {
      const numberButton = Matchers.getElementByText(digit);
      await Gestures.waitAndTap(numberButton);
    }
    await Gestures.waitAndTap(
      Matchers.getElementByText(BuildQuoteSelectors.DONE_BUTTON),
    );
  }

  async tapGetQuotesButton(): Promise<void> {
    await Gestures.waitAndTap(this.getQuotesButton);
  }

  async tapPaymentMethodDropdown(paymentMethod: string): Promise<void> {
    const paymentMethodOption = Matchers.getElementByText(paymentMethod);
    await Gestures.waitAndTap(paymentMethodOption);
  }

  async tapRegionSelector(): Promise<void> {
    await Gestures.waitAndTap(this.regionDropdown);
  }

  async tapKeypadDeleteButton(times: number): Promise<void> {
    await Gestures.waitAndTap(
      Matchers.getElementByID(BuildQuoteSelectors.AMOUNT_INPUT),
    );
    for (let i = 0; i < times; i++) {
      await Gestures.waitAndTap(this.keypadDeleteButton);
    }
  }

  async tapQuickAmount25(): Promise<void> {
    await Gestures.waitAndTap(this.quickAmount25);
  }

  async tapQuickAmount50(): Promise<void> {
    await Gestures.waitAndTap(this.quickAmount50);
  }

  async tapQuickAmount75(): Promise<void> {
    await Gestures.waitAndTap(this.quickAmount75);
  }

  async tapQuickAmountMax(): Promise<void> {
    await Gestures.waitAndTap(this.quickAmountMax);
  }
}

export default new BuildQuoteView();
