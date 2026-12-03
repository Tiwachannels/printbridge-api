import bcrypt from 'bcryptjs';
import { env } from '../src/config/env.js';
import { Customer, sequelize, User, Vendor } from '../src/models/index.js';
import * as orderService from '../src/services/orderService.js';
import { ROLES } from '../src/utils/constants.js';
import { logger } from '../src/utils/logger.js';

// node scripts/seedDatabase.js          creates the admin account
// node scripts/seedDatabase.js --demo   also creates a staff user, a customer, a vendor and an order
const demo = process.argv.includes('--demo');

const hash = (password) => bcrypt.hash(password, env.bcryptRounds);

try {
  const [admin] = await User.findOrCreate({
    where: { email: env.seed.adminEmail },
    defaults: {
      name: env.seed.adminName,
      passwordHash: await hash(env.seed.adminPassword),
      role: ROLES.ADMIN,
    },
  });
  logger.info(`Admin ready: ${admin.email}`);

  if (demo) {
    await User.findOrCreate({
      where: { email: 'staff@example.com' },
      defaults: {
        name: 'Demo Staff',
        passwordHash: await hash('Password123'),
        role: ROLES.STAFF,
      },
    });

    const [customer] = await Customer.findOrCreate({
      where: { name: 'Ada Okafor' },
      defaults: {
        phone: '08012345678',
        email: env.seed.demoCustomerEmail || null,
        address: 'Makurdi',
      },
    });

    const [vendor] = await Vendor.findOrCreate({
      where: { name: 'BigPrint Ltd' },
      defaults: {
        contactPerson: 'Mr Ibrahim',
        phone: '08098765432',
        address: 'Industrial Layout',
      },
    });

    await orderService.createOrder(admin, {
      customerId: customer.id,
      vendorId: vendor.id,
      title: '500 brochures A4 tri-fold',
      quantity: 500,
      specs: '170gsm gloss, UV spot',
      quoteAmount: 18_500_000,
      vendorCost: 12_000_000,
    });
    logger.info('Demo data created');
  }
} catch (error) {
  logger.error('Seeding failed', { error: error.stack });
  process.exitCode = 1;
} finally {
  await sequelize.close();
}
