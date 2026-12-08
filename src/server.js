import { config } from './config/env.js';
import { createApp } from './app.js';
import { UserRepository } from './repositories/user.repository.js';
import { UserService } from './services/user.service.js';
import { sampleUsers } from './data/sampleUsers.js';

const repository = new UserRepository();
if (process.argv.includes('--seed')) {
  if (config.environment !== 'development') throw new Error('Seeding requires NODE_ENV=development');
  const service = new UserService(repository);
  sampleUsers.forEach(fields => service.create(fields));
}
const server = createApp({ repository }).listen(config.port, '127.0.0.1', () => {
  console.log('UserHub API listening at http://localhost:' + config.port);
});
function shutdown() {
  server.close(() => process.exit(0));
  setTimeout(() => server.closeAllConnections(), 5000).unref();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
