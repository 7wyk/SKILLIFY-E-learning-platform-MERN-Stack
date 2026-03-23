/**
 * Optional local stack: run the real API against an ephemeral in-memory MongoDB.
 *
 * Useful when the configured Atlas cluster is unreachable (for example because
 * this machine's IP is not allowlisted) or when you do not want demo/test data
 * in your real database. Data lives only for the lifetime of the process.
 *
 *   node tests/_devstack.mjs      # API on http://localhost:5000
 *   node tests/_seed.mjs          # demo accounts + one published course
 *
 * Never use this in production.
 */
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongod = await MongoMemoryServer.create({
    instance: { port: 27099, dbName: 'skillify-dev' },
});

process.env.MONGODB_URI = mongod.getUri('skillify-dev');
process.env.PORT = '5000';
process.env.NODE_ENV = 'development';

console.log('DEVSTACK_MONGO=' + process.env.MONGODB_URI);

await import('../server.js');
