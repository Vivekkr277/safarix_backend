import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import { Op, Sequelize, fn, col } from "sequelize";
import AdminModel from "../Models/AdminModel/Admin_Model.js";
// import { Op } from 'sequelize';
import { encrypt } from "../Utils/encryption.js";
import CabModel from "../Models/AdminModel/CabModel.js";
import DriverModel from "../Models/AdminModel/DriverModel.js";
import GuideModel from "../Models/AdminModel/GuideModel.js";
import CabAssignment from "../Models/AdminModel/CabAssignmentModel.js";
import TestimonialsModel from "../Models/AdminModel/TestimonialModel.js";
import CabAssignmentModel from "../Models/AdminModel/CabAssignmentModel.js";
import BannerModel from "../Models/AdminModel/BannerModel.js";
import FAQModel from "../Models/AdminModel/FAQModel.js";
import path from "path";
import Guide from "../Models/AdminModel/GuideModel.js";
import Driver from "../Models/AdminModel/DriverModel.js";
import GuideUnavailability from "../Models/ApiModel/GuideUnavailability_Model.js";
import Carrerguide from "../Models/ApiModel/CareerGuideModel.js";
import Coupon from "../Models/ApiModel/CouponModel.js";
import Transaction from "../Models/AdminModel/Transaction_Model.js";
import users from "../Models/ApiModel/UserModel.js";
import VlogCategory from "../Models/AdminModel/VlogCategory_Model.js";
import BlogModel from "../Models/AdminModel/BlogModel.js";
import payments from "../Models/ApiModel/PaymentModel.js";

import bookings from "../Models/ApiModel/BookingModel.js";
import moment from "moment";
import { sendMail } from "../Utils/mailer/index.js";

// import nodemailer from 'nodemailer';

export const AdminRegister = async (req, res) => {
  try {
    const { fullname, email, password, phonenumber } = req.body;

    // validate input
    if (!fullname || !email || !password || !phonenumber) {
      return res.status(401).json({
        errormessage: "All fields are required",
      });
    }
    // validate email format
    const emailRegex = /^\w+([\.-]?\w+)@\w+([\.-]?\w+)(\.\w{2,3})+$/;
    if (!emailRegex.test(email)) {
      return res.status(401).json({ message: "Invalid +" });
    }

    const isDuplicateEmail = await AdminModel.findOne({ where: { email } });

    if (isDuplicateEmail) {
      return res.status(401).json({ message: "Email already exists" });
    }

    // hash password
    const salt = await bcrypt.genSalt(10);
    const hashpassword = await bcrypt.hash(password, salt);

    const newAdmin = new AdminModel({
      fullname,
      email,
      planepassword: password,
      password: hashpassword,
      phonenumber,
    });

    await newAdmin.save();

    return res.status(201).json({
      success: true,
      message: "Admin registered successfully",
      data: newAdmin,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const renderAdminLogin = async (req, res) => {
  try {
    const loggedInAdmin = req.session.admin;
    console.log("Logged in admin:", loggedInAdmin);
    if (loggedInAdmin) {
      return res.redirect("/dashboard");
    }
    return res.render("AdminView/adminlogin");
  } catch (err) {
    console.log(err);
  }
};

export const AdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      req.flash("error", "All fields are required");
      return res.redirect("/");
    }

    const admin = await AdminModel.findOne({ where: { email } });
    if (!admin) {
      req.flash("error", "User not found");
      return res.redirect("/");
    }

    const isValid = await bcrypt.compare(password, admin.password);
    if (!isValid) {
      req.flash("error", "Invalid password");
      return res.redirect("/");
    }

    // Generate tokens
    const token = jwt.sign({ id: admin.id }, process.env.ACCESS_TOKEN_SECRET, {
      expiresIn: "1h",
    });
    const refreshToken = jwt.sign(
      { id: admin.id },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    admin.refreshToken = refreshToken;
    await admin.save();

    req.session.admin = {
      id: admin.id,
      fullname: admin.fullname,
      email: admin.email,
      phonenumber: admin.phonenumber,
      token,
      refreshToken,
    };
    return res.redirect("/dashboard");
  } catch (error) {
    console.error(error);
    req.flash("error", "Internal server error");
    return res.redirect("/adminlogin");
  }
};

export const AdminLogout = async (req, res) => {
  try {
    req.session.destroy((err) => {
      if (err) {
        console.log(err);
        return res.status(500).json({ success: false, message: err.message });
      }
      res.clearCookie("connect.sid"); // Use your session cookie name if different
      return res.redirect("/login"); // Redirect to login page after logout
    });
  } catch (err) {
    console.log(err);
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

// export const renderdashbord = async (req, res) => {
//     const admin = req.session.admin;

//     if (!admin) return res.redirect('/login');

//     try {
//         const currentYear = new Date().getFullYear();

//         // Total users for current year
//         const totalUsersThisYear = await users.count({
//             where: {
//                 createdAt: {
//                     [Op.gte]: new Date(`${currentYear}-01-01`),
//                     [Op.lt]: new Date(`${currentYear + 1}-01-01`)
//                 }
//             }
//         });

//         console.log("Total users this year:", totalUsersThisYear);

//         // Graph: Yearly user registration
//         const yearlyStats = await users.findAll({
//             attributes: [
//                 [fn('YEAR', col('createdAt')), 'year'],
//                 [fn('COUNT', '*'), 'count']
//             ],
//             group: [fn('YEAR', col('createdAt'))],
//             raw: true
//         });

//         // Graph: Monthly user registration (current year)
//         const monthlyStats = await users.findAll({
//             attributes: [
//                 [fn('MONTH', col('createdAt')), 'month'],
//                 [fn('COUNT', '*'), 'count']
//             ],
//             where: {
//                 createdAt: {
//                     [Op.gte]: new Date(`${currentYear}-01-01`),
//                     [Op.lt]: new Date(`${currentYear + 1}-01-01`)
//                 }
//             },
//             group: [fn('MONTH', col('createdAt'))],
//             raw: true
//         });

//         const totalGuides = await Guide.count();
//         const availableGuides = await Guide.count({ where: { status: 'Available' } });
//         const unavailableGuides = await GuideUnavailability.count();

//         res.render('AdminView/admindashboard', {
//             admin,
//             countUsers: {
//                 totalUsers: totalUsersThisYear,
//                 totalGuides,
//                 availableGuides,
//                 unavailableGuides
//             },
//             yearlyStats,
//             monthlyStats
//         });
//     } catch (error) {
//         console.error('Dashboard error:', error);
//         res.status(500).send('Server error');
//     }
// };

// Admin dashboard with graph data filtering start

// Admin Dashboard Render Function
export const renderdashbord = async (req, res) => {
  const admin = req.session.admin;
  if (!admin) return res.redirect("/login");

  try {
    const currentYear = new Date().getFullYear();

    // Get count of users and guides
    const countUsers = {
      totalUsers: await users.count({
        where: {
          createdAt: {
            [Op.gte]: new Date(currentYear, 0, 1),
          },
        },
      }),
      totalGuides: await Guide.count(),
    };

    // TOTAL Payment (Success)
    const totalPaymentResult = await payments.findOne({
      attributes: [[fn("SUM", col("amount")), "totalAmount"]],
      where: { paymentStatus: "success" },
      raw: true,
    });

    const totalPayment = totalPaymentResult?.totalAmount
      ? parseFloat(totalPaymentResult.totalAmount).toFixed(2)
      : "0.00";

    // Guide Payment from Booking table
    const guidePaymentResult = await bookings.findOne({
      attributes: [[fn("SUM", col("totalAmount")), "totalAmount"]],
      where: {
        serviceType: "guide",
        status: "confirmed",
      },
      raw: true,
    });

    const guidePayment = guidePaymentResult?.totalAmount
      ? parseFloat(guidePaymentResult.totalAmount).toFixed(2)
      : "0.00";

    // Unique Years for Users, Guides & Payments
    const uniqueYears = await users.findAll({
      attributes: [[fn("DISTINCT", fn("YEAR", col("createdAt"))), "year"]],
      order: [[fn("YEAR", col("createdAt")), "DESC"]],
      raw: true,
    });

    const uniqueGuideYears = await Guide.findAll({
      attributes: [[fn("DISTINCT", fn("YEAR", col("createdAt"))), "year"]],
      order: [[fn("YEAR", col("createdAt")), "DESC"]],
      raw: true,
    });

    const uniquePaymentYears = await payments.findAll({
      attributes: [[fn("DISTINCT", fn("YEAR", col("createdAt"))), "year"]],
      order: [[fn("YEAR", col("createdAt")), "DESC"]],
      raw: true,
    });

    res.render("AdminView/admindashboard", {
      admin,
      countUsers,
      totalPayment,
      guidePayment,
      uniqueYears: uniqueYears.map((x) => x.year),
      uniqueGuideYears: uniqueGuideYears.map((x) => x.year),
      uniquePaymentYears: uniquePaymentYears.map((x) => x.year),
      currentYear,
    });
  } catch (error) {
    console.error(error);
    res.status(500).send("Error loading dashboard");
  }
};

// Helper Function (Reusable Date Range)
const getYearRange = (year) => ({
  start: new Date(year, 0, 1),
  end: new Date(parseInt(year) + 1, 0, 1),
});

// Filter User Graph Data
export const filterGraphData = async (req, res) => {
  const { year, month } = req.query;

  try {
    let whereCondition = {};
    let stats = [];

    if (!year && !month) {
      // Show all months of all years
      stats = await users.findAll({
        attributes: [
          [fn("YEAR", col("createdAt")), "year"],
          [fn("MONTH", col("createdAt")), "month"],
          [fn("COUNT", "*"), "count"],
        ],
        group: ["year", "month"],
        order: [
          ["year", "ASC"],
          ["month", "ASC"],
        ],
        raw: true,
      });
    } else if (year && !month) {
      // Show months of selected year
      const range = getYearRange(year);

      whereCondition.createdAt = {
        [Op.gte]: range.start,
        [Op.lt]: range.end,
      };

      stats = await users.findAll({
        attributes: [
          [fn("MONTH", col("createdAt")), "month"],
          [fn("COUNT", "*"), "count"],
        ],
        where: whereCondition,
        group: ["month"],
        order: [["month", "ASC"]],
        raw: true,
      });
    } else if (year && month) {
      // Show dates for selected year & month
      whereCondition.createdAt = {
        [Op.gte]: new Date(`${year}-${month.padStart(2, "0")}-01`),
        [Op.lt]: new Date(year, parseInt(month), 1),
      };

      stats = await users.findAll({
        attributes: [
          [fn("DATE_FORMAT", col("createdAt"), "%Y-%m-%d"), "date"],
          [fn("COUNT", "*"), "count"],
        ],
        where: whereCondition,
        group: [fn("DATE_FORMAT", col("createdAt"), "%Y-%m-%d")],
        order: [["date", "ASC"]],
        raw: true,
      });
    }

    res.json({ stats, year, month });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching graph data" });
  }
};

// Get months for selected user year
export const getAvailableMonths = async (req, res) => {
  const { year } = req.query;

  try {
    let whereCondition = {};

    if (year) {
      const range = getYearRange(year);
      whereCondition.createdAt = { [Op.gte]: range.start, [Op.lt]: range.end };
    }

    const months = await users.findAll({
      attributes: [[fn("DISTINCT", fn("MONTH", col("createdAt"))), "month"]],
      where: whereCondition,
      order: [["month", "ASC"]],
      raw: true,
    });

    res.json({ months: months.map((m) => m.month) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching months" });
  }
};

// ============================ GUIDE FILTER ================================ //

export const filterGuideGraphData = async (req, res) => {
  const { year, month } = req.query;

  try {
    let whereCondition = {};
    let stats = [];

    if (!year && !month) {
      stats = await Guide.findAll({
        attributes: [
          [fn("YEAR", col("createdAt")), "year"],
          [fn("MONTH", col("createdAt")), "month"],
          [fn("COUNT", "*"), "count"],
        ],
        group: ["year", "month"],
        order: [
          ["year", "ASC"],
          ["month", "ASC"],
        ],
        raw: true,
      });
    } else if (year && !month) {
      const range = getYearRange(year);

      whereCondition.createdAt = {
        [Op.gte]: range.start,
        [Op.lt]: range.end,
      };

      stats = await Guide.findAll({
        attributes: [
          [fn("MONTH", col("createdAt")), "month"],
          [fn("COUNT", "*"), "count"],
        ],
        where: whereCondition,
        group: ["month"],
        order: [["month", "ASC"]],
        raw: true,
      });
    } else if (year && month) {
      whereCondition.createdAt = {
        [Op.gte]: new Date(`${year}-${month.padStart(2, "0")}-01`),
        [Op.lt]: new Date(year, parseInt(month), 1),
      };

      stats = await Guide.findAll({
        attributes: [
          [fn("DATE_FORMAT", col("createdAt"), "%Y-%m-%d"), "date"],
          [fn("COUNT", "*"), "count"],
        ],
        where: whereCondition,
        group: [fn("DATE_FORMAT", col("createdAt"), "%Y-%m-%d")],
        order: [["date", "ASC"]],
        raw: true,
      });
    }

    res.json({ stats, year, month });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching guide graph data" });
  }
};

export const getAvailableGuideMonths = async (req, res) => {
  const { year } = req.query;

  try {
    let whereCondition = {};

    if (year) {
      const range = getYearRange(year);
      whereCondition.createdAt = { [Op.gte]: range.start, [Op.lt]: range.end };
    }

    const months = await Guide.findAll({
      attributes: [[fn("DISTINCT", fn("MONTH", col("createdAt"))), "month"]],
      where: whereCondition,
      order: [["month", "ASC"]],
      raw: true,
    });

    res.json({ months: months.map((m) => m.month) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching guide months" });
  }
};

// ============================ PAYMENT FILTER ================================ //

export const filterPaymentGraphData = async (req, res) => {
  const { year, month, status } = req.query;

  try {
    let whereCondition = {};
    let stats = [];

    const paymentStatus = status || "success";
    whereCondition.paymentStatus = paymentStatus;

    if (!year && !month) {
      stats = await Payment.findAll({
        attributes: [
          [fn("YEAR", col("createdAt")), "year"],
          [fn("MONTH", col("createdAt")), "month"],
          [fn("SUM", col("amount")), "totalAmount"],
          [fn("COUNT", "*"), "count"],
        ],
        where: whereCondition,
        group: ["year", "month"],
        order: [
          ["year", "ASC"],
          ["month", "ASC"],
        ],
        raw: true,
      });
    } else if (year && !month) {
      const range = getYearRange(year);

      whereCondition.createdAt = {
        [Op.gte]: range.start,
        [Op.lt]: range.end,
      };

      stats = await Payment.findAll({
        attributes: [
          [fn("MONTH", col("createdAt")), "month"],
          [fn("SUM", col("amount")), "totalAmount"],
          [fn("COUNT", "*"), "count"],
        ],
        where: whereCondition,
        group: ["month"],
        order: [["month", "ASC"]],
        raw: true,
      });
    } else if (year && month) {
      whereCondition.createdAt = {
        [Op.gte]: new Date(`${year}-${month.padStart(2, "0")}-01`),
        [Op.lt]: new Date(year, parseInt(month), 1),
      };

      stats = await Payment.findAll({
        attributes: [
          [fn("DATE_FORMAT", col("createdAt"), "%Y-%m-%d"), "date"],
          [fn("SUM", col("amount")), "totalAmount"],
          [fn("COUNT", "*"), "count"],
        ],
        where: whereCondition,
        group: [fn("DATE_FORMAT", col("createdAt"), "%Y-%m-%d")],
        order: [["date", "ASC"]],
        raw: true,
      });
    }

    res.json({ stats, year, month, status: paymentStatus });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching payment graph data" });
  }
};

export const getAvailablePaymentMonths = async (req, res) => {
  const { year, status } = req.query;

  try {
    let whereCondition = {};

    if (status) whereCondition.paymentStatus = status;

    if (year) {
      const range = getYearRange(year);
      whereCondition.createdAt = { [Op.gte]: range.start, [Op.lt]: range.end };
    }

    const months = await Payment.findAll({
      attributes: [[fn("DISTINCT", fn("MONTH", col("createdAt"))), "month"]],
      where: whereCondition,
      order: [["month", "ASC"]],
      raw: true,
    });

    res.json({ months: months.map((m) => m.month) });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error fetching payment months" });
  }
};

// Dashboard section End

export const AdminProfile = (req, res) => {
  const admin = req.session.admin;
  if (!admin) {
    return res.redirect("/login");
  }
  res.render("AdminView/adminprofile", { admin });
};

export const updateAdminProfile = async (req, res) => {
  try {
    const adminSession = req.session.admin;
    if (!adminSession) {
      return res.redirect("/dashboard"); // Redirect if not logged in
    }

    const { fullname, email, phonenumber } = req.body;
    let error = null;

    // 🔹 1️⃣ Full name validation
    if (!fullname || fullname.trim().length < 2) {
      error = "Full name must be at least 2 characters long.";
    }

    // 🔹 2️⃣ Gmail validation
    const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
    if (!error && (!email || !gmailRegex.test(email))) {
      error = "Please enter a valid Gmail address (e.g., example@gmail.com).";
    }

    // 🔹 3️⃣ Phone number validation
    const phoneRegex = /^\d{10}$/;
    if (!error && (!phonenumber || !phoneRegex.test(phonenumber))) {
      error = "Phone number must be exactly 10 digits (numbers only).";
    }

    // 🔹 If validation fails → re-render with existing input + error message
    if (error) {
      const admin = {
        ...adminSession,
        fullname: fullname || "",
        email: email || "",
        phonenumber: phonenumber || "",
      };
      return res.render("AdminView/adminprofile", { admin, error });
    }

    // 🔹 UPDATE DATABASE
    await AdminModel.update(
      {
        fullname: fullname.trim(),
        email: email.trim(),
        phonenumber: phonenumber.trim(),
      },
      { where: { id: adminSession.id } }
    );

    // 🔹 UPDATE SESSION DATA
    req.session.admin.fullname = fullname.trim();
    req.session.admin.email = email.trim();
    req.session.admin.phonenumber = phonenumber.trim();
    return res.redirect("/dashboard");

    // 🔹 SUCCESS → Redirect back with success message
    // return res.render('AdminView/adminprofile', {
    //   admin: req.session.admin,
    //   success: "Profile updated successfully!",

    // });
  } catch (err) {
    console.error("Update Admin Profile Error:", err);
    return res.render("AdminView/adminprofile", {
      admin: req.session.admin,
      error: "Internal Server Error. Please try again later.",
    });
  }
};

export const renderChangePassword = (req, res) => {
  const admin = req.session.admin;
  if (!admin) {
    return res.redirect("/login");
  }
  res.render("AdminView/chngPassword", { admin });
};

export const AdminChangePassword = async (req, res) => {
  try {
    const adminSession = req.session.admin;
    if (!adminSession) {
      return res.redirect("/login");
    }

    const { oldPassword, newPassword } = req.body;
    if (!oldPassword || !newPassword) {
      // Render the form with an error message
      return res.render("AdminView/chngPassword", {
        admin: adminSession,
        error: "Old and new password are required",
      });
    }

    const admin = await AdminModel.findByPk(adminSession.id);
    if (!admin) {
      return res.render("AdminView/chngPassword", {
        admin: adminSession,
        error: "Admin not found",
      });
    }

    const isMatch = await bcrypt.compare(oldPassword, admin.password);
    if (!isMatch) {
      return res.render("AdminView/chngPassword", {
        admin: adminSession,
        error: "Old password is incorrect",
      });
    }

    const salt = await bcrypt.genSalt(10);
    admin.password = await bcrypt.hash(newPassword, salt);
    await admin.save();

    // Redirect to dashboard after successful change
    return res.redirect("/dashboard");
  } catch (err) {
    console.log(err);
    return res.render("AdminView/chngPassword", {
      admin: req.session.admin,
      error: "Server error",
    });
  }
};

// _~~~Admin User Management~~~_

export const renderUserList = async (req, res) => {
  try {
    if (!req.session.admin) {
      return res.redirect("/login");
    }

    const allUsers = await users.findAll({
      attributes: { exclude: ["password", "refreshToken"] },
    });

    res.render("AdminView/users_list", {
      admin: req.session.admin,
      users: allUsers,
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).render("AdminView/users_list", {
      admin: req.session.admin,
      users: [],
      error: "Failed to load users",
    });
  }
};

export const deleteUser = async (req, res) => {
  try {
    const id = req.params.id;

    // Delete related transactions first
    await Transaction.destroy({ where: { userId: id } });

    // Now delete the user
    const deleted = await users.destroy({ where: { id } });

    if (deleted) {
      req.flash(
        "success",
        "User and related transactions deleted successfully"
      );
    } else {
      req.flash("error", "User not found");
    }
  } catch (err) {
    console.error("Delete User error:", err);
    req.flash("error", "Error deleting user");
  }

  res.redirect("/users");
};

// _~~~Cab Management~~~_

export const addcabform = async (req, res) => {
  try {
    const admin = req.session.admin;
    return res.render("AdminView/addcab", { admin });
  } catch (err) {
    console.log(err);
  }
};

export const addCab = async (req, res) => {
  try {
    const { cabtype, cabseats, cabnumber, price_per_km, price_per_day } =
      req.body;

    // Validate required fields
    const requiredFields = {
      cabtype: "Cab type",
      cabseats: "Cab seats",
      cabnumber: "Cab number",
      price_per_km: "Price per km",
      price_per_day: "Price per day",
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([key]) => !req.body[key])
      .map(([_, value]) => value);

    if (missingFields.length > 0) {
      req.flash(
        "error",
        `Missing required fields: ${missingFields.join(", ")}`
      );
      return res.redirect("/addcabform");
    }

    // Validate cab number format (basic Indian format)
    if (!/^[A-Z]{2}\s?\d{2}\s?[A-Z]{1,2}\s?\d{4}$/i.test(cabnumber)) {
      req.flash("error", "Invalid cab number format. Example: MH02AB1234");
      return res.redirect("/addcabform");
    }

    // Check if cab number already exists
    const existingCab = await CabModel.findOne({ where: { cabnumber } });
    if (existingCab) {
      req.flash("error", "Cab with this number already exists");
      return res.redirect("/addcabform");
    }

    // Create new cab
    const newCab = await CabModel.create({
      cabtype,
      cabseats: parseInt(cabseats),
      cabnumber: cabnumber.toUpperCase().replace(/\s/g, ""),
      price_per_km: parseFloat(price_per_km),
      price_per_day: parseFloat(price_per_day),
      imagePath: req.file ? `${req.file.filename}` : null,
    });

    req.flash("success", "Cab added successfully");
    return res.redirect("/addcabform"); // Redirect to cab listing page
  } catch (error) {
    console.error("Error adding cab:", error);
    req.flash("error", error.message || "Failed to add cab");
    return res.redirect("/addcabform");
  }
};

export const getAllCabs = async (req, res) => {
  try {
    const admin = req.session.admin;

    const allCabs = await CabModel.findAll({
      order: [["createdAt", "DESC"]],
    });

    return res.render("AdminView/cablist", {
      admin,
      cabs: allCabs,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error fetching cabs:", error);
    req.flash("error", "Unable to fetch cab list");
    return res.redirect("/dashboard");
  }
};

// _~~~Guide management~~~__

export const addguideform = async (req, res) => {
  try {
    const admin = req.session.admin;
    return res.render("AdminView/addguide", { admin });
  } catch (err) {
    console.log(err);
  }
};

// import crypto from "crypto"; // at the top
// import nodemailer from "nodemailer";
// import your GuideModel and encrypt function here

// 🔐 Generate random password
// function generateRandomPassword(length = 10) {
//   return crypto
//     .randomBytes(length)
//     .toString("base64")
//     .replace(/[^a-zA-Z0-9]/g, "")
//     .slice(0, length);
// }

// const parseToArray = (input) => {
//     if (!input) return null;
//     if (Array.isArray(input)) return input;
//     try {
//         return JSON.parse(input);
//     } catch (err) {
//         return input.split(',').map(item => item.trim());
//     }
// };
const parseToArray = (input) => {
  if (!input) return [];
  if (Array.isArray(input)) return input; // already an array
  if (typeof input === "object") {
    // If object has a "days" key, return that
    if (input.days && Array.isArray(input.days)) return input.days;
    return Object.values(input); // fallback: convert object values to array
  }
  // if it's a string
  try {
    return JSON.parse(input);
  } catch (err) {
    return input.split(",").map((item) => item.trim());
  }
};

// export const addGuide = async (req, res) => {
//   try {
//     const {
//       fullName,
//       gender,
//       emailAddress,
//       phoneNumber,
//       address,
//       city,
//       state,
//       country,
//       professionalSummary,
//       workExperience,
//       certifications,
//       languageProficiency,
//       education,
//       typesOfTours,
//       otherTourType,
//       destinationsGuided,
//       groupSizesManaged,
//       historyCultureRating,
//       navigationRating,
//       communicationRating,
//       problemSolvingRating,
//       availability,
//       preferredLocations,
//       reference1,
//       reference2,
//       additionalInfo,
//       idProofType,
//       idProofNumber,
//       canDrive,
//       driverLicense,
//       chargesPerDay,
//     } = req.body;

//     // ✅ Required field checks
//     const missingFields = [];
//     if (!fullName) missingFields.push("fullName");
//     if (!gender) missingFields.push("gender");
//     if (!emailAddress) missingFields.push("emailAddress");
//     if (!phoneNumber) missingFields.push("phoneNumber");
//     if (!city) missingFields.push("city");
//     if (!state) missingFields.push("state");
//     if (!country) missingFields.push("country");
//     if (!chargesPerDay) missingFields.push("chargesPerDay");

//     if (missingFields.length > 0) {
//       return res.status(400).json({
//         success: false,
//         message: `Missing fields: ${missingFields.join(", ")}`,
//       });
//     }

//     const password = generateRandomPassword(10); // ✅ Generate random password

//     // ✅ Hash the password
//     const encryptedPassword = await bcrypt.hash(password, 10);

//     // ✅ Get profile image if uploaded
//     const profileImage = req.file ? req.file.filename : null;

//     // Save guide to database
//     const newGuide = await GuideModel.create({
//       fullName,
//       gender,
//       emailAddress,
//       password: encryptedPassword,
//       phoneNumber,
//       address,
//       city,
//       state,
//       country,
//       professionalSummary,
//       workExperience: parseToArray(workExperience),
//       certifications: parseToArray(certifications),
//       languageProficiency: parseToArray(languageProficiency),
//       education: parseToArray(education),
//       typesOfTours: parseToArray(typesOfTours),
//       destinationsGuided: parseToArray(destinationsGuided),
//       availability: parseToArray(availability.days),
//       preferredLocations: parseToArray(preferredLocations),
//       reference1: reference1,
//       reference2: reference2,
//       additionalInfo,
//       idProofType,
//       idProofNumber,
//       profileImage,
//       canDrive: canDrive === "true",
//       driverLicense,
//       groupSizesManaged,
//       historyCultureRating,
//       navigationRating,
//       communicationRating,
//       problemSolvingRating,
//       otherTourType,
//       chargesPerDay,
//     });

//     // Send login credentials via email
//     const transporter = nodemailer.createTransport({
//       service: "gmail",
//       auth: {
//         user: process.env.EMAIL_USER,
//         pass: process.env.EMAIL_PASS,
//       },
//     });

//     const mailOptions = {
//       from: `"SafariX Support" <${process.env.EMAIL_USER}>`,
//       to: emailAddress,
//       subject: "Your Guide Registration is Successful",
//       text: `Hello ${fullName},\n\nYour guide account has been created successfully.\n\nLogin Details:\nEmail: ${emailAddress}\nPassword: ${password}\n\nPlease keep this information safe.\n\nBest Regards,\nSafariX Team`,
//     };

//     await transporter.sendMail(mailOptions);

//     return res.redirect("/guide/list");
//   } catch (error) {
//     console.error("Error adding guide:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server error occurred while adding the guide.",
//       error: error.message,
//     });
//   }
// };

 const generateRandomPassword = (length = 10) => {
  const chars =
    "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@#$!";
  let password = "";

  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return password;
};

export const addGuide = async (req, res) => {
  try {
    const {
      fullName,
      gender,
      emailAddress,
      phoneNumber,
      address,
      city,
      state,
      country,
      professionalSummary,
      workExperience,
      certifications,
      languageProficiency,
      education,
      typesOfTours,
      otherTourType,
      destinationsGuided,
      groupSizesManaged,
      historyCultureRating,
      navigationRating,
      communicationRating,
      problemSolvingRating,
      availability,
      preferredLocations,
      reference1,
      reference2,
      additionalInfo,
      idProofType,
      idProofNumber,
      canDrive,
      driverLicense,
      chargesPerDay,
    } = req.body;

    // ✅ Required checks
    if (!fullName || !emailAddress || !phoneNumber || !city || !state || !country || !chargesPerDay) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // ✅ Check if guide already exists
    const existingGuide = await GuideModel.findOne({
      where: { emailAddress },
    });

    if (existingGuide) {
      return res.status(409).json({
        success: false,
        message: "Guide already exists with this email",
      });
    }

    // 🔐 Generate & hash password (SAME AS USER LOGIC)
    const plainPassword = generateRandomPassword(10);
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const profileImage = req.file ? req.file.filename : null;

    // ✅ Save guide
    const newGuide = await GuideModel.create({
      fullName,
      gender,
      emailAddress,
      password: hashedPassword,
      phoneNumber,
      address,
      city,
      state,
      country,
      professionalSummary,
      workExperience: parseToArray(workExperience),
      certifications: parseToArray(certifications),
      languageProficiency: parseToArray(languageProficiency),
      education: parseToArray(education),
      typesOfTours: parseToArray(typesOfTours),
      destinationsGuided: parseToArray(destinationsGuided),
      availability: parseToArray(availability?.days),
      preferredLocations: parseToArray(preferredLocations),
      reference1,
      reference2,
      additionalInfo,
      idProofType,
      idProofNumber,
      profileImage,
      canDrive: canDrive === "true",
      driverLicense,
      groupSizesManaged,
      historyCultureRating,
      navigationRating,
      communicationRating,
      problemSolvingRating,
      otherTourType,
      chargesPerDay,
    });

    // 📧 SEND GUIDE EMAIL (USING YOUR MAIL SYSTEM)
    await sendMail({
      to: emailAddress,
      subject: "Welcome to Safarix – Guide Account Created",
      template: "guide/guideWelcome",
      context: {
        guideName: fullName,
        email: emailAddress,
        password: plainPassword,
        loginUrl: `${process.env.FRONTEND_URL}/guide/login`,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Guide registered successfully and credentials emailed",
    });
  } catch (error) {
    console.error("Add guide error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


export const getAllGuides = async (req, res) => {
  try {
    const admin = req.session.admin;

    const today = new Date().toISOString().split("T")[0]; // yyyy-mm-dd

    // Get guide IDs that are unavailable today
    const unavailableRecords = await GuideUnavailability.findAll({
      where: {
        startDate: { [Op.lte]: today },
        endDate: { [Op.gte]: today },
      },
      attributes: ["guideId"],
    });

    const unavailableGuideIds = unavailableRecords.map(
      (record) => record.guideId
    );

    // Get all guides, excluding the unavailable ones
    let guides = await GuideModel.findAll({
      where: {
        guideId: { [Op.notIn]: unavailableGuideIds },
      },
      order: [["createdAt", "DESC"]],
    });

    return res.render("AdminView/guidelist", {
      admin,
      guides,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error fetching guides:", error);
    req.flash("error", "Failed to fetch guide list.");
    return res.redirect("/dashboard");
  }
};

export const getGuides = async (req, res) => {
  try {
    const { filter } = req.query;

    // Use a date representing "today" (midnight) to compare with date ranges.
    // If your DB column is DATEONLY you can use todayStr (YYYY-MM-DD); if it's DATE/TIMESTAMP use startOfToday.
    const now = new Date();
    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    // const todayStr = now.toISOString().slice(0, 10); // alternative for DATEONLY

    // 1) fetch active unavailability records ONCE
    const unavailableRecords = await GuideUnavailability.findAll({
      where: {
        startDate: { [Op.lte]: startOfToday },
        endDate: { [Op.gte]: startOfToday },
        // If using DATEONLY, replace startOfToday with todayStr above
      },
      attributes: ["guideId"],
      raw: true,
    });

    const unavailableIds = unavailableRecords.map((r) => r.guideId);

    // 2) build queries based on filter, safely handling empty unavailableIds
    let guides = [];
    if (filter === "available") {
      const where = { status: "approved" };
      if (unavailableIds.length) where.id = { [Op.notIn]: unavailableIds };
      guides = await Guide.findAll({ where });
    } else if (filter === "unavailable") {
      if (unavailableIds.length) {
        guides = await Guide.findAll({
          where: { id: { [Op.in]: unavailableIds } },
        });
      } else {
        guides = []; // no currently unavailable guides
      }
    } else {
      guides = await Guide.findAll({ where: { status: "approved" } });
    }

    // 3) counts
    const availableGuidesCount = await Guide.count(
      unavailableIds.length
        ? { where: { status: "approved", id: { [Op.notIn]: unavailableIds } } }
        : { where: { status: "approved" } }
    );

    // count distinct guideId so multiple unavailability rows for same guide don't inflate count
    const unavailableGuidesCount = await GuideUnavailability.count({
      where: {
        startDate: { [Op.lte]: startOfToday },
        endDate: { [Op.gte]: startOfToday },
      },
      distinct: true,
      col: "guideId",
    });

    // 4) render
    return res.render("AdminView/guideList", {
      guides,
      filter,
      countUsers: {
        availableGuides: availableGuidesCount,
        unavailableGuides: unavailableGuidesCount,
      },
    });
  } catch (error) {
    console.error("Error fetching guides:", error);
    req.flash("error", "Failed to fetch guides. Please try again later.");
    return res.redirect("/dashboard");
  }
};

export const editGuideForm = async (req, res) => {
  try {
    const admin = req.session.admin;
    const guideId = req.params.id;
    const guide = await GuideModel.findByPk(guideId);
    if (!guide) {
      req.flash("error", "Guide not found");
      return res.redirect("/guide/list");
    }
    console.log("guide in editform", JSON.stringify(guide, null, 2));
    res.render("AdminView/guideEdit", { admin, guide });
  } catch (error) {
    console.error("Error loading guide edit form:", error);
    req.flash("error", "Failed to load guide edit form");
    res.redirect("/guide/list");
  }
};

export const updateGuide = async (req, res) => {
  try {
    const guideId = req.params.id;

    const guide = await GuideModel.findByPk(guideId); // fetch current guide

    if (!guide) {
      req.flash("error", "Guide not found");
      return res.redirect("/guide/list");
    }

    const {
      fullName,
      gender,
      emailAddress,
      phoneNumber,
      address,
      city,
      state,
      country,
      professionalSummary,
      workExperience,
      certifications,
      languageProficiency,
      education,
      typesOfTours,
      otherTourType,
      destinationsGuided,
      groupSizesManaged,
      historyCultureRating,
      navigationRating,
      communicationRating,
      problemSolvingRating,
      availability,
      preferredLocations,
      reference1,
      reference2,
      additionalInfo,
      idProofType,
      idProofNumber,
      canDrive,
      driverLicense,
      chargesPerDay,
    } = req.body;

    const updateData = {
      fullName,
      gender,
      emailAddress,
      phoneNumber,
      address,
      city,
      state,
      country,
      professionalSummary,
      workExperience: parseToArray(workExperience),
      certifications: parseToArray(certifications),
      languageProficiency: parseToArray(languageProficiency),
      education: parseToArray(education),
      typesOfTours: parseToArray(typesOfTours),
      destinationsGuided: parseToArray(destinationsGuided),
      availability: parseToArray(availability),
      preferredLocations: parseToArray(preferredLocations),
      reference1,
      reference2,
      additionalInfo,
      idProofType,
      idProofNumber,
      canDrive: canDrive === "true",
      driverLicense,
      groupSizesManaged,
      historyCultureRating,
      navigationRating,
      communicationRating,
      problemSolvingRating,
      otherTourType,
      chargesPerDay,
    };

    // Only update profileImage if a new file is uploaded
    if (req.file) {
      updateData.profileImage = req.file.filename;
    } else {
      updateData.profileImage = guide.profileImage; // keep existing image
    }

    const [updated] = await GuideModel.update(updateData, {
      where: { guideId },
    });

    if (updated) {
      req.flash("success", "Guide updated successfully");
    } else {
      req.flash("error", "Guide not found or no changes made");
    }

    res.redirect("/guide/list");
  } catch (error) {
    console.error("Error updating guide:", error);
    req.flash("error", "Failed to update guide");
    res.redirect("/guide/list");
  }
};

export const deleteguide = async (req, res) => {
  try {
    const guideId = req.params.id;

    const deleted = await GuideModel.destroy({
      where: { guideId }, // <-- Use the correct column name
    });

    if (deleted) {
      req.flash("success", "Guide deleted successfully");
    } else {
      req.flash("error", "Guide not found");
    }
  } catch (err) {
    console.error("Delete guide error:", err);
    req.flash("error", "Error deleting guide");
  }

  res.redirect("/guide/list");
};

export const viewGuideDetails = async (req, res) => {
  try {
    const guideId = req.params.id;

    // Fetch guide by ID
    const guide = await GuideModel.findByPk(guideId);

    if (!guide) {
      req.flash("error", "Guide not found");
      return res.redirect("/guide/list"); // redirect to guide list if not found
    }

    // Convert to plain object for Handlebars
    const guideData = guide.get({ plain: true });

    // Render the view and pass guide data
    res.render("AdminView/guideViewDetails", { guide: guideData });
  } catch (error) {
    console.error("Error fetching guide details:", error);
    req.flash("error", "Failed to fetch guide details");
    res.redirect("/guide/list");
  }
};
// Driver Management

// export const addDriverForm = async (req, res) => {
//     try {
//         const admin = req.session.admin;
//         return res.render("AdminView/adddriver", { admin });
//     } catch (err) {
//         console.log(err);
//     }
// };

// export const addDriver = async (req, res) => {
//     try {

//         const encryptedPassword = encrypt(req.body.password);
//         // Required fields
//         const requiredFields = [
//             'name', 'licenseNumber', 'licenseExpiry',
//             'phone', 'city', 'state', 'country'
//         ];

//         const missingFields = requiredFields.filter(field => !req.body[field]);

//         if (missingFields.length > 0) {
//             req.flash('error', `Missing required fields: ${missingFields.join(', ')}`);
//             return res.redirect('/driver/addform');
//         }

//         // Expiry date check
//         const licenseExpiry = new Date(req.body.licenseExpiry);
//         if (licenseExpiry < new Date()) {
//             req.flash('error', 'License has already expired');
//             return res.redirect('/driver/addform');
//         }

//         // Check duplicate license or phone
//         const existingDriver = await DriverModel.findOne({
//             where: {
//                 [Op.or]: [
//                     { licenseNumber: req.body.licenseNumber },
//                     { phone: req.body.phone }
//                 ]
//             }
//         });

//         if (existingDriver) {
//             const conflicts = [];
//             if (existingDriver.licenseNumber === req.body.licenseNumber) {
//                 conflicts.push('license number');
//             }
//             if (existingDriver.phone === req.body.phone) {
//                 conflicts.push('phone number');
//             }
//             req.flash('error', `Driver with this ${conflicts.join(' and ')} already exists`);
//             return res.redirect('/driver/addform');
//         }

//         // Save new driver
//         await DriverModel.create({
//             name: req.body.name,
//             licenseNumber: req.body.licenseNumber,
//             licenseExpiry: req.body.licenseExpiry,
//             phone: req.body.phone,
//             email: req.body.email || null,
//             password: encryptedPassword,
//             address: req.body.address || null,
//             city: req.body.city,
//             state: req.body.state,
//             country: req.body.country,
//             pincode: req.body.pincode || null,
//             experienceYears: req.body.experienceYears || 0,
//             isAvailable: req.body.isAvailable !== undefined ? req.body.isAvailable : true,
//             rating: 0.0,
//             profilePhoto: req.file ? req.file.filename : null,
//             aadharNumber: req.body.aadharNumber || null,
//             panNumber: req.body.panNumber || null,
//             bloodGroup: req.body.bloodGroup || null,
//             emergencyContact: req.body.emergencyContact || null,
//             isActive: true
//         });

//         req.flash('success', 'Driver added successfully');
//         return res.redirect('/driver/addform');

//     } catch (error) {
//         console.error('Error adding driver:', error);
//         req.flash('error', 'Something went wrong while adding the driver');
//         return res.redirect('/driver/addform');
//     }
// };

// export const getAllDrivers = async (req, res) => {
//     try {
//         const admin = req.session.admin;
//         const drivers = await DriverModel.findAll({
//             order: [['createdAt', 'DESC']]
//         });

//         return res.render('AdminView/driverlist', {
//             admin,
//             drivers,
//             success: req.flash('success'),
//             error: req.flash('error')
//         });
//     } catch (error) {
//         console.error('Error fetching drivers:', error);
//         req.flash('error', 'Unable to fetch driver list');
//         return res.redirect('/dashboard');
//     }
// };

// Show edit form for driver
// export const editDriverForm = async (req, res) => {
//     try {
//         const admin = req.session.admin;
//         const driverId = req.params.id;
//         const driver = await DriverModel.findByPk(driverId);
//         if (!driver) {
//             req.flash("error", "Driver not found");
//             return res.redirect("/driver/list");
//         }
//         res.render("AdminView/driverEdit", { admin, driver });
//     } catch (error) {
//         console.error("Error loading driver edit form:", error);
//         req.flash("error", "Failed to load driver edit form");
//         res.redirect("/driver/list");
//     }
// };

// // Update driver
// export const updateDriver = async (req, res) => {
//     try {
//         const driverId = req.params.id;
//         const {
//             name,
//             licenseNumber,
//             licenseExpiry,
//             phone,
//             email,
//             address,
//             city,
//             state,
//             country,
//             pincode,
//             experienceYears,
//             isAvailable,
//             aadharNumber,
//             panNumber,
//             bloodGroup,
//             emergencyContact
//         } = req.body;

//         const updateData = {
//             name,
//             licenseNumber,
//             licenseExpiry,
//             phone,
//             email,
//             address,
//             city,
//             state,
//             country,
//             pincode,
//             experienceYears: experienceYears || 0,
//             isAvailable: isAvailable !== undefined ? isAvailable : true,
//             aadharNumber,
//             panNumber,
//             bloodGroup,
//             emergencyContact
//         };
//         if (req.file) {
//             updateData.profilePhoto = req.file.filename;
//         }

//         const [updated] = await DriverModel.update(updateData, { where: { driverId } });

//         if (updated) {
//             req.flash("success", "Driver updated successfully");
//         } else {
//             req.flash("error", "Driver not found or no changes made");
//         }
//         res.redirect("/driver/list");
//     } catch (error) {
//         console.error("Error updating driver:", error);
//         req.flash("error", "Failed to update driver");
//         res.redirect("/driver/list");
//     }
// };

// export const deleteDriver = async (req, res) => {
//     try {
//         const driverId = req.params.id;

//         const deleted = await DriverModel.destroy({
//             where: { driverId } // <-- Use the correct column name for your Driver model
//         });

//         if (deleted) {
//             req.flash("success", "Driver deleted successfully");
//         } else {
//             req.flash("error", "Driver not found");
//         }
//     } catch (err) {
//         console.error("Delete driver error:", err);
//         req.flash("error", "Error deleting driver");
//     }

//     res.redirect("/driver/list");
// };

// async function assignToCab(cabId, driverId, guideId, assignmentType) {
//     const cab = await CabModel.findByPk(cabId);
//     if (!cab) throw new Error('Cab not found');

//     if (assignmentType === 'driver' && !driverId) {
//         throw new Error('Driver ID required');
//     }

//     if (assignmentType === 'guide-as-driver') {
//         const guide = await GuideModel.findByPk(guideId);
//         if (!guide || !guide.canDrive) {
//             throw new Error('This guide cannot drive');
//         }
//     }

//     if (assignmentType === 'both') {
//         if (!driverId || !guideId) throw new Error('Both Driver and Guide are required');
//     }

//     return await CabAssignmentModel.create({
//         cabId,
//         driverId: driverId || null,
//         guideId: guideId || null,
//         assignmentType
//     });
// };

// export const cabAssignment = async (req, res) => {
//     const admin = req.session.admin;
//     const cabs = await CabModel.findAll();
//     const drivers = await DriverModel.findAll();
//     const guides = await GuideModel.findAll();

//     res.render('AdminView/assigncab', {
//         admin,
//         cabs,
//         drivers,
//         guides,
//         success: req.flash('success'),
//         error: req.flash('error')
//     });
// };

// export const updateCabAssignTo = async (req, res) => {
//     try {
//         const { cabId, driverId, guideId, assignmentType } = req.body;

//         console.log("Form Data:", req.body);

//         if (!cabId || !assignmentType) {
//             req.flash("error", "Cab ID and assignment type are required");
//             return res.redirect("/cab/assign/form");
//         }

//         await assignToCab(cabId, driverId, guideId, assignmentType);

//         await CabModel.update(
//             { hasDedicatedDriver: assignmentType !== 'guide-as-driver' },
//             { where: { cabId } }
//         );

//         req.flash("success", "Cab assignment successful");
//         return res.redirect("/cab/assign/form");

//     } catch (err) {
//         console.error("Assignment error:", err);
//         req.flash("error", err.message);
//         res.redirect("/cab/assign/form");
//     }
// };

// export const getAllAssignCab = async (req, res) => {
//     try {
//         const admin = req.session.admin;

//         const assignments = await CabAssignment.findAll({
//             include: [
//                 {
//                     model: Guide,
//                     as: 'assignedGuide',
//                     attributes: ['guideId', 'guidename', 'email', 'phonenumber']
//                 },
//                 {
//                     model: Driver,
//                     as: 'assignedDriver',
//                     attributes: ['driverId', 'name', 'email', 'phone']
//                 }
//             ],
//             order: [['createdAt', 'DESC']]
//         });

//         console.log('Assignments with Guide & Driver:', JSON.stringify(assignments, null, 2));

//         res.render('AdminView/cabassignmentlist', {
//             admin,
//             assignments
//         });

//     } catch (error) {
//         console.error('Error fetching cab assignments:', error);
//         req.flash('error', 'Unable to fetch cab assignment list');
//         return res.redirect('/dashboard');
//     }
// };

// export const editCabForm = async (req, res) => {
//     try {
//         const admin = req.session.admin;
//         const cabId = req.params.id;
//         const cab = await CabModel.findByPk(cabId);
//         if (!cab) {
//             req.flash("error", "Cab not found");
//             return res.redirect("/cab/list");
//         }
//         res.render("AdminView/cabEdit", { admin, cab });
//     } catch (error) {
//         console.error("Error loading cab edit form:", error);
//         req.flash("error", "Failed to load cab edit form");
//         res.redirect("/cab/list");
//     }
// };

// export const updateCab = async (req, res) => {
//     try {
//         const cabId = req.params.id;
//         const {
//             cabtype,
//             cabseats,
//             cabnumber,
//             price_per_km,
//             price_per_day
//         } = req.body;

//         // Optionally handle image update
//         const updateData = {
//             cabtype,
//             cabseats: parseInt(cabseats),
//             cabnumber: cabnumber.toUpperCase().replace(/\s/g, ''),
//             price_per_km: parseFloat(price_per_km),
//             price_per_day: parseFloat(price_per_day)
//         };
//         if (req.file) {
//             updateData.imagePath = req.file.filename;
//         }
//         const [updated] = await CabModel.update(updateData, { where: { cabId } });

//         if (updated) {
//             req.flash("success", "Cab updated successfully");
//         } else {
//             req.flash("error", "Cab not found or no changes made");
//         }
//         res.redirect("/cab/list");
//     } catch (error) {
//         console.error("Error updating cab:", error);
//         req.flash("error", "Failed to update cab");
//         res.redirect("/cab/list");
//     }
// };

// export const deleteCab = async (req, res) => {
//     try {
//         const cabId = req.params.id;

//         const deleted = await CabModel.destroy({
//             where: { cabId }
//         });

//         if (deleted) {
//             req.flash("success", "Cab deleted successfully");
//         } else {
//             req.flash("error", "Cab not found");
//         }
//     } catch (err) {
//         console.error("Delete cab error:", err);
//         req.flash("error", "Error deleting cab");
//     }

//     res.redirect("/cab/list");
// };

export const addbannerform = async (req, res) => {
  try {
    return res.render("AdminView/Frontend/banner_add");
  } catch (err) {
    req.flash(
      "error",
      "Server error occurred while rendering the addbannerform."
    );
    return res.redirect("/banner/addform");
  }
};

export const addBanner = async (req, res) => {
  try {
    const titles = req.body.title; // This will be an array
    const images = req.files; // This will be an array of file objects

    if (!titles || !images || titles.length !== images.length) {
      req.flash("error", "Mismatch in number of titles and images.");
      return res.redirect("/banner/addform");
    }

    const bannerData = titles.map((title, i) => ({
      title,
      image: images[i].filename,
    }));

    await BannerModel.bulkCreate(bannerData);

    req.flash("success", "Banners uploaded successfully!");
    return res.redirect("/banner/addform");
  } catch (error) {
    console.error("Add Multiple Banners Error:", error);
    req.flash("error", "Server error while uploading banners.");
    return res.redirect("/banner/addform");
  }
};

export const getAllBanners = async (req, res) => {
  try {
    const banners = await BannerModel.findAll({
      order: [["createdAt", "DESC"]],
    });

    res.render("AdminView/Frontend/banner_list", {
      banners,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Render Banner List Error:", error);
    req.flash("error", "Server error while loading banners.");
    res.redirect("/dashboard");
  }
};

// Show edit form for banner
export const editBannerForm = async (req, res) => {
  try {
    const bannerId = req.params.id;
    const banner = await BannerModel.findByPk(bannerId);
    if (!banner) {
      req.flash("error", "Banner not found");
      return res.redirect("/banner/list");
    }
    res.render("AdminView/Frontend/banner_Edit", { banner });
  } catch (error) {
    console.error("Error loading banner edit form:", error);
    req.flash("error", "Failed to load banner edit form");
    res.redirect("/banner/list");
  }
};

export const updateBanner = async (req, res) => {
  try {
    const bannerId = req.params.id;
    const { title } = req.body;
    const updateData = { title };

    if (req.file) {
      updateData.image = req.file.filename;
    }

    const [updated] = await BannerModel.update(updateData, {
      where: { id: bannerId },
    });

    if (updated) {
      req.flash("success", "Banner updated successfully");
    } else {
      req.flash("error", "Banner not found or no changes made");
    }
    res.redirect("/banner/list");
  } catch (error) {
    console.error("Error updating banner:", error);
    req.flash("error", "Failed to update banner");
    res.redirect("/banner/list");
  }
};

export const deleteBanner = async (req, res) => {
  try {
    const id = req.params.id;

    const deleted = await BannerModel.destroy({
      where: { id },
    });

    if (deleted) {
      req.flash("success", "Banner deleted successfully");
    } else {
      req.flash("error", "Banner not found");
    }
  } catch (err) {
    console.error("Delete banner error:", err);
    req.flash("error", "Error deleting banner");
  }

  res.redirect("/banner/list");
};

export const addFaqForm = async (req, res) => {
  try {
    return res.render("AdminView/Frontend/FAQ_add");
  } catch (err) {
    req.flash("error", "Server error occurred while rendering the addfaqform.");
    return res.redirect("/dashbord");
  }
};

export const addFAQs = async (req, res) => {
  try {
    const { question, answer } = req.body;

    if (!question || !answer || question.length !== answer.length) {
      req.flash("error", "Please ensure all FAQ fields are properly filled.");
      return res.redirect("/faq/addform");
    }

    const faqData = question.map((q, i) => ({
      question: q,
      answer: answer[i],
    }));

    await FAQModel.bulkCreate(faqData);

    req.flash("success", "FAQs added successfully.");
    return res.redirect("/faq/addform");
  } catch (error) {
    console.error("FAQ Error:", error);
    req.flash("error", "Server error while saving FAQs.");
    return res.redirect("/faq/addform");
  }
};

export const listFAQs = async (req, res) => {
  try {
    const faqs = await FAQModel.findAll({
      order: [["createdAt", "DESC"]],
    });

    return res.render("AdminView/Frontend/FAQ_list", {
      admin: req.session.admin, // or however you pass the session
      faqs,
    });
  } catch (error) {
    console.error("FAQ List Error:", error);
    req.flash("error", "Unable to fetch FAQs.");
    return res.redirect("/dashboard");
  }
};

export const editFaqForm = async (req, res) => {
  try {
    const admin = req.session.admin;
    const id = req.params.id;
    const faq = await FAQModel.findByPk(id);
    if (!faq) {
      req.flash("error", "FAQ not found");
      return res.redirect("/faq/list");
    }
    res.render("AdminView/Frontend/FAQ_edit", { admin, faq });
  } catch (error) {
    console.error("Error loading FAQ edit form:", error);
    req.flash("error", "Failed to load FAQ edit form");
    res.redirect("/faq/list");
  }
};

export const updateFaq = async (req, res) => {
  try {
    const id = req.params.id;
    const { question, answer } = req.body;
    const updateData = { question, answer };

    const [updated] = await FAQModel.update(updateData, { where: { id } });

    if (updated) {
      req.flash("success", "FAQ updated successfully");
    } else {
      req.flash("error", "FAQ not found or no changes made");
    }
    res.redirect("/faq/list");
  } catch (error) {
    console.error("Error updating FAQ:", error);
    req.flash("error", "Failed to update FAQ");
    res.redirect("/faq/list");
  }
};

export const deleteFAQ = async (req, res) => {
  try {
    const id = req.params.id;

    const deleted = await FAQModel.destroy({
      where: { id },
    });

    if (deleted) {
      req.flash("success", "FAQ deleted successfully");
    } else {
      req.flash("error", "FAQ not found");
    }
  } catch (err) {
    console.error("Delete FAQ error:", err);
    req.flash("error", "Error deleting FAQ");
  }

  res.redirect("/faq/list");
};

export const addBlogForm = async (req, res) => {
  try {
    const categories = await VlogCategory.findAll();
    console.log("Categories:", categories);

    return res.render("AdminView/Frontend/blog_add", { categories });
  } catch (error) {
    req.flash("error", "Server error occurred while rendering the addfaqform.");
    return res.redirect("/dashbord");
  }
};

export const addBlogs = async (req, res) => {
  try {
    const { title, heading, description, category_id } = req.body;
    const files = req.files;
    console.log("first", category_id, files);

    if (!title || !heading || !description || !files || !category_id) {
      req.flash("error", "All fields including images are required.");
      return res.redirect("/blog/addform");
    }

    if (title.length !== files.length) {
      req.flash(
        "error",
        "Mismatch between number of titles and uploaded images."
      );
      return res.redirect("/blog/addform");
    }

    const blogData = title.map((_, i) => ({
      title: title[i],
      heading: heading[i],
      description: description[i],
      image: files[i].filename,
      category_id: category_id[i], // Assuming category_id is also an array
    }));

    await BlogModel.bulkCreate(blogData);

    req.flash("success", "Blogs added successfully.");
    return res.redirect("/blog/addform");
  } catch (error) {
    console.error("Add Blog Error:", error);
    req.flash("error", "Server error occurred while adding blogs.");
    return res.redirect("/blog/addform");
  }
};

export const listBlogs = async (req, res) => {
  try {
    const blogs = await BlogModel.findAll({
      attributes: { exclude: ["category_id"] },
      include: [
        {
          model: VlogCategory,
          as: "category",
          attributes: ["name"], // Adjust attributes as needed
        },
      ],
      order: [["createdAt", "DESC"]],
      // raw: true,
      nest: true,
    });
    console.log("blogs", blogs);

    return res.render("AdminView/Frontend/blog_list", {
      admin: req.session.admin,
      blogs,
    });
  } catch (error) {
    console.error("Blog List Error:", error);
    req.flash("error", "Failed to fetch blog list.");
    return res.redirect("/dashboard");
  }
};

export const editBlogForm = async (req, res) => {
  try {
    const admin = req.session.admin;
    const id = req.params.id;
    const blog = await BlogModel.findByPk(id);
    if (!blog) {
      req.flash("error", "Blog not found");
      return res.redirect("/blog/list");
    }
    res.render("AdminView/Frontend/blog_edit", { admin, blog });
  } catch (error) {
    console.error("Error loading blog edit form:", error);
    req.flash("error", "Failed to load blog edit form");
    res.redirect("/blog/list");
  }
};

export const updateBlog = async (req, res) => {
  try {
    const id = req.params.id;
    const { title, heading, description } = req.body;
    const updateData = { title, heading, description };

    if (req.file) {
      updateData.image = req.file.filename;
    }

    const [updated] = await BlogModel.update(updateData, { where: { id } });

    if (updated) {
      req.flash("success", "Blog updated successfully");
    } else {
      req.flash("error", "Blog not found or no changes made");
    }
    res.redirect("/blog/list");
  } catch (error) {
    console.error("Error updating blog:", error);
    req.flash("error", "Failed to update blog");
    res.redirect("/blog/list");
  }
};

export const deleteBlog = async (req, res) => {
  try {
    const id = req.params.id;

    const deleted = await BlogModel.destroy({
      where: { id },
    });

    if (deleted) {
      req.flash("success", "Blog deleted successfully");
    } else {
      req.flash("error", "Blog not found");
    }
  } catch (err) {
    console.error("Delete blog error:", err);
    req.flash("error", "Error deleting blog");
  }

  res.redirect("/blog/list");
};

export const addTestimonialForm = async (req, res) => {
  try {
    return res.render("AdminView/Frontend/testimonial_add");
  } catch (err) {
    req.flash(
      "error",
      "Server error occurred while rendering the testimonialform"
    );
    return res.redirect("/testimonial/addform");
  }
};

export const addTestimonial = async (req, res) => {
  try {
    const { name, description, rating } = req.body;
    const files = req.files;

    // Normalize all inputs as arrays
    const names = Array.isArray(name) ? name : [name];
    const descriptions = Array.isArray(description)
      ? description
      : [description];
    const ratings = Array.isArray(rating) ? rating : [rating];

    if (
      !names.length ||
      !descriptions.length ||
      !files?.length ||
      !ratings.length
    ) {
      req.flash("error", "All fields are required");
      return res.redirect("/testimonial/addform");
    }

    const testimonialsToAdd = [];

    for (let i = 0; i < names.length; i++) {
      if (!names[i] || !descriptions[i] || !ratings[i] || !files[i]) continue;

      // Validate numeric rating (1–5)
      const parsedRating = parseInt(ratings[i]);
      if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) continue;

      testimonialsToAdd.push({
        name: names[i],
        description: descriptions[i],
        rating: parsedRating,
        image: files[i].filename,
      });
    }

    if (testimonialsToAdd.length === 0) {
      req.flash("error", "No valid testimonials provided");
      return res.redirect("/testimonial/addform");
    }

    await TestimonialsModel.bulkCreate(testimonialsToAdd);

    req.flash("success", "Testimonials added successfully");
    res.redirect("/testimonial/addform");
  } catch (error) {
    console.error("Error adding testimonials:", error);
    req.flash("error", "Internal server error: " + error.message);
    res.redirect("/testimonial/addform");
  }
};

export const getTestimonialsList = async (req, res) => {
  try {
    const testimonials = await TestimonialsModel.findAll({
      order: [["id", "DESC"]],
    });

    res.render("AdminView/Frontend/testimonial_list", {
      admin: req.session.admin,
      testimonials,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error fetching testimonials:", error);
    req.flash("error", "Failed to load testimonials");
    res.redirect("/dashboard");
  }
};

export const editTestimonialForm = async (req, res) => {
  try {
    const admin = req.session.admin;
    const id = req.params.id;
    const testimonial = await TestimonialsModel.findByPk(id);
    if (!testimonial) {
      req.flash("error", "Testimonial not found");
      return res.redirect("/testimonial/list");
    }
    res.render("AdminView/Frontend/testimonial_Edit", { admin, testimonial });
  } catch (error) {
    console.error("Error loading testimonial edit form:", error);
    req.flash("error", "Failed to load testimonial edit form");
    res.redirect("/testimonial/list");
  }
};

export const updateTestimonial = async (req, res) => {
  try {
    const id = req.params.id;
    const { name, description, rating } = req.body;
    const updateData = {
      name,
      description,
      rating: parseInt(rating),
    };
    if (req.file) {
      updateData.image = req.file.filename;
    }

    const [updated] = await TestimonialsModel.update(updateData, {
      where: { id },
    });

    if (updated) {
      req.flash("success", "Testimonial updated successfully");
    } else {
      req.flash("error", "Testimonial not found or no changes made");
    }
    res.redirect("/testimonial/list");
  } catch (error) {
    console.error("Error updating testimonial:", error);
    req.flash("error", "Failed to update testimonial");
    res.redirect("/testimonial/list");
  }
};

export const deleteTestimonial = async (req, res) => {
  try {
    const id = req.params.id;

    const deleted = await TestimonialsModel.destroy({
      where: { id },
    });

    if (deleted) {
      req.flash("success", "Testimonial deleted successfully");
    } else {
      req.flash("error", "Testimonial not found");
    }
  } catch (err) {
    console.error("Delete error:", err);
    req.flash("error", "Error deleting testimonial");
  }

  res.redirect("/testimonial/list");
};

export const renderMarkDriverUnavailable = async (req, res) => {
  try {
    const admin = req.session.admin;
    if (!admin) {
      return res.redirect("/login");
    }
    const drivers = await Driver.findAll();
    res.render("AdminView/DriverUnavilable", {
      admin,
      drivers,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error rendering Mark Driver Unavailable page:", error);
    res.render("AdminView/DriverUnavilable", {
      admin: req.session.admin,
      drivers: [],
      error: "Failed to load drivers",
    });
  }
};

export const renderMarkGuideUnavailable = async (req, res) => {
  try {
    const admin = req.session.admin;
    if (!admin) {
      return res.redirect("/login");
    }

    // Fetch all guides
    const guides = await Guide.findAll();

    res.render("AdminView/guideUnavilable", {
      admin,
      guides,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error rendering Mark Guide Unavailable page:", error);
    return res.render("AdminView/guideUnavailable", {
      admin: req.session.admin,
      guides: [],
      success: [],
      error: "Failed to load guides",
    });
  }
};

export const editUnavailableGuide = async (req, res) => {
  try {
    const { id } = req.params;

    const unavailability = await GuideUnavailability.findByPk(id, {
      include: [{ model: Guide, as: "guide" }],
    });

    if (!unavailability) {
      req.flash("error", "Unavailability entry not found.");
      return res.redirect("/guide/GuideUnavailabilityList");
    }

    const guides = await Guide.findAll();

    console.log("guides", guides);
    console.log("unavailability", unavailability);

    res.render("AdminView/editUnavailableGuide", {
      admin: req.session.admin,
      unavailability,
      guides,
      selectedGuideId: unavailability.guideId, // pass selected ID
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error fetching unavailability for edit:", error);
    req.flash("error", "Internal Server Error");
    res.redirect("/guide/GuideUnavailabilityList");
  }
};

export const updateUnavailableGuide = async (req, res) => {
  try {
    const { id } = req.params;
    const { guideId, startDate, endDate, reason } = req.body;

    const entry = await GuideUnavailability.findByPk(id);
    if (!entry) {
      req.flash("error", "Unavailability not found.");
      return res.redirect("/guide/unavailable/list");
    }

    await entry.update({
      guideId,
      startDate,
      endDate,
      reason,
    });

    req.flash("success", "Guide unavailability updated successfully.");

    res.redirect("/guide/unavailable/list");
  } catch (error) {
    console.error("Error updating unavailability:", error);
    req.flash("error", "Failed to update entry.");
    res.redirect("/guide/unavailable/list");
  }
};

GuideUnavailability.belongsTo(Guide, { foreignKey: "guideId" });

export const listGuideUnavailabilities = async (req, res) => {
  try {
    const admin = req.session.admin;
    if (!admin) return res.redirect("/login");

    const unavailabilities = await GuideUnavailability.findAll({
      include: [
        {
          model: Guide,
          attributes: ["fullName", "emailAddress", "phoneNumber"], // You can add more fields if needed
        },
      ],
      order: [["startDate", "DESC"]],
    });

    console.log(
      "Guide Unavailabilities:",
      JSON.stringify(unavailabilities, null, 2)
    );

    res.render("AdminView/GuideUnavailabilityList", {
      admin,
      unavailabilities,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error loading guide unavailability list:", error);
    res.render("AdminView/GuideUnavailabilityList", {
      admin: req.session.admin,
      unavailabilities: [],
      error: "Failed to load data",
    });
  }
};

export const listCareerGuides = async (req, res) => {
  try {
    const admin = req.session.admin;
    const guides = await Carrerguide.findAll({
      order: [["createdAt", "DESC"]],
    });

    res.render("AdminView/CareerGuideList", {
      admin,
      guides,
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error loading guide list:", error);
    req.flash("error", "Could not load guide list.");
    res.redirect("/admin/dashboard");
  }
};

export const renderPendingCareerGuides = async (req, res) => {
  try {
    const admin = req.session.admin;
    if (!admin) return res.redirect("/admin/login");

    const careerGuides = await Carrerguide.findAll({
      where: { status: "Pending" },
    });

    res.render("AdminView/CareerGuideList", {
      admin,
      careerGuides,
      status: "Pending",
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (error) {
    console.error("Error loading pending guides:", error);
    res.status(500).send("Server error");
  }
};

export const rejectCareerGuide = async (req, res) => {
  try {
    const admin = req.session.admin;
    if (!admin) return res.redirect("/admin/login");

    const { id } = req.params;

    // Update the guide's status to "Rejected"
    await Carrerguide.update(
      { status: "Rejected" },
      { where: { guideId: id } }
    );

    req.flash("success", "Guide rejected successfully.");

    // Redirect to the same page (pending list)
    res.redirect("/careerguides/pending");
  } catch (error) {
    console.error("Error rejecting guide:", error);
    req.flash("error", "Error rejecting guide.");
    res.redirect("/admin/careerguides/pending");
  }
};

export const renderRejectedCareerGuides = async (req, res) => {
  try {
    const admin = req.session.admin;
    if (!admin) return res.redirect("/admin/login");

    const careerGuides = await Carrerguide.findAll({
      where: { status: "Rejected" },
    });

    // Count rejected
    const rejectedCount = careerGuides.length;

    res.render("AdminView/CareereRejectGuide", {
      admin,
      careerGuides,
      rejectedCount, // pass count to template
      status: "Rejected",
      success: req.flash("success"),
      error: req.flash("error"),
    });
  } catch (err) {
    console.error("Error loading rejected guides:", err);
    req.flash("error", "Server error");
    res.redirect("/admin/dashboard");
  }
};

export const approveCareerGuide = async (req, res) => {
  try {
    const admin = req.session.admin;
    if (!admin) return res.redirect("/admin/login");

    const { id } = req.params;
    const { chargesPerDay } = req.body;
    console.log("chargesPerDay:", chargesPerDay);

    // ✅ Validate payment amount
    if (!chargesPerDay || isNaN(chargesPerDay) || chargesPerDay <= 0) {
      req.flash(
        "error",
        "Please enter a valid payment per day amount before approval."
      );
      return res.redirect("/careerguides/pending");
    }

    // ✅ Fetch guide from pending list
    const approvedGuide = await Carrerguide.findByPk(id);
    if (!approvedGuide) {
      req.flash("error", "Guide not found.");
      return res.redirect("/careerguides/pending");
    }

    const {
      fullName,
      gender,
      emailAddress,
      phoneNumber,
      address,
      city,
      state,
      country,
      professionalSummary,
      workExperience,
      certifications,
      languageProficiency,
      education,
      typesOfTours,
      otherTourType,
      destinationsGuided,
      availability,
      preferredLocations,
      reference1,
      reference2,
      additionalInfo,
      idProofType,
      idProofNumber,
      profileImage,
      groupSizesManaged,
      historyCultureRating,
      navigationRating,
      communicationRating,
      problemSolvingRating,
    } = approvedGuide;

    // ✅ Generate password & hash
    const password = Math.random().toString(36).slice(-8);
    const encryptedPassword = await bcrypt.hash(password, 10);

    // ✅ Save approved guide with payment info
    const newGuide = await GuideModel.create({
      fullName,
      gender,
      emailAddress,
      phoneNumber,
      address,
      city,
      state,
      country,
      professionalSummary,
      workExperience,
      certifications,
      languageProficiency,
      education,
      typesOfTours,
      otherTourType,
      destinationsGuided,
      availability,
      preferredLocations,
      reference1,
      reference2,
      additionalInfo,
      idProofType,
      idProofNumber,
      profileImage,
      groupSizesManaged,
      historyCultureRating,
      navigationRating,
      communicationRating,
      problemSolvingRating,
      chargesPerDay,
      password: encryptedPassword,
      status: "Approved",
    });

    // ✅ Remove from pending table
    await Carrerguide.destroy({ where: { guideId: id } });

    // ✅ Send login credentials
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: `"SafariX Support" <${process.env.EMAIL_USER}>`,
      to: emailAddress,
      subject: "Your Guide Registration is Approved 🎉",
      text: `Hello ${fullName},

Your guide account has been successfully approved!

💼 Login Details:
Email: ${emailAddress}
Password: ${password}
Daily Payment: ₹${chargesPerDay}

Please keep this information safe and update your password after first login.

Best Regards,
SafariX Team`,
    };

    await transporter.sendMail(mailOptions);

    // ✅ Redirect with success message
    req.flash("success", "Guide approved successfully and login details sent.");
    res.redirect("/careerguides/pending");
  } catch (error) {
    console.error("Error approving guide:", error);
    req.flash("error", "Server error while approving guide.");
    res.redirect("/careerguides/pending");
  }
};

export const createCoupon = async (req, res) => {
  try {
    const { discountType, discountValue, location } = req.body;

    if (!discountType || !discountValue) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required fields" });
    }

    const expiryDate = new Date();
    expiryDate.setHours(expiryDate.getHours() + 24); // expires in 24 hrs

    const newCoupon = await Coupon.create({
      code: generateCouponCode(),
      discountType,
      discountValue,
      location,
      expiryDate,
    });

    res.redirect("/couponsList"); // redirect after creation
  } catch (error) {
    console.error("Error creating coupon:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const renderCouponForm = async (req, res) => {
  try {
    res.render("AdminView/coupon_form", { admin: req.session.admin });
  } catch (error) {
    console.error("Error listing coupons:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const listCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.findAll({ order: [["createdAt", "DESC"]] });
    res.render("AdminView/Coupon_list", { admin: req.session.admin, coupons });
  } catch (error) {
    console.error("Error listing coupons:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const deleteCoupon = async (req, res) => {
  try {
    const { id } = req.params;
    await Coupon.destroy({ where: { id } });

    req.flash("success", "Coupon deleted successfully");

    res.redirect("/couponsList");
  } catch (error) {
    console.error("Error deleting coupon:", error);
    req.flash("error", "Failed to delete coupon");
    res.redirect("/couponsList");
  }
};

export const addVlogCategory = async (req, res) => {
  try {
    const { name } = req.body;

    // Validate that name and description are provided
    if (!name || !Array.isArray(name) || !name.length) {
      req.flash("error", "Category name is required");
      return res.redirect("/vlogcategory/add");
    }

    const categories = name.map((catName, index) => ({
      name: catName,
      //description: description[index] || "", // Default to an empty string if no description
    }));

    // Save each category
    for (const category of categories) {
      await VlogCategory.create(category);
    }

    req.flash("success", "Vlog category(s) added successfully");
    //Redirect after successful addition
    return res.redirect("/vlog-category/list");
  } catch (err) {
    console.error("Add Vlog Category Error:", err);
    req.flash("error", "Error adding category");
    return res.redirect("/vlogcategory/add");
  }
};

export const renderVlogCategoryForm = async (req, res) => {
  try {
    res.render("AdminView/Frontend/VlogCategory_form", {
      admin: req.session.admin,
    });
  } catch (error) {
    console.error("Error rendering vlog category form:", error);
    req.flash("error", "Failed to load vlog category form");
    res.redirect("/vlogcategory/add");
  }
};

export const getVlogCategories = async (req, res) => {
  try {
    // Fetch all vlog categories from the database
    const categories = await VlogCategory.findAll();
    // Render the categories on the admin view
    res.render("AdminView/Frontend/VlogCategory_List", {
      vlogCategories: categories,
      admin: req.session.admin, // Pass the admin session if needed
    });
  } catch (error) {
    console.error("Error fetching vlog categories:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

export const editVlogCategoryForm = async (req, res) => {
  try {
    const admin = req.session.admin;
    const id = req.params.id;
    // Find the vlog category by primary key (ID)
    const vlogCategory = await VlogCategory.findByPk(id);
    if (!vlogCategory) {
      req.flash("error", "Vlog category not found");
      return res.redirect("VlogCategory_List"); // Redirect to the list if not found
    }
    // Render the edit form with the fetched category information
    res.render("AdminView/Frontend/editVlogCategoryForm", {
      admin,
      vlogCategory,
    });
  } catch (error) {
    console.error("Error loading vlog category edit form:", error);
    req.flash("error", "Failed to load vlog category edit form");
    res.redirect("VlogCategory_List"); // Redirect to the list on error
  }
};

export const updateVlogCategory = async (req, res) => {
  try {
    const id = req.params.id; // Get the category ID from the route parameters
    const { name, description } = req.body; // Destructure name and description from the request body

    // Prepare the update data
    const updateData = {
      name,
      description,
    };

    // Update the vlog category in the database
    const [updated] = await VlogCategory.update(updateData, { where: { id } });

    if (updated) {
      req.flash("success", "Vlog category updated successfully");
    } else {
      req.flash("error", "Vlog category not found or no changes made");
    }

    res.redirect("/vlog-category/list"); // Redirect to the list page after update
  } catch (error) {
    console.error("Error updating vlog category:", error);
    req.flash("error", "Failed to update vlog category");
    res.redirect("/vlog-category/list"); // Redirect to the list page on error
  }
};

export const deleteVlogCategory = async (req, res) => {
  try {
    const id = req.params.id; // Get the category ID from the route parameters
    // Delete the vlog category from the database
    const deleted = await VlogCategory.destroy({
      where: { id },
    });
    if (deleted) {
      req.flash("success", "Vlog category deleted successfully");
    } else {
      req.flash("error", "Vlog category not found");
    }
  } catch (err) {
    console.error("Delete error:", err);
    req.flash("error", "Error deleting vlog category");
  }
  res.redirect("/vlog-category/list");
};

// Payment Management
export const getAllPayments = async (req, res) => {
  try {
    const paymentList = await payments.findAll({
      order: [["createdAt", "DESC"]],
    });

    res.render("AdminView/Frontend/payment_Table", {
      admin: req.session.admin,
      payments: paymentList.map((p) => p.toJSON()), // convert Sequelize objects to plain
    });
  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).send("Internal Server Error");
  }
};

// Booking Management
export const getAllBookings = async (req, res) => {
  try {
    const allBookings = await bookings.findAll({
      order: [["createdAt", "DESC"]],
    });

    // Format dates using moment
    const formattedBookings = allBookings.map((b) => ({
      ...b.toJSON(),
      startDateFormatted: moment(b.startDate).format("YYYY-MM-DD HH:mm"),
      endDateFormatted: b.endDate
        ? moment(b.endDate).format("YYYY-MM-DD HH:mm")
        : "—",
      createdAtFormatted: moment(b.createdAt).format("YYYY-MM-DD HH:mm"),
    }));

    res.render("AdminView/Frontend/booking_table", {
      layout: false,
      bookings: formattedBookings,
    });
  } catch (err) {
    console.error("Error fetching bookings:", err);
    res.status(500).send("Server Error");
  }
};

// export const listCountries = await axios
