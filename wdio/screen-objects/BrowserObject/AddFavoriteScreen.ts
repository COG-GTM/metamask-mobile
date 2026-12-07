import Selectors from '../../helpers/Selectors';
import Gestures from '../../helpers/Gestures';
import { AddBookmarkViewSelectorsIDs } from '../../../e2e/selectors/Browser/AddBookmarkView.selectors';

class AddFavoriteScreen {
  get screen() {
    return Selectors.getElementByPlatform(AddBookmarkViewSelectorsIDs.CONTAINER);
  }

  get titleEditText() {
    return Selectors.getElementByPlatform(AddBookmarkViewSelectorsIDs.BOOKMARK_TITLE);
  }

  get urlEditText() {
    return Selectors.getElementByPlatform(AddBookmarkViewSelectorsIDs.URL_TEXT);
  }

  get addButton() {
    return Selectors.getXpathElementByText('Add');
  }

  get cancelButton() {
    return Selectors.getXpathElementByText('Cancel');
  }

  async isScreenDisplayed(): Promise<void> {
    await expect(await this.screen).toBeDisplayed();
  }

  async titleEditTextContains(expectedTitle: string): Promise<void> {
    await expect(this.titleEditText).toHaveText(expectedTitle);
  }

  async editTitleEditText(title: string): Promise<void> {
    await Gestures.typeText(this.titleEditText, title);
  }

  async urlEditTextContains(expectedUrl: string): Promise<void> {
    await expect(this.urlEditText).toHaveText(expectedUrl);
  }

  async editUrlEditText(title: string): Promise<void> {
    await Gestures.typeText(this.urlEditText, title);
  }

  async tapCancelButton(): Promise<void> {
    await Gestures.waitAndTap(this.cancelButton);
  }

  async tapAddButton(): Promise<void> {
    await Gestures.waitAndTap(this.addButton);
  }
}

export default new AddFavoriteScreen();
