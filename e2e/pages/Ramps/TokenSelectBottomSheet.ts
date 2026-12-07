import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';
import { selectTokenSelectors } from '../../selectors/Ramps/SelectToken.selectors';

// Matchers JSDoc returns NativeElement unions but Gestures JSDoc expects IndexableNativeElement; only NativeElement APIs are used.
type GestureTarget = Promise<Detox.IndexableNativeElement>;

class TokenSelectBottomSheet {
  get tokenSearchInput() {
    return Matchers.getElementByID(
      selectTokenSelectors.TOKEN_SELECT_MODAL_SEARCH_INPUT,
    );
  }

  async tapTokenByName(token: string): Promise<void> {
    await Gestures.typeTextAndHideKeyboard(
      this.tokenSearchInput as GestureTarget,
      token,
    );
    const tokenName = await Matchers.getElementByText(token, 1);
    await Gestures.waitAndTap(Promise.resolve(tokenName) as GestureTarget);
  }
}

export default new TokenSelectBottomSheet();
