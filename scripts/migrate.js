import { sequelize } from '../src/models/index.js';
import { logger } from '../src/utils/logger.js';

// node scripts/migrate.js           creates the tables that are missing
// node scripts/migrate.js --force   drops every table first. Development only.
const force = process.argv.includes('--force');

try {
  await sequelize.sync({ force });
  logger.info(
    force ? 'All tables were dropped and recreated' : 'Tables are ready',
  );
} catch (error) {
  logger.error('Migration failed', { error: error.stack });
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
