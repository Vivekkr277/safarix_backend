// import { DataTypes } from "sequelize";
// // import sequelize from "../DB_Connection/MySql_Connnet.js";
// import sequelize from "../../DB_Connection/MySql_Connnet.js";

// const Insurance = sequelize.define(
//   "insurance",
//   {
//     insuranceId: {
//       type: DataTypes.INTEGER,
//       primaryKey: true,
//       autoIncrement: true,
//     },

//     // Relations
//     bookingId: { type: DataTypes.STRING, allowNull: false },
//     paymentId: { type: DataTypes.INTEGER, allowNull: true },
//     userId: { type: DataTypes.INTEGER, allowNull: false },

//     bookingType: {
//       type: DataTypes.ENUM("bus", "flight", "cab"),
//       allowNull: false,
//     },

//     insuredName: { type: DataTypes.STRING, allowNull: false },
//     serviceType: {
//       type: DataTypes.ENUM(
//         "hotel",
//         "flight",
//         "cab",
//         "guide",
//         "insurance",
//         "bus"
//       ),
//       allowNull: false,
//     },
//     vendorId: {
//       type: DataTypes.STRING(255),
//       allowNull: true, // vendor's unique ID (no FK)
//     },
//     insuredAge: { type: DataTypes.INTEGER, allowNull: false },
//     insuredGender: {
//       type: DataTypes.ENUM("male", "female", "other"),
//       allowNull: true,
//     },

//     insuranceProvider: { type: DataTypes.STRING, allowNull: true },
//     insurancePolicyNo: { type: DataTypes.STRING, allowNull: true },

//     insuranceType: {
//       type: DataTypes.ENUM("basic", "premium", "gold", "medical", "accidental"),
//       allowNull: true,
//     },

//     sumAssured: { type: DataTypes.FLOAT, allowNull: true },
//     premiumAmount: { type: DataTypes.FLOAT, allowNull: false },
//     gstAmount: { type: DataTypes.FLOAT, allowNull: true },
//     totalPremiumPayable: { type: DataTypes.FLOAT, allowNull: false },

//     policyStartDate: { type: DataTypes.DATE },
//     policyEndDate: { type: DataTypes.DATE },

//     status: {
//       type: DataTypes.ENUM(
//         "pending",
//         "issued",
//         "failed",
//         "cancelled",
//         "expired",
//         "claimed"
//       ),
//       defaultValue: "pending",
//     },

//     claimRequestId: { type: DataTypes.STRING, allowNull: true },
//     claimStatus: {
//       type: DataTypes.ENUM(
//         "none",
//         "initiated",
//         "approved",
//         "rejected",
//         "settled"
//       ),
//       defaultValue: "none",
//     },
//     claimAmount: { type: DataTypes.FLOAT, allowNull: true },
//   },
//   { timestamps: true }
// );

// export default Insurance;

// import { DataTypes } from "sequelize";
// import sequelize from "../../DB_Connection/MySql_Connnet.js";

// const insurance = sequelize.define(
//   "insurance",
//   {
//     id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

//     bookingId: { type: DataTypes.STRING, allowNull: false }, // FK to bookings.bookingId
//     userId: { type: DataTypes.INTEGER, allowNull: false },

//     // Insurance Vendor
//     vendorType: {
//       type: DataTypes.STRING,
//       allowNull: false,
//       defaultValue: "TBO",
//     },
//     insuranceBookingId: {
//       type: DataTypes.STRING(255),
//       allowNull: true, // vendor's unique ID (no FK)
//     },
//     // Plan Information
//     planCode: { type: DataTypes.STRING, allowNull: false },
//     planName: { type: DataTypes.STRING, allowNull: true },
//     sumInsured: { type: DataTypes.FLOAT, allowNull: true },
//     premiumAmount: { type: DataTypes.FLOAT, allowNull: false },
//     currency: { type: DataTypes.STRING, allowNull: true, defaultValue: "INR" },

//     // Policy Details AFTER API success
//     policyNumber: { type: DataTypes.STRING, allowNull: true },
//     policyDocumentUrl: { type: DataTypes.STRING, allowNull: true },

//     // API Responses
//     requestPayload: { type: DataTypes.JSON, allowNull: true },
//     responsePayload: { type: DataTypes.JSON, allowNull: true },

//     // Status
//     status: {
//       type: DataTypes.ENUM("pending", "processing", "confirmed", "failed"),
//       allowNull: false,
//       defaultValue: "pending",
//     },

//     failureReason: { type: DataTypes.STRING, allowNull: true },

//     // Cancellation & Refund process
//     cancellationStatus: {
//       type: DataTypes.ENUM(
//         "none",
//         "requested",
//         "processing",
//         "confirmed",
//         "rejected"
//       ),
//       defaultValue: "none",
//     },
//     cancellationResponse: { type: DataTypes.JSON, allowNull: true },
//     refundedAmount: { type: DataTypes.FLOAT, allowNull: true },
//   },
//   { timestamps: true }
// );

// export default insurance;


import { DataTypes } from "sequelize";
import sequelize from "../../DB_Connection/MySql_Connnet.js";

const insurance = sequelize.define(
  "insurance",
  {
    id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },

    bookingId: { type: DataTypes.STRING, allowNull: false },
    userId: { type: DataTypes.INTEGER, allowNull: false },

    vendorType: {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: "TBO",
    },

    insuranceBookingId: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },

    // Plan Information
    planCode: { type: DataTypes.STRING, allowNull: false },
    planName: { type: DataTypes.STRING, allowNull: true },
    sumInsured: { type: DataTypes.FLOAT, allowNull: true },
    premiumAmount: { type: DataTypes.FLOAT, allowNull: false },
    currency: { type: DataTypes.STRING, allowNull: true, defaultValue: "INR" },

    // Policy Details
    policyNumber: { type: DataTypes.STRING, allowNull: true },
    policyDocumentUrl: { type: DataTypes.STRING, allowNull: true },

    // API Logs
    requestPayload: { type: DataTypes.JSON, allowNull: true },
    responsePayload: { type: DataTypes.JSON, allowNull: true },

    // Status
    status: {
      type: DataTypes.ENUM("pending", "processing", "confirmed", "cancelled", "failed"),
      allowNull: false,
      defaultValue: "pending",
    },

    failureReason: { type: DataTypes.STRING, allowNull: true },

    // Cancellation
    cancellationStatus: {
      type: DataTypes.ENUM("none", "requested", "processing", "confirmed", "rejected"),
      defaultValue: "none",
    },

    cancellationResponse: { type: DataTypes.JSON, allowNull: true },

    cancellationCharge: { type: DataTypes.FLOAT, allowNull: true },

    refundedAmount: { type: DataTypes.FLOAT, allowNull: true },

    creditNoteNumber: { type: DataTypes.STRING, allowNull: true },

    changeRequestId: { type: DataTypes.STRING, allowNull: true },

    changeRequestStatus: { type: DataTypes.STRING, allowNull: true },

    cancelledAt: { type: DataTypes.DATE, allowNull: true },
  },
  { timestamps: true }
);

export default insurance;

