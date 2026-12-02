import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { ORDER_STATUS, ORDER_STATUS_VALUES } from '../utils/constants.js';

export class Order extends Model {}

Order.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    reference: {
      type: DataTypes.STRING(32),
      allowNull: false,
      unique: true,
    },
    customerId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'customers', key: 'id' },
      // Orders are money records, so a customer with orders cannot be deleted.
      onDelete: 'RESTRICT',
    },
    vendorId: {
      type: DataTypes.UUID,
      references: { model: 'vendors', key: 'id' },
      onDelete: 'SET NULL',
    },
    createdBy: {
      type: DataTypes.UUID,
      references: { model: 'users', key: 'id' },
      onDelete: 'SET NULL',
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
    },
    quantity: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    specs: { type: DataTypes.TEXT },
    // Both amounts are whole kobo.
    quoteAmount: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    vendorCost: { type: DataTypes.INTEGER },
    dueDate: { type: DataTypes.DATEONLY },
    status: {
      type: DataTypes.ENUM(...ORDER_STATUS_VALUES),
      allowNull: false,
      defaultValue: ORDER_STATUS.QUOTED,
    },
  },
  {
    sequelize,
    modelName: 'Order',
    tableName: 'orders',
    indexes: [
      { fields: ['customer_id'] },
      { fields: ['status'] },
      { fields: ['created_at'] },
    ],
  },
);
