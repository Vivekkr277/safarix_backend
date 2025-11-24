import users from "./ApiModel/UserModel.js";
import bookings from "./ApiModel/BookingModel.js";
// import payments from "./ApiModel/paymentModel.js";
import payments from "./ApiModel/PaymentModel.js";
import Guide from "./AdminModel/GuideModel.js";

// Associations
users.hasMany(bookings, { foreignKey: "userId" });
bookings.belongsTo(users, { foreignKey: "userId" });

// relation between bookings and guide
Guide.hasMany(bookings, { foreignKey: "serviceProviderId" });
bookings.belongsTo(Guide, { foreignKey: "serviceProviderId" });

users.hasMany(payments, { foreignKey: "userId" });
payments.belongsTo(users, { foreignKey: "userId" });

// by bookingId (string ref, not FK)
bookings.hasMany(payments, { foreignKey: "bookingId", sourceKey: "bookingId" });
payments.belongsTo(bookings, {
  foreignKey: "bookingId",
  targetKey: "bookingId",
});

export { users, bookings, payments };
