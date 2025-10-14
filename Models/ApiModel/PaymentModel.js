import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const payments = sequelize.define(
  "payments",
  {
    bookingId: { type: DataTypes.STRING, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },

    // Cashfree order/session details
    cashfreeOrderId: { type: DataTypes.STRING, allowNull: false, unique: true }, // Cashfree order id
    transactionId: { type: DataTypes.STRING, allowNull: true }, // gateway transaction id
    referenceId: { type: DataTypes.STRING, allowNull: true }, // like UTR no. or payment ref

    // Amount
    amount: { type: DataTypes.FLOAT, allowNull: false },
    currency: { type: DataTypes.STRING, allowNull: false, defaultValue: "INR" },

    // Status
    paymentStatus: {
      type: DataTypes.ENUM(
        "pending",
        "success",
        "failed",
        "refunded",
        "cancelled"
      ),
      allowNull: false,
      defaultValue: "pending",
    },

    // Extra info
    paymentMethod: { type: DataTypes.STRING, allowNull: true }, // UPI, Card, NetBanking
    signature: { type: DataTypes.STRING, allowNull: true }, // Cashfree/PG signature (important for verification)
    failureReason: { type: DataTypes.STRING, allowNull: true }, // if failed

    // Meta
    rawPayload: { type: DataTypes.JSON, allowNull: true }, // full gateway response
    createdAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  { timestamps: true }
);

export default payments;
