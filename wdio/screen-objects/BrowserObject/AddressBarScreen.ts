import Gestures from '../../helpers/Gestures';
import Selectors from '../../helpers/Selectors';

import {

  HOME_SUGGESTION,
  UNISWAP_SUGGESTION,

} from '../testIDs/BrowserScreen/AddressBar.testIds';

import  {
  BrowserViewSelectorsIDs,

} from '../../../e2e/selectors/Browser/BrowserView.selectors';
import { BrowserURLBarSelectorsIDs } from '../../../e2e/selectors/Browser/BrowserURLBar.selectors';

class AddressBarScreen {
  get urlCancelButton() {
    return Selectors.getXpathElementByResourceId(BrowserURLBarSelectorsIDs.CANCEL_BUTTON_ON_BROWSER_ID);
  }

  get urlModalInput() {
    return Selectors.getXpathElementByResourceId(BrowserURLBarSelectorsIDs.URL_INPUT);
  }

  get uniswapSuggestionsButton() {
    return Selectors.getXpathElementByText(UNISWAP_SUGGESTION);
  }

  get homeSuggestionsButton() {
    return Selectors.getXpathElementByText(HOME_SUGGESTION);
  }

  get urlClearIcon() {
    return Selectors.getXpathElementByResourceId(BrowserURLBarSelectorsIDs.URL_CLEAR_ICON);
  }

  async isAddressInputViewDisplayed(): Promise<void> {
    await expect(await this.urlModalInput).toBeDisplayed();
  }

  async isAddressInputViewNotDisplayed(): Promise<void> {
    await expect(await this.urlModalInput).not.toBeDisplayed();
  }

  async submitUrlWebsite(): Promise<void> {
    await driver.pressKeyCode(66);
    await driver.pause(500);
  }

  async isUrlValueContains(text: string): Promise<void> {
    await expect(this.urlModalInput).toHaveTextContaining(text);
  }

  async isUrlInputEmpty(): Promise<void> {
    await expect(this.urlModalInput).toHaveText('Search or Type URL');
  }

  async tapClearButton(): Promise<void> {
    await Gestures.waitAndTap(this.urlClearIcon);
  }

  async editUrlInput(text: string): Promise<void> {
    await Gestures.typeText(this.urlModalInput, text);
  }

  async tapUrlCancelButton(): Promise<void> {
    await Gestures.waitAndTap(this.urlCancelButton);
    const element = await this.urlCancelButton;
    await element!.waitForExist({ reverse: true });
  }

  async isUniswapSuggestionDisplayed(): Promise<void> {
    await expect(await this.uniswapSuggestionsButton).toBeDisplayed();
  }

  async tapUniswapSuggestionButton(): Promise<void> {
    await Gestures.waitAndTap(this.uniswapSuggestionsButton);
  }

  async tapHomeSuggestionButton(): Promise<void> {
    await Gestures.waitAndTap(this.homeSuggestionsButton);
  }
}

export default new AddressBarScreen();
