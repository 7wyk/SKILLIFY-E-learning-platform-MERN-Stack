/**
 * Test environment.
 *
 * Jest `setupFiles` run before the test module (and therefore before `app.js`
 * and `config.js`) is evaluated. Setting these here — rather than inside a test
 * file — is required because ES module imports are hoisted above statements.
 *
 * No real credentials are needed: the API has no payment or email provider.
 */
process.env.NODE_ENV = 'test';
process.env.RATE_LIMIT_MAX_REQUESTS = '10000';
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret';
