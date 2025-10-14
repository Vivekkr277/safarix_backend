import cron from "node-cron";
import { Op } from "sequelize";
import Coupon from "../Models/ApiModel/CouponModel.js";

// Runs every hour to delete expired coupons
cron.schedule("0 * * * *", async () => {
  try {
    const now = new Date();
    const deletedCount = await Coupon.destroy({
      where: {
        expiryDate: { [Op.lt]: now }
      }
    });

    if (deletedCount > 0) {
      console.log(`Deleted ${deletedCount} expired coupon(s)`);
    }
  } catch (error) {
    console.error("Error deleting expired coupons:", error);
  }
});

