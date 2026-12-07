import { NetworkApprovalBottomSheetSelectorsIDs } from '../../selectors/Network/NetworkApprovalBottomSheet.selectors';
import Matchers from '../../utils/Matchers';
import Gestures from '../../utils/Gestures';

// Matchers JSDoc returns NativeElement unions but Gestures JSDoc expects IndexableNativeElement; only NativeElement APIs are used.
type GestureTarget = Promise<Detox.IndexableNativeElement>;

class NetworkApprovalBottomSheet {
  get container() {
    return Matchers.getElementByID(
      NetworkApprovalBottomSheetSelectorsIDs.CONTAINER,
    );
  }

  get approvedButton() {
    return Matchers.getElementByID(
      NetworkApprovalBottomSheetSelectorsIDs.APPROVE_BUTTON,
    );
  }
  get cancelButton() {
    return Matchers.getElementByID(
      NetworkApprovalBottomSheetSelectorsIDs.CANCEL_BUTTON,
    );
  }

  get displayName() {
    return Matchers.getElementByID(
      NetworkApprovalBottomSheetSelectorsIDs.DISPLAY_NAME,
    );
  }

  async tapApproveButton(): Promise<void> {
    await Gestures.tap(this.approvedButton as GestureTarget);
  }
  async tapCancelButton(): Promise<void> {
    await Gestures.tap(this.cancelButton as GestureTarget);
  }
}

export default new NetworkApprovalBottomSheet();
