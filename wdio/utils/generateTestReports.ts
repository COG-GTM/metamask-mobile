import {
  readdirSync,
  readFileSync,
  existsSync,
  mkdirSync,
  renameSync,
  writeFileSync,
} from 'fs';

interface JUnitReport {
  testsuites: { testsuite: { $: { name: string } }[] };
}

// xml2js and multiple-cucumber-html-reporter ship without type declarations.
/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports */
const { Parser } = require('xml2js') as {
  Parser: new () => {
    parseString(
      xml: string,
      callback: (err: Error | null, result: JUnitReport) => void,
    ): void;
  };
};
const { generate } = require('multiple-cucumber-html-reporter') as {
  generate: (options: { jsonDir: string; reportPath: string }) => void;
};
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-require-imports */

function generateTestReports(): void {
  // Generate the report when it all tests are done
  generate({
    jsonDir: './wdio/reports/json',
    reportPath: './wdio/reports/html',
    // for more options see https://github.com/wswebcreation/multiple-cucumber-html-reporter#options
  });

  const testSuites = readdirSync('./wdio/reports/junit-results');
  testSuites.forEach((testSuite) => {
    const file = readFileSync(
      `./wdio/reports/junit-results/${testSuite}`,
      'utf8',
    );
    const parser = new Parser();

    parser.parseString(file, (err, result) => {
      try {
        const suiteName = result.testsuites.testsuite[0].$.name;
        // Create dir for each test suite
        if (!existsSync(`./wdio/reports/junit-results/${suiteName}`)) {
          mkdirSync(`./wdio/reports/junit-results/${suiteName}`);
          renameSync(
            `./wdio/reports/junit-results/${testSuite}`,
            `./wdio/reports/junit-results/${suiteName}/${suiteName}.xml`,
          );
          // Create test-info.json file for each test suite
          const testInfo = {
            'test-name': suiteName,
          };
          writeFileSync(
            `./wdio/reports/junit-results/${suiteName}/test-info.json`,
            JSON.stringify(testInfo),
          );
        }
      } catch (error) {
        //do nothing for now
      }
    });
  });
}

export default generateTestReports;
