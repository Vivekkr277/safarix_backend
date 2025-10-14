import users from "./ApiModel/UserModel.js";
import bookings from "./ApiModel/BookingModel.js";
// import payments from "./ApiModel/paymentModel.js";
import payments from "./ApiModel/PaymentModel.js";

// Associations
users.hasMany(bookings, { foreignKey: "userId" });
bookings.belongsTo(users, { foreignKey: "userId" });

users.hasMany(payments, { foreignKey: "userId" });
payments.belongsTo(users, { foreignKey: "userId" });

// by bookingId (string ref, not FK)
bookings.hasMany(payments, { foreignKey: "bookingId", sourceKey: "bookingId" });
payments.belongsTo(bookings, {
  foreignKey: "bookingId",
  targetKey: "bookingId",
});

export { users, bookings, payments };
