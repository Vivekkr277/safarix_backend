import users from "./ApiModel/UserModel.js";
import bookings from "./ApiModel/BookingModel.js";
// import payments from "./ApiModel/paymentModel.js";
import payments from "./ApiModel/PaymentModel.js";
import Guide from "./AdminModel/GuideModel.js";
import Insurance from "./ApiModel/InsuranceModel.js";
// Associations
users.hasMany(bookings, { foreignKey: "userId" });
bookings.belongsTo(users, { foreignKey: "userId" });

// relation between bookings and guide
Guide.hasMany(bookings, { foreignKey: "serviceProviderId" });
bookings.belongsTo(Guide, { foreignKey: "serviceProviderId" });

users.hasMany(payments, { foreignKey: "userId", as: "userPayments" });
payments.belongsTo(users, { foreignKey: "userId", as: "paymentUser" });

// by bookingId (string ref, not FK)
bookings.hasMany(payments, {
  foreignKey: "bookingId",
  sourceKey: "bookingId",
  as: "bookingPayments",
});
payments.belongsTo(bookings, {
  foreignKey: "bookingId",
  targetKey: "bookingId",
  as: "paymentBooking",
});

// ---- New Insurance Relations ----

// User → Insurance
users.hasMany(Insurance, { foreignKey: "userId", as: "userInsurance" });
Insurance.belongsTo(users, { foreignKey: "userId", as: "insuranceUser" });

// Booking → Insurance
bookings.hasOne(Insurance, {
  foreignKey: "bookingId",
  sourceKey: "bookingId",
  as: "insuranceDetails",
});

Insurance.belongsTo(bookings, {
  foreignKey: "bookingId",
  targetKey: "bookingId",
  as: "insuranceBooking",
});

export { users, bookings, payments, Insurance };
