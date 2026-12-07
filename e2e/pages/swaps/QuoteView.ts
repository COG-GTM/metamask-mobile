import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import {
  QuoteViewSelectorIDs,
  QuoteViewSelectorText,
} from '../../selectors/swaps/QuoteView.selectors';

class QuoteView {
  get getQuotes() {
    return Matchers.getElementByText(QuoteViewSelectorText.GET_QUOTES);
  }

  get cancelButton() {
    return Matchers.getElementByText(QuoteViewSelectorText.CANCEL);
  }

  get sourceToken() {
    return Matchers.getElementByID(QuoteViewSelectorIDs.SOURCE_TOKEN);
  }

  get destToken() {
    return Matchers.getElementByID(QuoteViewSelectorIDs.DEST_TOKEN);
  }

  get searchToken(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      QuoteViewSelectorIDs.SEARCH_TOKEN,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get maxSlippage() {
    return Matchers.getElementByID(QuoteViewSelectorIDs.MAX_SLIPPAGE);
  }

  async enterSwapAmount(amount: string): Promise<void> {
    // Index loop kept to preserve the original per-UTF-16-unit iteration.
    // eslint-disable-next-line @typescript-eslint/prefer-for-of
    for (let idx = 0; idx < amount.length; idx++) {
      const digitElement = Matchers.getElementByText(amount[idx]);
      await Gestures.waitAndTap(digitElement);
    }
  }

  async tapOnSelectSourceToken(): Promise<void> {
    await Gestures.waitAndTap(this.sourceToken);
  }

  async tapOnSelectDestToken(): Promise<void> {
    await Gestures.waitAndTap(this.destToken);
  }

  async tapSearchToken(): Promise<void> {
    await Gestures.waitAndTap(this.searchToken);
  }

  async typeSearchToken(symbol: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(this.searchToken, symbol);
  }

  async selectToken(symbol: string, index = 1): Promise<void> {
    const tokenElement = Matchers.getElementByText(symbol, index);
    await Gestures.waitAndTap(tokenElement);
  }

  async tapOnGetQuotes(): Promise<void> {
    await device.disableSynchronization();
    await Gestures.waitAndTap(this.getQuotes);
  }

  async tapOnCancelButton(): Promise<void> {
    await Gestures.waitAndTap(this.cancelButton);
  }
}

export default new QuoteView();
