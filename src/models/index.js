import { sequelize } from '../config/database.js';
import { Customer } from './Customer.js';
import { Notification } from './Notification.js';
import { Order } from './Order.js';
import { Payment } from './payment.js';
import { StatusHistory } from './StatusHistory.js';
import { User } from './user.js';
import { Vendor } from './Vendor.js';

// Relationships live in one place so you can see the whole data model at a glance.
Customer.hasMany(Order, { foreignKey: 'customerId', as: 'orders' });
Order.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

Vendor.hasMany(Order, { foreignKey: 'vendorId', as: 'orders' });
Order.belongsTo(Vendor, { foreignKey: 'vendorId', as: 'vendor' });

User.hasMany(Order, { foreignKey: 'createdBy', as: 'createdOrders' });
Order.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });

Order.hasMany(Payment, {
  foreignKey: 'orderId',
  as: 'payments',
  onDelete: 'CASCADE',
});
Payment.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Order.hasMany(StatusHistory, {
  foreignKey: 'orderId',
  as: 'history',
  onDelete: 'CASCADE',
});
StatusHistory.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

Order.hasMany(Notification, {
  foreignKey: 'orderId',
  as: 'notifications',
  onDelete: 'CASCADE',
});
Notification.belongsTo(Order, { foreignKey: 'orderId', as: 'order' });

export {
  sequelize,
  Customer,
  Notification,
  Order,
  Payment,
  StatusHistory,
  User,
  Vendor,
};
