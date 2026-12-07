import { PermissionSummaryBottomSheetSelectorsText } from '../../selectors/Browser/PermissionSummaryBottomSheet.selectors';
import Gestures from '../../utils/Gestures';
import Matchers from '../../utils/Matchers';

class SelectNetworksBottomSheet {
  get connectedAccountsText() {
    return Matchers.getElementByText(
      PermissionSummaryBottomSheetSelectorsText.CONNECTED_ACCOUNTS_TEXT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  async swipeToDismiss(): Promise<void> {
    await Gestures.swipe(this.connectedAccountsText, 'down', 'fast', 0.6);
  }

  async longPressOnNetwork(networkName: string): Promise<void> {
    const networkElement = await Matchers.getElementByText(networkName);
    // Gestures awaits its argument, so an already-resolved element works at runtime.
    await Gestures.tapAndLongPress(
      networkElement as unknown as Promise<Detox.IndexableNativeElement>,
    );
  }
}

export default new SelectNetworksBottomSheet();
