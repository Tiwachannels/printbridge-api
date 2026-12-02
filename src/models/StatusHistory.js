import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class StatusHistory extends Model {}

StatusHistory.init(
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
    orderId: {
      type: DataTypes.UUID,
      allowNull: false,
      references: { model: 'orders', key: 'id' },
      onDelete: 'CASCADE',
    },
    fromStatus: { type: DataTypes.STRING(20) },
    toStatus: { type: DataTypes.STRING(20), allowNull: false },
    changedBy: {
      type: DataTypes.UUID,
      references: { model: 'users', key: 'id' },
      onDelete: 'SET NULL',
    },
    note: { type: DataTypes.STRING(255) },
  },
  {
    sequelize,
    modelName: 'StatusHistory',
    tableName: 'status_history',
    updatedAt: false,
    indexes: [{ fields: ['order_id', 'created_at'] }],
  },
);
