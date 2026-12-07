import Gestures from '../../utils/Gestures';
import Matchers from '../../utils/Matchers';
import {
  EditGasViewSelectorsText,
  EditGasViewSelectorsIDs,
} from '../../selectors/SendFlow/EditGasView.selectors';
import {
  TransactionConfirmViewSelectorsText,
  TransactionConfirmViewSelectorsIDs,
} from '../../selectors/SendFlow/TransactionConfirmView.selectors';
import { ConfirmationTopSheetSelectorsIDs } from '../../selectors/Confirmation/ConfirmationView.selectors';
import TestHelpers from '../../helpers';

class TransactionConfirmationView {
  get confirmButton() {
    return device.getPlatform() === 'ios'
      ? Matchers.getElementByID(
          TransactionConfirmViewSelectorsIDs.CONFIRM_TRANSACTION_BUTTON_ID,
        )
      : Matchers.getElementByLabel(
          TransactionConfirmViewSelectorsIDs.CONFIRM_TRANSACTION_BUTTON_ID,
        );
  }

  get cancelButton() {
    return Matchers.getElementByText(
      TransactionConfirmViewSelectorsText.CANCEL_BUTTON,
    );
  }

  get maxGasFee() {
    return Matchers.getElementByID(
      EditGasViewSelectorsIDs.MAX_PRIORITY_FEE_INPUT_TEST_ID,
    );
  }

  get editPriorityFeeSheetContainer() {
    return Matchers.getElementByID(
      EditGasViewSelectorsIDs.EDIT_PRIORITY_SCREEN_TEST_ID,
    );
  }

  get transactionAmount(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      TransactionConfirmViewSelectorsIDs.CONFIRM_TXN_AMOUNT,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get estimatedGasLink(): Promise<Detox.IndexableNativeElement> {
    return Matchers.getElementByID(
      EditGasViewSelectorsIDs.ESTIMATED_FEE_TEST_ID,
    ) as Promise<Detox.IndexableNativeElement>;
  }

  get transactionViewContainer() {
    return Matchers.getElementByID(
      TransactionConfirmViewSelectorsIDs.TRANSACTION_VIEW_CONTAINER_ID,
    );
  }
  get LowPriorityText() {
    return Matchers.getElementByText(EditGasViewSelectorsText.LOW);
  }
  get MarketPriorityText() {
    return Matchers.getElementByText(EditGasViewSelectorsText.MARKET);
  }
  get AggressivePriorityText() {
    return Matchers.getElementByText(EditGasViewSelectorsText.AGGRESSIVE);
  }
  get EditPrioritySaveButtonText() {
    return Matchers.getElementByText(EditGasViewSelectorsText.SAVE_BUTTON);
  }
  get EditPriorityAdvancedOptionsText() {
    return Matchers.getElementByText(EditGasViewSelectorsText.ADVANCE_OPTIONS);
  }

  get editPriorityLegacyModal() {
    return Matchers.getElementByID(EditGasViewSelectorsIDs.LEGACY_CONTAINER);
  }

  get securityAlertBanner() {
    return Matchers.getElementByID(
      ConfirmationTopSheetSelectorsIDs.SECURITY_ALERT_BANNER,
    );
  }

  get securityAlertResponseFailedBanner() {
    return Matchers.getElementByID(
      ConfirmationTopSheetSelectorsIDs.SECURITY_ALERT_RESPONSE_FAILED_BANNER,
    );
  }

  async tapConfirmButton(): Promise<void> {
    await Gestures.waitAndTap(this.confirmButton);
  }

  async tapCancelButton(): Promise<void> {
    await Gestures.waitAndTap(this.cancelButton);
  }

  async tapEstimatedGasLink(index = 0): Promise<void> {
    await Gestures.swipe(this.transactionAmount, 'up', 'fast');
    await TestHelpers.delay(1000);
    await Gestures.TapAtIndex(this.estimatedGasLink, index);
  }

  async tapLowPriorityGasOption(): Promise<void> {
    await Gestures.waitAndTap(this.LowPriorityText);
  }
  async tapMarketPriorityGasOption(): Promise<void> {
    await Gestures.waitAndTap(this.MarketPriorityText);
  }
  async tapAggressivePriorityGasOption(): Promise<void> {
    await Gestures.waitAndTap(this.AggressivePriorityText);
  }

  async tapMaxPriorityFeeSaveButton(): Promise<void> {
    await Gestures.waitAndTap(this.EditPrioritySaveButtonText);
  }
  async tapAdvancedOptionsPriorityGasOption(): Promise<void> {
    await Gestures.waitAndTap(this.EditPriorityAdvancedOptionsText);
  }
}

export default new TransactionConfirmationView();
