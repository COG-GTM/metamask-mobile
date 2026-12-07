import Gestures from '../../helpers/Gestures';
import Selectors from '../../helpers/Selectors';
import  {
  BrowserViewSelectorsIDs,
} from '../../../e2e/selectors/Browser/BrowserView.selectors';



class BrowserScreen {
  get container() {
    return Selectors.getXpathElementByResourceId(BrowserViewSelectorsIDs.BROWSER_SCREEN_ID);
  }

  get urlBarTitle() {
    return Selectors.getXpathElementByResourceId(BrowserViewSelectorsIDs.URL_INPUT);
  }

  get accountIconButton() {
    // @ts-expect-error ACCOUNT_BUTTON no longer exists in BrowserViewSelectorsIDs (undefined at runtime)
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.ACCOUNT_BUTTON);
  }

  get optionButton() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.OPTIONS_BUTTON);
  }

  get tabsButton() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.TABS_BUTTON);
  }

  get tabsButtonTextElement() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.TABS_NUMBER);
  }

  get homeButton() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.HOME_BUTTON);
  }

  get backButton() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.BACK_BUTTON);
  }

  get forwardButton() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.FORWARD_BUTTON);
  }

  get searchButton() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.SEARCH_BUTTON);
  }

  get networkAvatarIcon() {
    return Selectors.getElementByPlatform(BrowserViewSelectorsIDs.AVATAR_IMAGE);
  }

  async isScreenContentDisplayed(): Promise<void> {
    const screen = await this.container;
    await screen!.waitForDisplayed();
  }

  async tapUrlBar(): Promise<void> {
    await driver.pause(500);
    const urlBarTitle = await this.urlBarTitle;
    await urlBarTitle!.waitForEnabled();
    await Gestures.waitAndTap(this.urlBarTitle);
  }

  async tapAccountButton(): Promise<void> {
    await Gestures.waitAndTap(this.accountIconButton);
  }

  async tapOptionButton(): Promise<void> {
    const element = await this.optionButton;
    await element!.waitForEnabled();
    await Gestures.waitAndTap(this.optionButton);
  }

  async numberOfTapsEqualsTo(expectedNumber: number): Promise<void> {
    const textFromElement = await this.tabsButtonTextElement;
    const actualNumber = parseInt(await textFromElement!.getText());
    await expect(await expectedNumber).toEqual(actualNumber);
  }

  async tapTabsButton(): Promise<void> {
    const element = await this.tabsButton;
    await element!.waitForEnabled();
    await Gestures.waitAndTap(this.tabsButton);
  }

  async tapHomeButton(): Promise<void> {
    const element = await this.homeButton;
    await element!.waitForEnabled();
    await Gestures.waitAndTap(this.homeButton);
  }

  async tapBackButton(): Promise<void> {
    const element = await this.backButton;
    await element!.waitForEnabled();
    await Gestures.waitAndTap(this.backButton);
  }

  async tapForwardButton(): Promise<void> {
    await Gestures.waitAndTap(this.forwardButton);
  }

  async tapSearchButton(): Promise<void> {
    await Gestures.waitAndTap(this.searchButton);
  }

  async tapNetworkAvatarIcon(): Promise<void> {
    await Gestures.waitAndTap(this.networkAvatarIcon);
  }

  async waitForBackButtonEnabled(): Promise<void> {
    const element = await this.backButton;
    await element!.waitForEnabled();
    await driver.pause(2000);
  }
}

export default new BrowserScreen();
