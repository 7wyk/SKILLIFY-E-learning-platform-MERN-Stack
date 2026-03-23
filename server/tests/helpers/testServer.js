import http from 'http';

/**
 * Start the Express app on an ephemeral port and wait until it is actually
 * listening.
 *
 * supertest reads `server.address().port` synchronously right after it calls
 * `listen(0)`. On Windows the bind completes asynchronously, so that read
 * returns null and supertest throws `Cannot read properties of null (reading
 * 'port')`. Passing an already-listening server avoids the race entirely.
 *
 * @param {import('express').Express} app
 * @returns {Promise<import('http').Server>}
 */
export const createTestServer = async (app) => {
    const server = http.createServer(app);

    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });

    return server;
};

export const closeTestServer = async (server) => {
    if (!server) return;
    await new Promise((resolve) => server.close(resolve));
};

export default { createTestServer, closeTestServer };
