// @ts-expect-error pre-existing: selectors file exports SRPListSelectorsIDs, not SRPListIds (undefined at runtime)
import { SRPListIds } from '../../../../selectors/MultiSRP/SRPList.selectors';
import Matchers from '../../../../utils/Matchers';

class SRPListComponent {
  get SRP_LIST() {
    return Matchers.getElementByID(SRPListIds.CONTAINER);
  }
}

export default new SRPListComponent();
