import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import {
  PAYMENT_METHOD_VALUES,
  PAYMENT_TYPE_VALUES,
} from '../utils/constants.js';

/** One row per payment. Rows are never edited. A mistake is corrected with a REFUND row. */
export class Payment extends Model {}

Payment.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'orders', key: 'id' },
      onDelete: 'CASCADE',
    },
    type: {
      type: DataTypes.ENUM(...PAYMENT_TYPE_VALUES),
      allowNull: false,
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    method: {
      type: DataTypes.ENUM(...PAYMENT_METHOD_VALUES),
      allowNull: false,
    },
    recordedBy: {
      type: DataTypes.UUID,
      references: { model: 'users', key: 'id' },
      onDelete: 'SET NULL',
    },
  },
  {
    sequelize,
    modelName: 'Payment',
    tableName: 'payments',
    updatedAt: false,
    indexes: [{ fields: ['order_id'] }],
  },
);
