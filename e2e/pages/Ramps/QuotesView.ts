import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { QuoteSelectors } from '../../selectors/Ramps/Quotes.selectors';

// Matchers JSDoc returns NativeElement unions but Gestures JSDoc expects IndexableNativeElement; only NativeElement APIs are used.
type GestureTarget = Promise<Detox.IndexableNativeElement>;

class QuotesView {
  get selectAQuoteLabel() {
    return Matchers.getElementByText(QuoteSelectors.RECOMMENDED_QUOTE);
  }

  get quoteAmountLabel() {
    return Matchers.getElementByID(QuoteSelectors.QUOTE_AMOUNT_LABEL);
  }

  get quotes() {
    return Matchers.getElementByID(QuoteSelectors.QUOTES);
  }

  async closeQuotesSection(): Promise<void> {
    await Gestures.swipe(
      this.selectAQuoteLabel as GestureTarget,
      'down',
      'fast',
      1,
      0,
      0,
    );
  }
}

export default new QuotesView();
