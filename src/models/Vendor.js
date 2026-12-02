import { DataTypes, Model } from 'sequelize';
import { sequelize } from '../config/database.js';

export class Vendor extends Model {}

Vendor.init(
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
    contactPerson: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    phone: { type: DataTypes.STRING(20) },
    address: { type: DataTypes.STRING(255) },
  },
  {
    sequelize,
    modelName: 'Vendor',
    tableName: 'vendors',
    indexes: [{ fields: ['name'] }],
  },
);
