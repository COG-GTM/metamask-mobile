import Matchers from '../../../utils/Matchers';
import Gestures from '../../../utils/Gestures';
import { DeleteContactBottomSheetSelectorsText } from '../../../selectors/Settings/Contacts/DeleteContactBottomSheet.selectors';

class DeleteContactBottomSheet {
  get title(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByText(
      DeleteContactBottomSheetSelectorsText.MODAL_TITLE,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get deleteButton(): Promise<Detox.IndexableNativeElement> {
    return (
      device.getPlatform() === 'ios'
        ? Matchers.getElementByText(
            DeleteContactBottomSheetSelectorsText.DELETE_BUTTON,
            1,
          )
        : Matchers.getElementByLabel(
            DeleteContactBottomSheetSelectorsText.DELETE_BUTTON,
          )
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async tapDeleteButton() {
    await Gestures.waitAndTap(this.deleteButton);
  }
}

export default new DeleteContactBottomSheet();
