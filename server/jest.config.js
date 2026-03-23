/**
 * Jest configuration for the Skillify API.
 *
 * The server is written as native ESM (package.json "type": "module"), so Jest
 * must run with --experimental-vm-modules (see the `test` script).
 */
export default {
    testEnvironment: 'node',
    testMatch: ['**/tests/**/*.test.js'],
    transform: {},
    testTimeout: 120000,
    // Runs before the app is imported so env-dependent config is correct.
    setupFiles: ['<rootDir>/tests/setup-env.js'],
    collectCoverageFrom: [
        'src/**/*.js',
        '!src/**/routes/**',
    ],
};
