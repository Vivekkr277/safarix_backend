import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const bookings = sequelize.define(
  "bookings",
  {
    bookingId: { type: DataTypes.STRING, allowNull: false, unique: true }, // internal booking ref
    userId: { type: DataTypes.INTEGER, allowNull: false },
    serviceType: {
      type: DataTypes.ENUM(
        "hotel",
        "flight",
        "cab",
        "guide",
        "insurance",
        "bus"
      ),
      allowNull: false,
    },
    vendorType: {
      type: DataTypes.STRING(20),
      allowNull: true, // hotel, flight, cab, guide, insurance
    },
    vendorId: {
      type: DataTypes.STRING(255),
      allowNull: true, // vendor's unique ID (no FK)
    },
    status: {
      type: DataTypes.ENUM(
        "draft",
        "pending",
        "processing",
        "confirmed",
        "failed",
        "cancelled"
      ),
      allowNull: false,
      defaultValue: "pending",
    },
    totalAmount: { type: DataTypes.FLOAT, allowNull: false },
    currency: { type: DataTypes.STRING, allowNull: false, defaultValue: "INR" },
    startDate: { type: DataTypes.DATE, allowNull: false },
    endDate: { type: DataTypes.DATE, allowNull: true },
    serviceProviderId: { type: DataTypes.INTEGER, allowNull: true },
    serviceDetails: { type: DataTypes.JSON, allowNull: true },
    HotelRoomsDetails: { type: DataTypes.JSON, allowNull: true },
    prebookResponse: { type: DataTypes.JSON, allowNull: true },
    vendorResponse: { type: DataTypes.JSON },
    vendorBookingId: { type: DataTypes.STRING, allowNull: true },
    insuranceSelected: { type: DataTypes.BOOLEAN, defaultValue: false },
    insurancePlan: { type: DataTypes.JSON, allowNull: true },
    cancellationReason: { type: DataTypes.STRING, allowNull: true },

    cancellationStatus: {
      type: DataTypes.ENUM(
        "none",
        "requested",
        "processing",
        "confirmed",
        "rejected",
        "completed"
      ),
      defaultValue: "none",
    },

    vendorCancelResponse: { type: DataTypes.JSON, allowNull: true }, // ← vendor cancel API response
    changeRequestId: { type: DataTypes.STRING, allowNull: true },

    refundEligibleAmount: { type: DataTypes.FLOAT, allowNull: true },

    cancelledAt: { type: DataTypes.DATE, allowNull: true },
  },
  { timestamps: true }
);

export default bookings;
