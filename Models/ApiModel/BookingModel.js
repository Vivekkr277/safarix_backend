import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const bookings = sequelize.define(
  "bookings",
  {
    bookingId: { type: DataTypes.STRING, allowNull: false, unique: true }, // internal booking ref
    userId: { type: DataTypes.INTEGER, allowNull: false },
    serviceType: {
      type: DataTypes.ENUM("hotel", "flight", "cab", "guide", "insurance"),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM(
        "draft",
        "pending",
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
    serviceProviderId: { type: DataTypes.STRING, allowNull: true }, // id from 3rd party
    serviceDetails: { type: DataTypes.JSON, allowNull: true },
    HotelRoomsDetails: { type: DataTypes.JSON, allowNull: true },
    prebookResponse: { type: DataTypes.JSON, allowNull: true },
    vendorResponse: { type: DataTypes.JSON }, // <--- store success/fail response from vendor API
  },
  { timestamps: true }
);

export default bookings;
