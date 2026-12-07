import { waitFor } from 'detox';

type MaybePromise<T> = T | Promise<T>;
type TappableElement =
  | Detox.NativeElement
  | Detox.WebElement
  | Detox.SystemElement;

/**
 * Class for handling user actions (Gestures)
 */
class Gestures {
  /**
   * Tap an element and long press.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to tap
   * @param {number} timeout - Timeout for waiting (default: 2000ms)
   */
  static async tapAndLongPress(
    elementID: MaybePromise<Detox.NativeElement>,
    timeout = 2000,
  ): Promise<void> {
    const el = await elementID;

    await el.longPress(timeout);
  }

  /**
   * Tap an element at a specific point.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to tap
   * @param {Object} point - Coordinates { x, y } where the element will be tapped
   */
  static async tapAtPoint(
    elementID: MaybePromise<Detox.NativeElement>,
    point: Detox.Point2D,
  ): Promise<void> {
    const el = await elementID;
    await el.tap(point);
  }

  /**
   * Wait for an element to be visible and then tap it.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to tap

   */
  static async tap(elementID: MaybePromise<TappableElement>): Promise<void> {
    const el = await elementID;
    await el.tap();
  }

  /**
   * Tap an element with text partial text matching before tapping it
   *
   * @param {string} textPattern - Regular expression pattern to match the text
   */
  static async tapTextBeginingWith(textPattern: string): Promise<void> {
    await element(by.text(new RegExp(`^/${textPattern} .*$/`))).tap();
  }

  /**
   * Wait for an element to be visible and then tap it.
   *
   * @param {Promise<Detox.IndexableNativeElement | Detox.SystemElement>} elementID - ID of the element to tap
   * @param {number} timeout - Timeout for waiting (default: 8000ms)
   */
  static async waitAndTap(
    elementID: MaybePromise<Detox.NativeElement | Detox.SystemElement>,
    timeout = 15000,
  ): Promise<void> {
    const el = await elementID;
    // Detox only types waitFor() for native elements; callers also pass system elements.
    await waitFor(el as Detox.NativeElement)
      .toBeVisible()
      .withTimeout(timeout);
    await el.tap();
  }

  /**
   * Wait for an element at a specific index to be visible and then tap it.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to tap
   * @param {number} index - Index of the element to tap
   * @param {number} timeout - Timeout for waiting (default: 15000ms)
   */
  static async TapAtIndex(
    elementID: MaybePromise<Detox.IndexableNativeElement>,
    index: number,
    timeout = 15000,
  ): Promise<void> {
    const el = (await elementID).atIndex(index);
    await waitFor(el).toBeVisible().withTimeout(timeout);
    await el.tap();
  }

  /**
   * Wait for an element to be visible and then tap it.
   *
   * @param {Promise<Detox.IndexableWebElement>} elementID - ID of the element to tap
   */
  static async tapWebElement(
    elementID: MaybePromise<Detox.WebElement>,
  ): Promise<void> {
    const el = await elementID;
    await el.tap();
  }

  /**
   * Double tap an element by text.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - Text of the element to double tap
   */
  static async doubleTap(
    elementID: MaybePromise<Detox.NativeElement>,
  ): Promise<void> {
    const el = await elementID;

    await el.multiTap(2);
  }

  /**
   * Clear the text field of an element identified by ID.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to clear
   * @param {number} timeout - Timeout for waiting (default: 8000ms)

  */
  static async clearField(
    elementID: MaybePromise<Detox.NativeElement>,
    timeout = 2500,
  ): Promise<void> {
    const el = await elementID;
    await waitFor(el).toBeVisible().withTimeout(timeout);

    await el.replaceText('');
  }

  /**
   * Type text into an element and hide the keyboard.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to type into
   * @param {string} text - Text to be typed into the element
   */
  static async typeTextAndHideKeyboard(
    elementID: MaybePromise<Detox.NativeElement>,
    text: string,
  ): Promise<void> {
    const el = await elementID;
    await this.clearField(elementID);

    await el.typeText(text + '\n');
  }

  /**
   * Replace the text in the field of an element identified by ID.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to replace the text in
   * @param {string} text - Text to replace the existing text in the element
   */
  static async replaceTextInField(
    elementID: MaybePromise<Detox.NativeElement>,
    text: string,
    timeout = 10000,
  ): Promise<void> {
    const el = await elementID;
    await waitFor(el).toBeVisible().withTimeout(timeout);

    await el.replaceText(text);
  }

  /**
   * Swipe on an element identified by ID.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to swipe on
   * @param {Detox.Direction} direction - Direction of the swipe - left | right | top | bottom | up | down
   * @param {Detox.Speed} [speed] - Speed of the swipe (fast, slow)
   * @param {number} [percentage] - Percentage of the swipe (0 to 1)
   * @param {number} [xStart] - X-coordinate to start the swipe
   * @param {number} [yStart] - Y-coordinate to start the swipe
   */
  static async swipe(
    elementID: MaybePromise<Detox.NativeElement>,
    direction: Detox.Direction,
    speed?: Detox.Speed,
    percentage?: number,
    xStart?: number,
    yStart?: number,
  ): Promise<void> {
    const el = await elementID;

    await el.swipe(direction, speed, percentage, xStart, yStart);
  }

  /**
   * Swipe on an element identified by ID.
   *
   * @param {Promise<Detox.IndexableNativeElement>} elementID - ID of the element to swipe on
   * @param {Detox.Direction} direction - Direction of the swipe - left | right | top | bottom | up | down
   * @param {Detox.Speed} [speed] - Speed of the swipe (fast, slow)
   * @param {number} [percentage] - Percentage of the swipe (0 to 1)
   * @param {number} [xStart] - X-coordinate to start the swipe
   * @param {number} [yStart] - Y-coordinate to start the swipe
   * @param {number} index - Index of the element (default 0)
   */
  static async swipeAtIndex(
    elementID: MaybePromise<Detox.IndexableNativeElement>,
    direction: Detox.Direction,
    speed?: Detox.Speed,
    percentage?: number,
    xStart?: number,
    yStart?: number,
    index = 0,
  ): Promise<void> {
    const el = await elementID;

    await el.atIndex(index).swipe(direction, speed, percentage, xStart, yStart);
  }

  /**
   * Scrolls the web element until its top is at the top of the viewport.
   * @param {Promise<Element>} elementID - A promise resolving to the target element.
   */
  static async scrollToWebViewPort(
    elem: MaybePromise<Detox.WebElement>,
  ): Promise<void> {
    const el = await elem;
    await el.scrollToView();
  }

  /**
   * Dynamically Scrolls to an element identified by ID.
   *
   * @param {Promise<Detox.IndexableNativeElement>} destinationElementID - ID of the element to scroll up to
   * @param {number} scrollIdentifier - The identifier (by.id) NOT elementID (element(by.id)). Keep this distinction in mind. If you pass in an elementID this method would not work as intended
   * @param {Detox.Direction} direction - Direction of the scroll (up, down, left, right). The default is down.
   * @param {number} [scrollAmount=350] - The amount to scroll (default is 350). Optional parameter.   */
  static async scrollToElement(
    destinationElementID: MaybePromise<Detox.NativeElement>,
    scrollIdentifier: MaybePromise<Detox.NativeMatcher>,
    direction: Detox.Direction = 'down',
    scrollAmount = 350,
  ): Promise<void> {
    const destinationElement = await destinationElementID;
    const scrollableElement = await scrollIdentifier;

    await waitFor(destinationElement)
      .toBeVisible()
      .whileElement(scrollableElement)
      .scroll(scrollAmount, direction);
  }
}

export default Gestures;
