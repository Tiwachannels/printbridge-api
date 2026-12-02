import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Customer extends Model {}

Customer.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    phone: { type: DataTypes.STRING(20) },
    email: { type: DataTypes.STRING(255) },
    address: { type: DataTypes.STRING(255) },
  },
  {
    sequelize,
    modelName: 'Customer',
    tableName: 'customers',
    indexes: [{ fields: ['name'] }],
  },
);
