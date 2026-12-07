declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace WebdriverIO {
    interface Browser {
      // Not part of the webdriverio/appium typings but used by the wdio tests.
      getPlatform(): Promise<string>;
    }
  }
}

class Selectors {
  static async getElementByPlatform(
    id: string,
    isNested = false,
  ): Promise<WebdriverIO.Element> {
    if (!isNested) {
      return $(`~${id}`);
    }

    const platform = await driver.getPlatform();
    if (platform === 'Android') {
      return $(`~${id}`);
    } else if (platform === 'iOS') {
      /**
       * Use class chains for iOS
       * Ref.: https://webdriver.io/docs/selectors#ios-uiautomation
       * Too many levels of nesting cause test ids not to be rendered
       * Ref.: https://github.com/appium/appium/issues/14825
       */
      return $(`-ios class chain:${id}`);
    }
    // Unknown platform: keep returning undefined as the JS did; typed as an
    // element so screen objects do not need a cast at every call site.
    return undefined as unknown as WebdriverIO.Element;
  }

  static async getXpathByContentDesc(
    id: string,
  ): Promise<WebdriverIO.ElementArray> {
    return driver.$$(`//*[@content-desc='${id}']`);
  }

  static async getXpathElementByText(
    text: string,
  ): Promise<WebdriverIO.Element> {
    const platform = await driver.getPlatform();
    if (platform === 'iOS') {
      return await $(`//*[@name='${text}']`);
    }

    if (platform === 'Android') {
      return await $(`//*[@text='${text}']`);
    }
    // Unknown platform: keep returning undefined as the JS did; typed as an
    // element so screen objects do not need a cast at every call site.
    return undefined as unknown as WebdriverIO.Element;
  }

  static async getXpathElementByTextContains(
    text: string,
  ): Promise<WebdriverIO.Element> {
    const platform = await driver.getPlatform();
    if (platform === 'iOS') {
      return await $(`//*[contains(@name, '${text}')]`);
    }

    if (platform === 'Android') {
      return await $(`//*[contains(@text, '${text}')]`);
    }
    // Unknown platform: keep returning undefined as the JS did; typed as an
    // element so screen objects do not need a cast at every call site.
    return undefined as unknown as WebdriverIO.Element;
  }

  static async getXpathElementByResourceId(
    id: string,
  ): Promise<WebdriverIO.Element> {
    const platform = await driver.getPlatform();
    if (platform === 'iOS') {
      return await $(`~${id}`);
    }

    if (platform === 'Android') {
      return await $(`//*[@resource-id='${id}']`);
    }
    // Unknown platform: keep returning undefined as the JS did; typed as an
    // element so screen objects do not need a cast at every call site.
    return undefined as unknown as WebdriverIO.Element;
  }

  static async getElementByCss(css: string): Promise<WebdriverIO.Element> {
    return await $(css);
  }
}

export default Selectors;
