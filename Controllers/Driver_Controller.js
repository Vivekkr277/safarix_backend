import DriverUnavailability from '../Models/ApiModel/DriverUnavailability_Model.js';

export const markDriverUnavailable = async (req, res) => {
    try {
        const { driverId, startDate, endDate, reason } = req.body;
        const missingFields = [];
        if (!driverId) missingFields.push("driverId");
        if (!startDate) missingFields.push("startDate");
        if (!endDate) missingFields.push("endDate");

        if (missingFields.length > 0) {
            req.flash('error', `Missing fields: ${missingFields.join(", ")}`);
            return res.redirect('/driver/unavailable');
        }

        await DriverUnavailability.create({
            driverId,
            startDate,
            endDate,
            reason,
        });

        req.flash('success', 'Driver marked as unavailable');
        res.redirect('/driver/unavailable');
    } catch (error) {
        console.error("Error marking driver unavailable:", error);
        req.flash('error', 'Internal Server Error');
        res.redirect('/driver/unavailable');
    }
};