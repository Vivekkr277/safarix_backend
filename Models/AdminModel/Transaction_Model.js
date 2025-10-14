// models/PaymentOrder.js
import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";
import Users from "../ApiModel/UserModel.js"; // Adjust path

const PaymentOrder = sequelize.define("PaymentOrder", {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },

  // Foreign Key for Users table
  user_id: {
    type: DataTypes.INTEGER,
    allowNull: false, // make it required
    references: {
      model: Users, // Reference to users table
      key: "id",    // Primary key in users table
    },
    onUpdate: "CASCADE",
    onDelete: "CASCADE",
  },

  order_id: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true,
  },

  order_amount: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },

  order_currency: {
    type: DataTypes.STRING(3),
    defaultValue: "INR",
  },

  payment_link: {
    type: DataTypes.TEXT,
    allowNull: true,
  },

  payment_status: {
    type: DataTypes.ENUM("PENDING", "SUCCESS", "FAILED"),
    defaultValue: "PENDING",
  },

  cf_order_id: {
    type: DataTypes.STRING,
    allowNull: true,
  },

  raw_response: {
    type: DataTypes.JSON,
    allowNull: true,
  },
}, {
  tableName: "payment_orders",
  timestamps: true,
});

// Associations
PaymentOrder.belongsTo(Users, {
  foreignKey: "user_id",
  as: "user",
});

Users.hasMany(PaymentOrder, {
  foreignKey: "user_id",
  as: "payments",
});

export default PaymentOrder;
