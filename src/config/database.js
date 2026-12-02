import { Sequelize } from 'sequelize';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

const logging = env.db.logging ? (sql) => logger.debug(sql) : false;

const define = {
  // JavaScript uses camelCase (createdAt), the database uses snake_case (created_at).
  underscored: true,
  timestamps: true,
};

/**
 * DATABASE_URL set   -> PostgreSQL, (run: npm i pg pg-hstore).
 * DATABASE_URL empty -> a SQLite file, which needs no database server.
 */
export const sequelize = env.db.url
  ? new Sequelize(env.db.url, {
      dialect: 'postgres',
      logging,
      dialectOptions: env.db.ssl
        ? { ssl: { require: true, rejectUnauthorized: false } }
        : {},
      define,
    })
  : new Sequelize({ dialect: 'sqlite', storage: env.db.path, logging, define });

export async function connectDatabase() {
  await sequelize.authenticate();
  logger.info('Database connection established');
}
