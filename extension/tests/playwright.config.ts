// Runs the end-to-end tests against the built extension in dist/ (npm test builds it first), in two projects:
//   mock   stand-in sites served by the tests themselves: offline, fast, every behavior
//   real   real sites over the network: slower, and the sites can change, so they get more time and a retry
import { defineConfig } from '@playwright/test';

export default defineConfig({
    outputDir: 'test-results', // next to this file, not next to package.json
    fullyParallel: true,
    forbidOnly: !!process.env.CI, // a test.only left in would skip every other test and still pass
    reporter: 'list',
    use: {
        trace: 'retain-on-failure'
    },
    projects: [
        {
            name: 'mock',
            testDir: 'mock'
        },
        {
            name: 'real',
            testDir: 'real',
            timeout: 90_000,
            retries: 1,
            expect: {
                timeout: 15_000
            }
        }
    ]
});
