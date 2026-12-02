import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';
import { NOTIFICATION_STATUS } from '../utils/constants.js';

export class Notification extends Model {}

Notification.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'orders', key: 'id' },
      onDelete: 'CASCADE',
    },
    recipient: { type: DataTypes.STRING(255) },
    subject: { type: DataTypes.STRING(255) },
    status: {
      type: DataTypes.ENUM(...Object.values(NOTIFICATION_STATUS)),
      allowNull: false,
    },
    providerId: { type: DataTypes.STRING(100) },
    error: { type: DataTypes.TEXT },
  },
  {
    sequelize,
    modelName: 'Notification',
    tableName: 'notifications',
    updatedAt: false,
    indexes: [{ fields: ['order_id'] }],
  },
);
