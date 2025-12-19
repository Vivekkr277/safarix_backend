import users from "../Models/ApiModel/UserModel.js";
import ContactUsModel from "../Models/ApiModel/ContactUsModel.js";
import BannerModel from "../Models/AdminModel/BannerModel.js";
import FAQModel from "../Models/AdminModel/FAQModel.js";
import GuideModel from "../Models/AdminModel/GuideModel.js";
import CabModel from "../Models/AdminModel/CabModel.js";
import TestimonialsModel from "../Models/AdminModel/TestimonialModel.js";
import nodemailer from "nodemailer";
import GuideUnavailability from "../Models/ApiModel/GuideUnavailability_Model.js";
import { Op, Sequelize, fn, col } from "sequelize";
import dotenv from "dotenv";
import bookings from "../Models/ApiModel/BookingModel.js";
import payments from "../Models/ApiModel/PaymentModel.js";
import GuideBooking from "../Models/AdminModel/GuideBookingModel.js";
import HotelCityModel from "../Models/ApiModel/HotelCityModel.js";
import BlogModel from "../Models/AdminModel/BlogModel.js";
// import { initiateRefund } from "./Payment_Controller.js";
import { initiateRefund } from "../Utils/refundHandler.js";
import Suscriber from "../Models/ApiModel/SuscriberModel.js";
dotenv.config();

import Transaction from "../Models/AdminModel/Transaction_Model.js";

import {
  hotels,
  cabs,
  guides,
  buses,
  flights,
} from "../Models/AdminModel/DataModel.js";

import { GoogleGenAI, Language } from "@google/genai";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

import { fetchHotels } from "./Service_Controller.js";
import axios from "axios";
import { getTboToken } from "../services/tboAuthService.js";
import insurance from "../Models/ApiModel/InsuranceModel.js";
import { cancelInsurancePolicy } from "./Insurance_Controller.js";
import { sendMail } from "../Utils/mailer/index.js";

export const registerOrLogin = async (req, res) => {
  try {
    const { fullname, phonenumber, emailid, password } = req.body;

    // ✅ Check if email is provided
    if (!emailid) {
      return res.status(401).json({
        success: false,
        message: "Email ID is required",
      });
    }

    console.log("emailid", req.body);

    // ✅ Email format validation
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
    if (!emailRegex.test(emailid)) {
      return res.status(401).json({ message: "Invalid email format" });
    }

    // ✅ Check if user already exists
    const user = await users.findOne({ where: { emailid } });

    // ✅ LOGIN FLOW
    if (user) {
      if (!password) {
        return res.status(401).json({
          success: false,
          userExists: true,
          message: "Password is required to login",
        });
      }

      const isValid = await bcrypt.compare(password, user.password);
      if (!isValid) {
        return res.status(401).json({ message: "Invalid password" });
      }

      // Generate tokens
      const token = jwt.sign({ id: user.id }, process.env.ACCESS_TOKEN_SECRET, {
        expiresIn: "1h",
      });
      const refreshToken = jwt.sign(
        { id: user.id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: "7d" }
      );

      user.refreshToken = refreshToken;
      await user.save();

      // Save session
      req.session.user = {
        id: user.id,
        fullname: user.fullname,
        emailid: user.emailid,
        phonenumber: user.phonenumber,
        refreshToken,
        token,
      };

      return res.status(201).json({
        status: true,
        message: "Login successful",
        token,
        refreshToken,
        user: req.session.user,
      });
    }

    // ✅ REGISTRATION FLOW
    const missingFields = [];
    if (!fullname) missingFields.push("fullname");
    if (!phonenumber) missingFields.push("phonenumber");
    if (!password) missingFields.push("password");

    if (missingFields.length > 0) {
      return res.status(401).json({
        success: false,
        userExists: false,
        message: `Missing fields for registration: ${missingFields.join(", ")}`,
      });
    }

    // ✅ Phone number validation (must be 10 to 12 digits)
    const phoneString = String(phonenumber);
    const phoneRegex = /^\d{10,12}$/;

    if (!phoneRegex.test(phoneString)) {
      return res.status(401).json({
        success: false,
        message: "Phone number must be between 10 to 12 digits",
      });
    }
    // ✅ Hash password and create new user
    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await users.create({
      fullname,
      phonenumber,
      emailid,
      password: hashedPassword,
    });

    return res.status(201).json({
      status: true,
      message: "Registration successful",
      user: {
        id: newUser.id,
        fullname: newUser.fullname,
        phonenumber: newUser.phonenumber,
        emailid: newUser.emailid,
      },
    });
  } catch (error) {
    console.error("Auth error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

export const UserLogout = async (req, res) => {
  try {
    req.session.destroy((err) => {
      if (err) {
        console.error("Error destroying session:", err);
        return res
          .status(500)
          .json({ success: false, message: "Error logging out" });
      }
      res.clearCookie("session_cookie_name");
      return res
        .status(201)
        .json({ success: true, message: "User logged out successfully" });
    });
  } catch (error) {
    console.error("Unexpected error during logout:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const userchangepassword = async (req, res) => {
  try {
    const { id } = req.params;
    const { oldpassword, newpassword, confirmpassword } = req.body;

    const missingFields = [];
    if (!oldpassword) missingFields.push("oldpassword");
    if (!newpassword) missingFields.push("newpassword");
    if (!confirmpassword) missingFields.push("confirmpassword");

    if (missingFields.length > 0) {
      return res.status(401).json({
        success: false,
        message: `Missing fields: ${missingFields.join(", ")}`,
      });
    }

    if (newpassword !== confirmpassword) {
      return res.status(401).json({
        success: false,
        message: "New password and confirm password do not match",
      });
    }

    const user = await users.findOne({ where: { id } });

    if (!user) {
      return res
        .status(403)
        .json({ success: false, message: "User not found" });
    }

    const isMatch = await bcrypt.compare(oldpassword, user.password);
    if (!isMatch) {
      return res
        .status(401)
        .json({ success: false, message: "Old password is incorrect" });
    }
    const hashedPassword = await bcrypt.hash(newpassword, 10);
    user.password = hashedPassword;
    await user.save();

    return res.status(201).json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (error) {
    console.error("Error changing password:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

export const getuserprofile = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await users.findOne({
      where: { id },
      attributes: { exclude: ["password", "refreshToken"] },
    });

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(201).json({
      success: true,
      message: "User data fetched successfully",
      user: user,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

export const userUpdateProfile = async (req, res) => {
  try {
    const { id } = req.params;
    const { fullname, phonenumber, emailid } = req.body;

    const user = await users.findOne({ where: { id } });

    if (!user) {
      return res.status(403).json({
        success: false,
        message: "User not found",
      });
    }

    const updatedFields = {};
    if (fullname) updatedFields.fullname = fullname;
    if (phonenumber) updatedFields.phonenumber = phonenumber;

    if (emailid) {
      const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/;
      if (!emailRegex.test(emailid)) {
        return res
          .status(401)
          .json({ success: false, message: "Invalid email format" });
      }

      const emailExists = await users.findOne({ where: { emailid } });
      if (emailExists && emailExists.id !== parseInt(id)) {
        return res.status(401).json({
          success: false,
          message: "Email already in use by another user",
        });
      }

      updatedFields.emailid = emailid;
    }

    await users.update(updatedFields, { where: { id } });

    const updatedUser = await users.findOne({
      where: { id },
      attributes: { exclude: ["password", "refreshToken"] },
    });

    return res.status(201).json({
      success: true,
      message: "User profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Update error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

export const getAllBanners = async (req, res) => {
  try {
    const banners = await BannerModel.findAll({
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Banners fetched successfully",
      data: banners,
    });
  } catch (error) {
    console.error("Get All Banners Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching banners",
    });
  }
};

export const listFAQs = async (req, res) => {
  try {
    const faqs = await FAQModel.findAll({
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "FAQs fetched successfully",
      data: faqs,
    });
  } catch (error) {
    console.error("FAQ List API Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch FAQs",
      error: error.message,
    });
  }
};

export const listBlogs = async (req, res) => {
  try {
    const blogs = await BlogModel.findAll({
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Blogs fetched successfully",
      data: blogs,
    });
  } catch (error) {
    console.error("Blogs List API Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch blogs",
      error: error.message,
    });
  }
};

export const contactUs = async (req, res) => {
  try {
    const { firstname, lastname, phonenumber, email, place, message } =
      req.body;

    // Validate input
    if (!firstname || !message || !email) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and message are required",
      });
    }

    // Email format validation
    const emailRegex = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/;
    if (!emailRegex.test(email)) {
      return res.status(401).json({
        success: false,
        message: "Invalid email format",
      });
    }

    const phoneString = String(phonenumber);
    const phoneRegex = /^\d{10,12}$/;

    if (phonenumber && !phoneRegex.test(phoneString)) {
      return res.status(401).json({
        success: false,
        message: "Phone number must be between 10 to 12 digits",
      });
    }

    const contactus = new ContactUsModel({
      firstname,
      lastname,
      email,
      phonenumber,
      message,
      place,
    });

    const resp = await contactus.save();

    // Configure transporter
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER, // Use environment variables
        pass: process.env.EMAIL_PASS,
      },
    });

    // Email options
    const mailOptions = {
      from: `"${firstname} " <${email}>`,
      to: "tomharry192999@gmail.com",
      subject: `Hello Admin - Message from ${firstname}`,
      text: message,
    };

    // Send email
    await transporter.sendMail(mailOptions);

    return res.status(201).json({
      success: true,
      message: "Email sent to admin successfully",
      data: resp,
    });
  } catch (error) {
    console.error("Send mail error:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
      error: error.message,
    });
  }
};

// export const getAllGuides = async (req, res) => {
//   try {
//     const today = new Date().toISOString().split("T")[0]; // yyyy-mm-dd

//     // Get guide IDs that are unavailable today
//     const unavailableRecords = await GuideUnavailability.findAll({
//       where: {
//         startDate: { [Op.lte]: today },
//         endDate: { [Op.gte]: today },
//       },
//       attributes: ["guideId"],
//     });

//     const unavailableGuideIds = unavailableRecords.map(
//       (record) => record.guideId
//     );

//     // Get all guides, excluding the unavailable ones
//     const guides = await GuideModel.findAll({
//       where: {
//         guideId: { [Op.notIn]: unavailableGuideIds },
//       },
//       order: [["createdAt", "DESC"]],
//     });

//     return res.status(200).json({
//       success: true,
//       message: "Guides fetched successfully",
//       total: guides.length,
//       data: guides,
//     });
//   } catch (error) {
//     console.error("Error fetching guides:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch guide list",
//       error: error.message,
//     });
//   }
// };

// export const getAllGuides = async (req, res) => {
//   try {
//     const { city, startDate, endDate } = req.query;

//     const filtersExist = city || (startDate && endDate);

//     // 1️⃣ NO FILTER → Return all guides (original logic)
//     if (!filtersExist) {
//       const today = new Date().toISOString().split("T")[0];

//       const unavailableRecords = await GuideUnavailability.findAll({
//         where: {
//           startDate: { [Op.lte]: today },
//           endDate: { [Op.gte]: today },
//         },
//         attributes: ["guideId"],
//       });

//       const unavailableGuideIds = unavailableRecords.map((r) => r.guideId);

//       const guides = await GuideModel.findAll({
//         where: {
//           guideId: { [Op.notIn]: unavailableGuideIds },
//         },
//         order: [["createdAt", "DESC"]],
//       });

//       return res.status(200).json({
//         success: true,
//         message: "Guides fetched successfully",
//         total: guides.length,
//         data: guides,
//       });
//     }

//     // 2️⃣ FILTER MODE (city + dateRange)
//     console.log("Filters received:", req.query);

//     // Step A: Filter guides by preferredLocation (UPDATED)
//     let whereGuide = {};
//     if (city) {
//       whereGuide.preferredLocation = city;  // 🔥 Correct field
//     }

//     // Get all guides matching the city (preferredLocation)
//     const matchedGuides = await GuideModel.findAll({
//       where: whereGuide,
//       attributes: ["guideId", "name", "preferredLocation"],
//     });

//     const guideIds = matchedGuides.map((g) => g.guideId);

//     if (guideIds.length === 0) {
//       return res.status(200).json({
//         success: true,
//         message: "No guides found for this location",
//         total: 0,
//         data: [],
//       });
//     }

//     // Step B: Find booked guides matching the date range (GuideBooking table)
//     let bookedGuideRecords = [];

//     if (startDate && endDate) {
//       bookedGuideRecords = await GuideBooking.findAll({
//         where: {
//           guideId: { [Op.in]: guideIds },
//           bookingStartDate: { [Op.lte]: endDate },
//           bookingEndDate: { [Op.gte]: startDate },
//           bookingStatus: "confirmed",
//         },
//         attributes: ["guideId"],
//       });
//     }

//     const bookedGuideIds = bookedGuideRecords.map((b) => b.guideId);

//     // Step C: Return only AVAILABLE guides
//     const availableGuides = await GuideModel.findAll({
//       where: {
//         guideId: {
//           [Op.in]: guideIds,
//           [Op.notIn]: bookedGuideIds,
//         },
//       },
//       order: [["createdAt", "DESC"]],
//     });

//     return res.status(200).json({
//       success: true,
//       message: "Filtered guides fetched successfully",
//       total: availableGuides.length,
//       data: availableGuides,
//     });

//   } catch (error) {
//     console.error("Error fetching filtered guides:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch guide list",
//       error: error.message,
//     });
//   }
// };

export const getAllCabs = async (req, res) => {
  try {
    const allCabs = await CabModel.findAll({
      order: [["createdAt", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Cabs fetched successfully",
      data: allCabs,
    });
  } catch (error) {
    console.error("Error fetching cabs:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch cab list",
      error: error.message,
    });
  }
};

export const getAllGuides = async (req, res) => {
  try {
    const { city, startDate, endDate } = req.query;

    console.log("📌 Received filters:", { city, startDate, endDate });

    const noFilters = !city && !startDate && !endDate;

    // ============================================================
    // 1️⃣ CASE: NO FILTERS → Return ALL available guides for TODAY
    // ============================================================
    if (noFilters) {
      const today = new Date().toISOString().split("T")[0];

      // Guides unavailable today
      const unavailable = await GuideUnavailability.findAll({
        where: {
          startDate: { [Op.lte]: today },
          endDate: { [Op.gte]: today },
        },
        attributes: ["guideId"],
      });

      const unavailableIds = unavailable.map((u) => u.guideId);

      // Guides booked today
      const booked = await GuideBooking.findAll({
        where: {
          BookingStartDate: { [Op.lte]: today },
          BookingEndDate: { [Op.gte]: today },
          BookingStatus: "booked",
        },
        attributes: ["guideId"],
      });

      const bookedIds = booked.map((b) => b.guideId);
      console.log("🚫 Booked Today:", bookedIds);

      const blockedIds = [...new Set([...unavailableIds, ...bookedIds])];
      console.log("🚫 Blocked Today:", blockedIds);

      // Fetch available guides
      const guides = await GuideModel.findAll({
        where: {
          guideId: { [Op.notIn]: blockedIds },
        },
        order: [["createdAt", "DESC"]],
      });

      return res.status(200).json({
        success: true,
        message: "All available guides (no filters)",
        total: guides.length,
        data: guides,
      });
    }

    // ============================================================
    // 2️⃣ FILTER MODE
    // ============================================================
    console.log("🔎 Filter Mode Triggered");

    if (!city || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: "city, startDate and endDate are required when filter mode",
      });
    }

    // A) Find guides by preferred city
    const cityGuides = await GuideModel.findAll({
      where: Sequelize.literal(
        `JSON_CONTAINS(preferredLocations, '["${city}"]')`
      ),
      attributes: ["guideId", "fullName", "preferredLocations"],
    });

    const cityGuideIds = cityGuides.map((g) => g.guideId);
    console.log("🏙 Guides matching city:", cityGuideIds);

    if (cityGuideIds.length === 0) {
      return res.status(200).json({
        success: true,
        message: "No guides found for this city",
        total: 0,
        data: [],
      });
    }

    // B) Block booked guides
    console.log("➡ Checking bookings:", startDate, "to", endDate);

    const bookedRecords = await GuideBooking.findAll({
      where: {
        guideId: { [Op.in]: cityGuideIds },
        BookingStartDate: { [Op.lte]: endDate },
        BookingEndDate: { [Op.gte]: startDate },
        BookingStatus: "booked",
      },
      attributes: ["guideId"],
    });

    const bookedIds = bookedRecords.map((b) => b.guideId);
    console.log("🚫 Booked:", bookedIds);

    // C) Block unavailable guides
    const unavailableRecords = await GuideUnavailability.findAll({
      where: {
        guideId: { [Op.in]: cityGuideIds },
        startDate: { [Op.lte]: endDate },
        endDate: { [Op.gte]: startDate },
      },
      attributes: ["guideId"],
    });

    const unavailableIds = unavailableRecords.map((u) => u.guideId);
    console.log("🚫 Unavailable:", unavailableIds);

    // D) Combine blocked IDs
    const blockedIds = [...new Set([...bookedIds, ...unavailableIds])];
    console.log("🚫 Combined Blocked:", blockedIds);

    // F) Final available guides
    const available = await GuideModel.findAll({
      where: {
        guideId: {
          [Op.in]: cityGuideIds,
          [Op.notIn]: blockedIds,
        },
      },
      order: [["createdAt", "DESC"]],
    });

    console.log("✅ Final Available:", available.length);

    return res.status(200).json({
      success: true,
      message: "Filtered guides fetched successfully",
      total: available.length,
      blockedCount: blockedIds.length,
      data: available,
    });
  } catch (error) {
    console.error("❌ ERROR:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch guides",
      error: error.message,
    });
  }
};

export const getTestimonialsList = async (req, res) => {
  try {
    const testimonials = await TestimonialsModel.findAll({
      order: [["id", "DESC"]],
    });

    return res.status(200).json({
      success: true,
      message: "Testimonials fetched successfully",
      data: testimonials,
    });
  } catch (error) {
    console.error("Error fetching testimonials:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to load testimonials",
      error: error.message,
    });
  }
};

export const chatbot = async (req, res) => {
  try {
    const {
      toDestination,
      fromDestination,
      noOfAdults,
      noOfChildren,
      cabNeed,
      purposeType,
    } = req.body;

    if (!toDestination || !fromDestination || !noOfAdults) {
      return res.status(400).json({ error: "Required fields missing" });
    }

    const prompt = `I want to travel from ${fromDestination} to ${toDestination}. We are ${noOfAdults} adults and ${
      noOfChildren || 0
    } children. Cab needed: ${cabNeed}. Purpose of travel: ${purposeType}. Please tell me:
    
1. What is the *minimum budget* I should have to complete this journey?
2. What are the *cheapest and best ways* to travel between these two cities?
3. Suggest *transport options* (bus, train, etc.) and approximate cost for each.
4. Suggest if I can travel in low budget and how.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt,
    });

    console.log(response.text);
    res.json({ result: response.text });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Something went wrong" });
  }
};

export const createCartPackage = (req, res) => {
  try {
    const {
      hotelIds = [],
      cabIds = [],
      guideIds = [],
      busIds = [],
      flightIds = [],
    } = req.body;

    const maxLen = Math.max(
      hotelIds.length,
      cabIds.length,
      guideIds.length,
      busIds.length,
      flightIds.length
    );

    if (!req.session.cart) req.session.cart = [];

    const cartPackages = [];

    for (let i = 0; i < maxLen; i++) {
      const hotel = hotels.find((h) => h.id === hotelIds[i]);
      const cab = cabs.find((c) => c.id === cabIds[i]);
      const guide = guides.find((g) => g.id === guideIds[i]);
      const bus = buses.find((b) => b.id == busIds[i]);
      const flight = flights.find((f) => f.id == flightIds[i]);

      const newPackage = {
        id: Date.now() + i,
        packageNumber: req.session.cart.length + 1,
        hotelId: hotel?.id || null,
        hotelName: hotel?.name || null,
        cabId: cab?.id || null,
        cabType: cab?.type || null,
        guideId: guide?.id || null,
        guideName: guide?.name || null,
        busIds: bus?.id || null,
        busname: bus?.name || null,
        flightIds: flight?.id || null,
        flightname: flight?.name || null,
      };

      req.session.cart.push(newPackage);
      cartPackages.push(newPackage);
    }

    res.status(201).json({
      message: "Package(s) created successfully",
      total: cartPackages.length,
      data: cartPackages,
    });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

export const getCartPackages = (req, res) => {
  try {
    const packages = req.session.cart || [];

    res.status(200).json({
      message: "Cart packages fetched successfully",
      total: packages.length,
      data: packages,
    });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

// Delete Cart Package
export const deleteCartPackage = (req, res) => {
  try {
    const { id } = req.params;
    const cart = req.session.cart || [];

    const index = cart.findIndex((item) => item.id == id);
    if (index === -1) {
      return res.status(404).json({ message: "Package not found" });
    }

    cart.splice(index, 1);
    cart.forEach((item, idx) => (item.packageNumber = idx + 1)); // Reorder

    req.session.cart = cart;

    res.status(200).json({ message: "Package deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server Error", error: err.message });
  }
};

export const getUserStats = async (req, res) => {
  try {
    const yearly = await users.findAll({
      attributes: [
        [fn("YEAR", col("createdAt")), "year"],
        [fn("COUNT", col("id")), "count"],
      ],
      group: ["year"],
      order: [[fn("YEAR", col("createdAt")), "ASC"]],
    });

    const monthly = await users.findAll({
      attributes: [
        [fn("MONTH", col("createdAt")), "month"],
        [fn("COUNT", col("id")), "count"],
      ],
      group: ["month"],
      order: [[fn("MONTH", col("createdAt")), "ASC"]],
    });

    res.render("AdminView/UserStatsChart", {
      yearlyStats: yearly.map((r) => r.get()),
      monthlyStats: monthly.map((r) => r.get()),
    });
  } catch (err) {
    console.error(err);
    res.status(500).send("Server error");
  }
};

// services/weatherService.js

export const getCountryList = async (req, res) => {
  try {
    // Make GET request with Basic Auth
    const response = await axios.get(
      "https://api.tbotechnology.in/TBOHolidays_HotelAPI/CountryList",
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    // Success Response
    return res.status(200).json({
      success: true,
      message: "Country List fetched successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in getCountryList:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch country list",
      error: error.response?.data || error.message,
    });
  }
};

export const getCityList = async (req, res) => {
  try {
    // Ye TokenId tumhe pehle Authenticate API se milega
    const tokenId = "YOUR_TOKEN_ID"; // 👈 Pehle login/Authenticate API call karke lo

    const requestBody = {
      CountryCode: "IN",
      EndUserIp: "", // 👈 koi bhi valid public IP dal do
      TokenId: tokenId,
    };

    const response = await axios.post(
      "https://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
      requestBody,
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "City List fetched successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in getCityList:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch city list",
      error: error.response?.data || error.message,
    });
  }
};

export const getHotelCodeList = async (req, res) => {
  try {
    // Define the request body if needed — assuming it may require CountryCode or CityCode
    const requestBody = {
      CountryCode: "IN",
      CityCode: "100804",
    };

    // Make POST request with Basic Auth
    const response = await axios.post(
      "http://api.tbotechnology.in/TBOHolidays_HotelAPI/TBOHotelCodeList",
      requestBody, // body
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    // Success Response
    return res.status(200).json({
      success: true,
      message: "Hotel Code List fetched successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in getHotelCodeList:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch hotel code list",
      error: error.response?.data || error.message,
    });
  }
};

export const getHotelImages = async (req, res) => {
  try {
    const { hotelCode } = req.body;

    const requestBody = {
      Hotelcodes: hotelCode,
      Language: "EN",
    };

    const response = await axios.post(
      "http://api.tbotechnology.in/TBOHolidays_HotelAPI/Hoteldetails",
      requestBody,
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const hotelData = response.data?.HotelDetails || [];
    if (hotelData.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No hotel details found",
        data: [],
      });
    }

    // 🔹 hotel.Images se images nikal rahe hain
    const hotel = hotelData[0]; // ek hotel ka data
    const images =
      hotel.Images?.map((img) => {
        // agar API already full URL deti hai toh direct use karlo
        if (img.URL) return img.URL;
        // agar sirf relative path milta hai toh base prepend karo
        return `https://api.tbotechnology.in/${img}`;
      }) || [];

    return res.status(200).json({
      success: true,
      message: "Top 5 hotel images fetched successfully",
      data: images.slice(0, 5), // 🔹 Sirf top 5 images bhejenge
    });
  } catch (error) {
    console.error(
      "Error in getHotelImages:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch hotel images",
      error: error.response?.data || error.message,
    });
  }
};

// export const getHotelCodeList = async (req, res) => {
//   try {
//     const requestBody = {
//       CountryCode: "IN",
//       CityCode: "100804",  // make dynamic if needed
//     };

//     // fetch hotels code list
//     const response = await axios.post(
//       "http://api.tbotechnology.in/TBOHolidays_HotelAPI/TBOHotelCodeList",
//       requestBody,
//       {
//         auth: {
//           username: "TBOStaticAPITest",
//           password: "Tbo@11530818",
//         },
//         headers: {
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     console.log("TBO API HotelCodeList response:", JSON.stringify(response.data, null, 2));

//     const hotels = response.data?.HotelCodes || []; // adjust if nested
//     if (!hotels || hotels.length === 0) {
//       return res.status(404).json({
//         success: false,
//         message: "No hotels found",
//         data: [],
//       });
//     }

//     // fetch details + images for each hotel
//     const hotelsWithImages = await Promise.all(
//       hotels.map(async (hotel) => {
//         try {
//           const detailsResponse = await axios.post(
//             "http://api.tbotechnology.in/TBOHolidays_HotelAPI/Hoteldetails",
//             {
//               Hotelcodes: hotel.HotelCode,
//               Language: "EN",
//             },
//             {
//               auth: {
//                 username: "TBOStaticAPITest",
//                 password: "Tbo@11530818",
//               },
//               headers: {
//                 "Content-Type": "application/json",
//               },
//             }
//           );
//           console.log("hotel", hotel);

//          console.log("Hotel details response:", JSON.stringify(detailsResponse.data, null, 2));

//           const hotelData = detailsResponse.data?.HotelDetails?.[0];
//           const images = hotelData?.Images
//             ? hotelData.Images.slice(0, 5).map(
//                 (img) => img.URL || `https://api.tbotechnology.in/${img}`
//               )
//             : [];

//           return {
//             hotelCode: hotel.HotelCode,
//             hotelName: hotel.HotelName,
//             city: hotel.CityName,
//             country: hotel.CountryName,
//             images,
//           };
//         } catch (err) {
//           console.error(`Error fetching details for hotel ${hotel.HotelCode}:`, err.message);
//           return {
//             hotelCode: hotel.HotelCode,
//             hotelName: hotel.HotelName,
//             city: hotel.CityName,
//             country: hotel.CountryName,
//             images: [],
//           };
//         }
//       })
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Hotel code list with top 5 images fetched successfully",
//       data: hotelsWithImages,
//     });
//   } catch (error) {
//     console.error("Error in getHotelCodeList:", error.response?.data || error.message);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch hotel code list",
//       error: error.response?.data || error.message,
//     });
//   }
// };

export const getHotelsWithImagesnew = async (req, res) => {
  try {
    // ✅ Dynamic values from request body (no static defaults)
    const { CountryCode, CityCode } = req.body;

    if (!CountryCode || !CityCode) {
      return res.status(400).json({
        success: false,
        message: "CountryCode and CityCode are required",
      });
    }

    // Step 1: Get Hotel Codes   -----
    // commented countrycode and isdetailedresponse because its causing error in getting hotel response
    const hotelListResponse = await axios.post(
      "http://api.tbotechnology.in/TBOHolidays_HotelAPI/TBOHotelCodeList",
      {
        CountryCode,
        CityCode,
        IsDetailedResponse: true,
      },
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const hotelCodes = hotelListResponse.data?.Hotels || [];
    if (hotelCodes.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No hotels found",
        data: [],
      });
    }

    // Step 2: Fetch details + images for each hotel
    const hotelsWithImages = await Promise.all(
      hotelCodes.slice(0, 5).map(async (hotel) => {
        try {
          const detailResponse = await axios.post(
            "http://api.tbotechnology.in/TBOHolidays_HotelAPI/HotelDetails",
            {
              Hotelcodes: hotel.HotelCode,
              Language: "EN",
            },
            {
              auth: {
                username: "TBOStaticAPITest",
                password: "Tbo@11530818",
              },
              headers: {
                "Content-Type": "application/json",
              },
            }
          );

          const hotelDetails = detailResponse.data?.HotelDetails?.[0] || {};
          const images =
            hotelDetails.Images?.map((img) =>
              img.URL ? img.URL : `https://api.tbotechnology.in/${img}`
            ) || [];

          return {
            ...hotel,
            images: images.slice(0, 5),
          };
        } catch (err) {
          console.error(
            `Failed details for hotel ${hotel.HotelCode}`,
            err.message
          );
          return { ...hotel, images: [] };
        }
      })
    );

    return res.status(200).json({
      success: true,
      message: "Hotels with images fetched successfully",
      data: hotelsWithImages,
    });
  } catch (error) {
    console.error(
      "Error in getHotelsWithImages:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch hotels with images",
      error: error.response?.data || error.message,
    });
  }
};

export const getHotelDetails = async (req, res) => {
  try {
    console.log("req body", req.body);
    // 🔹 Body you want to send
    const requestBody = {
      Hotelcodes: req.body.HotelCode, // e.g. "1000000"
      Language: "EN",
    };

    // 🔹 Make POST request with Basic Auth
    const response = await axios.post(
      "http://api.tbotechnology.in/TBOHolidays_HotelAPI/Hoteldetails",
      requestBody,
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    console.log("response of hoteldetails", response.data);

    // 🔹 Success Response
    return res.status(200).json({
      success: true,
      message: "Hotel details fetched successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in getHotelDetails:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch hotel details",
      error: error.response?.data || error.message,
    });
  }
};

// export const searchHotels = async (req, res) => {
//   try {
//     const {
//       CheckIn,
//       CheckOut,
//       HotelCodes,
//       GuestNationality,
//       NoOfRooms,
//       PaxRooms,
//       ResponseTime = 30,
//       IsDetailedResponse = false,
//       Filters = {}
//     } = req.body;

//     // Build request body
//     const requestBody = {
//       CheckIn,
//       CheckOut,
//       HotelCodes,           // e.g. "1000000,1000001"
//       GuestNationality,     // e.g. "AE"
//       NoOfRooms,            // e.g. 1 or 2
//       PaxRooms,             // e.g. [{ Adults: 2, Children: 1, ChildrenAges: [5] }]
//       ResponseTime,
//       IsDetailedResponse,
//       Filters               // e.g. { Refundable: true, MealType: "WithMeal" }
//     };

//     // API Call
//     const response = await axios.post(
//       "https://affiliate.tektravels.com/HotelAPI/Search",
//       requestBody,
//       {
//         auth: {
//           username: "TBOStaticAPITest", // replace with ENV or actual creds
//           password: "Tbo@11530818",     // replace with ENV or actual creds
//         },
//         headers: {
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Hotel Search successful",
//       data: response.data,
//     });

//   } catch (error) {
//     console.error("Error in searchHotels:", error.response?.data || error.message);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to search hotels",
//       error: error.response?.data || error.message,
//     });
//   }
// };

// export const searchHotels = async (req, res) => {
//   try {
//     // Step 1: Authenticate and get TokenId
//    const authResponse = await axios.post(
//   "https://api.tbotechnology.in/SharedData.svc/rest/Authenticate",
//   {
//     ClientId: "ApiIntegrationNew",   // replace with real
//     UserName: "SAFARIX",             // replace with real
//     Password: "SAFARIX@123",         // replace with real
//     EndUserIp: "192.168.1.20"
//   }
// );

// console.log("🔑 Auth Response:", authResponse.data);

// const tokenId = authResponse.data?.TokenId;
//     if (!tokenId) {
//       throw new Error("Authentication failed, TokenId not received");
//     }

//     // Step 2: Read request body fields
//     const {
//       CheckIn,
//       CheckOut,
//       HotelCodes,          // optional
//       GuestNationality,
//       NoOfRooms,
//       PaxRooms,
//       ResponseTime = 25,   // default value
//       IsDetailedResponse = false,
//       Filters = {}
//     } = req.body;

//     // Step 3: Build request body for Hotel Search
//     const requestBody = {
//       CheckIn,              // "2025-08-25"
//       CheckOut,             // "2025-08-28"
//       HotelCodes,           // "12345,67890" (optional)
//       GuestNationality,     // "IN", "AE" etc
//       NoOfRooms,
//       PaxRooms,             // Array of rooms [{ Adults: 2, Children: 1, ChildrenAges: [5] }]
//       ResponseTime,
//       IsDetailedResponse,
//       Filters,              // { Refundable: true, MealType: "RoomOnly" }
//       EndUserIp: "192.168.1.20",
//       TokenId: tokenId
//     };

//     // Step 4: Call TBO Hotel Search API
//     const response = await axios.post(
//       "https://api.tbotechnology.in/HotelAPI_V10/HotelService.svc/rest/GetHotelResult",
//       requestBody,
//       {
//         headers: {
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Hotel Search successful",
//       data: response.data,
//     });

//   } catch (error) {
//     console.error("❌ Error in searchHotels:", error.response?.data || error.message);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to search hotels",
//       error: error.response?.data || error.message,
//     });
//   }
// };

export const searchHotels = async (req, res) => {
  try {
    console.log("search hotel req.body:", JSON.stringify(req.body, null, 2));

    const {
      CheckIn,
      CheckOut,
      HotelCodes = "",
      GuestNationality,
      NoOfRooms,
      PaxRooms,
      ResponseTime = 25,
      IsDetailedResponse = false,
      Filters = {},
    } = req.body;

    // ✅ Ensure HotelCodes is string (TBO expects comma-separated string)
    const hotelCodeString = Array.isArray(HotelCodes)
      ? HotelCodes.join(",")
      : HotelCodes;

    // ✅ Build request body exactly like TBO Postman one
    const requestBody = {
      CheckIn,
      CheckOut,
      HotelCodes: hotelCodeString,
      GuestNationality,
      NoOfRooms,
      PaxRooms: PaxRooms.map((room) => ({
        Adults: room.Adults,
        Children: room.Children,
        ChildrenAges: room.ChildrenAges || [],
      })),
      ResponseTime,
      IsDetailedResponse,
      Filters,
    };

    console.log("➡️ Sending to TBO:", JSON.stringify(requestBody, null, 2));

    const response = await axios.post(
      "https://affiliate.tektravels.com/HotelAPI/Search",
      requestBody,
      {
        auth: {
          username: "SAFARIX",
          password: "SAFARIX@123",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );
    console.log("searched hotel api respone", response.data);

    return res.status(200).json({
      success: true,
      message: "Hotel Search successful",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in searchHotels:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to search hotels",
      error: error.response?.data || error.message,
    });
  }
};

export const preBookHotel = async (req, res) => {
  try {
    console.log("PreBook req.body:", JSON.stringify(req.body, null, 2));

    const { BookingCode } = req.body;

    if (!BookingCode) {
      return res.status(400).json({
        success: false,
        message: " BookingCode is required",
      });
    }

    // ✅ Build request body
    const requestBody = { BookingCode };

    console.log(
      " Sending to TBO PreBook:",
      JSON.stringify(requestBody, null, 2)
    );

    // ✅ Call TBO PreBook API
    const response = await axios.post(
      "https://affiliate.tektravels.com/HotelAPI/PreBook",
      requestBody,
      {
        auth: {
          username: "SAFARIX",
          password: "SAFARIX@123",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    // ✅ Send successful response
    return res.status(200).json({
      success: true,
      message: "PreBook successful",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in preBookHotel:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to PreBook hotel",
      error: error.response?.data || error.message,
    });
  }
};

export const bookHotel = async (req, res) => {
  try {
    console.log("Book Hotel req.body:", JSON.stringify(req.body, null, 2));

    let {
      EndUserIp,
      BookingCode,
      GuestNationality,
      IsVoucherBooking,
      NetAmount,
      HotelRoomsDetails,
      IsPackageFare = false,
      IsPackageDetailsMandatory = false,
      ArrivalTransport = {},
    } = req.body;

    // ✅ Extract HotelPassenger if nested inside HotelRoomsDetails
    let HotelPassenger = [];
    if (Array.isArray(HotelRoomsDetails)) {
      HotelRoomsDetails.forEach((room) => {
        if (room.HotelPassenger && Array.isArray(room.HotelPassenger)) {
          HotelPassenger = HotelPassenger.concat(room.HotelPassenger);
        }
      });
    }

    // ✅ Validation
    if (
      !EndUserIp ||
      !BookingCode ||
      !GuestNationality ||
      NetAmount == null ||
      !HotelRoomsDetails?.length ||
      !HotelPassenger?.length
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields in request body",
      });
    }

    // ✅ Ensure numbers are valid
    NetAmount = parseFloat(NetAmount);
    if (isNaN(NetAmount)) {
      return res.status(400).json({
        success: false,
        message: "NetAmount must be a valid number",
      });
    }

    // ✅ Clean up room fields
    HotelRoomsDetails = HotelRoomsDetails.map((room) => ({
      ...room,
      RoomIndex: parseInt(room.RoomIndex || 1),
      Price: room.Price ? parseFloat(room.Price) : undefined,
      Amount: room.Amount ? parseFloat(room.Amount) : undefined,
    }));

    // ✅ Clean up passenger fields
    HotelPassenger = HotelPassenger.map((pax) => ({
      ...pax,
      Age: pax.Age ? parseInt(pax.Age) : undefined,
    }));

    // ✅ Final Request Body for TBO API
    const requestBody = {
      EndUserIp,
      BookingCode,
      GuestNationality,
      IsVoucherBooking,
      NetAmount,
      HotelRoomsDetails,
      HotelPassenger,
      IsPackageFare,
      IsPackageDetailsMandatory,
      ArrivalTransport,
    };

    console.log("Sending to TBO Book:", JSON.stringify(requestBody, null, 2));

    // ✅ Send request to TBO API
    const response = await axios.post(
      "https://HotelBE.tektravels.com/hotelservice.svc/rest/Book",
      requestBody,
      {
        auth: {
          username: "SAFARIX",
          password: "SAFARIX@123",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Hotel Booking successful",
      data: response.data,
    });
  } catch (error) {
    console.log("Error in bookHotel:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to book hotel",
      error: error.response?.data || error.message,
    });
  }
};

// export const getBookingDetail = async (req, res) => {
//   const TokenId = await getTboToken();
//   console.log("tokenid", TokenId);
//   try {
//     console.log(
//       "GetBookingDetail req.body:",
//       JSON.stringify(req.body, null, 2)
//     );

//     const {
//       EndUserIp,
//       // TokenId,
//       BookingId,
//       ConfirmationNo,
//       FirstName,
//       LastName,
//       TraceId,
//       ClientReferenceNo,
//     } = req.body;

//     // ✅ Validation (BookingId is preferred, else ConfirmationNo+Name, else TraceId)
//     if (!EndUserIp || !TokenId || !BookingId) {
//       return res.status(400).json({
//         success: false,
//         message: "Missing mandatory fields: EndUserIp, TokenId, BookingId",
//       });
//     }

//     if (!BookingId && !ConfirmationNo && !TraceId) {
//       return res.status(400).json({
//         success: false,
//         message: "Either BookingId, ConfirmationNo, or TraceId is required",
//       });
//     }

//     // ✅ Build Request Body for TBO
//     const requestBody = {
//       EndUserIp,
//       TokenId,
//       BookingId: BookingId || 0,
//       ConfirmationNo: ConfirmationNo || "",
//       FirstName: FirstName || "",
//       LastName: LastName || "",
//       TraceId: TraceId || "",
//       ClientReferenceNo: ClientReferenceNo || "",
//     };

//     console.log(
//       "➡️ Sending to TBO GetBookingDetail:",
//       JSON.stringify(requestBody, null, 2)
//     );

//     // ✅ Call TBO GetBookingDetail API
//     const response = await axios.post(
//       "https://hotelbe.tektravels.com/hotelservice.svc/rest/GetBookingDetail",
//       requestBody,
//       {
//         headers: {
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Booking details fetched successfully",
//       data: response.data,
//     });
//   } catch (error) {
//     console.error(
//       "Error in getBookingDetail:",
//       error.response?.data || error.message
//     );

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch booking details",
//       error: error.response?.data || error.message,
//     });
//   }
// };

export const preBookHotelService = async (BookingCode) => {
  if (!BookingCode) throw new Error("BookingCode is required");

  try {
    const response = await axios.post(
      "https://affiliate.tektravels.com/HotelAPI/PreBook",
      { BookingCode },
      {
        auth: { username: "SAFARIX", password: "SAFARIX@123" },
        headers: { "Content-Type": "application/json" },
      }
    );
    console.log("prebook hotel response", JSON.stringify(response.data));

    return response.data;
  } catch (err) {
    console.log("error in prebooking hotel", err.response);
    return err.response;
  }
};

// export const preBookBusService = async (BookingCode) => {
//   if (!BookingCode) throw new Error("BookingCode is required");

//   const response = await axios.post(
//     "https://BusBE.tektravels.com/Busservice.svc/rest/Block",
//     { BookingCode },
//     {
//       auth: { username: "SAFARIX", password: "SAFARIX@123" },
//       headers: { "Content-Type": "application/json" },
//     }
//   );

//   return response.data; // just return the API result
// };

export const callBookHotelAPI = async (payload) => {
  try {
    // Step 1: Destructure safely
    let {
      EndUserIp,
      BookingCode,
      GuestNationality,
      IsVoucherBooking,
      NetAmount,
      HotelRoomsDetails,
      IsPackageFare = false,
      IsPackageDetailsMandatory = false,
      ArrivalTransport = {},
    } = payload;

    console.log(
      "payload in call book hotel api",
      JSON.stringify(payload, null, 2)
    );

    // Step 2: Validate mandatory fields
    if (
      !EndUserIp ||
      !BookingCode ||
      !GuestNationality ||
      NetAmount == null ||
      !HotelRoomsDetails
    ) {
      throw new Error("Missing mandatory fields in request body");
    }

    // Step 3: Ensure NetAmount is number
    NetAmount = parseFloat(NetAmount);

    // Step 4: Clean and deep-copy HotelRoomsDetails
    HotelRoomsDetails = HotelRoomsDetails.map((room, index) => {
      // Clean nested passengers safely
      const cleanedPassengers = Array.isArray(room.HotelPassenger)
        ? room.HotelPassenger.map((pax) => ({
            Title: pax.Title || "",
            FirstName: pax.FirstName || "",
            MiddleName: pax.MiddleName || "",
            LastName: pax.LastName || "",
            Email: pax.Email || null,
            PaxType: Number(pax.PaxType) || 1,
            LeadPassenger: Boolean(pax.LeadPassenger),
            Age: Number(pax.Age) || 0,
            Phoneno: pax.Phoneno || null,
            PaxId: 0,
            PassportNo: pax.PassportNo || null,
            PassportIssueDate: pax.PassportIssueDate || null,
            PassportExpDate: pax.PassportExpDate || null,
            GSTCompanyAddress: null,
            GSTCompanyContactNumber: null,
            GSTCompanyName: null,
            GSTNumber: null,
            GSTCompanyEmail: null,
          }))
        : [];

      return {
        HotelPassenger: cleanedPassengers,
        RoomIndex: Number(room.RoomIndex) || index + 1, // assign fallback
      };
    });

    // Step 5: Build final request body
    const requestBody = {
      EndUserIp,
      BookingCode,
      GuestNationality,
      IsVoucherBooking,
      NetAmount,
      RequestedBookingMode: 5, // required by TBO
      HotelRoomsDetails,
      IsPackageFare,
      IsPackageDetailsMandatory,
      ArrivalTransport,
    };

    console.log(
      "👉 Final TBO Booking Payload:",
      JSON.stringify(requestBody, null, 2)
    );

    // Step 6: Call TBO API
    const response = await axios.post(
      "https://HotelBE.tektravels.com/hotelservice.svc/rest/Book",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Basic ${Buffer.from("SAFARIX:SAFARIX@123").toString(
            "base64"
          )}`,
        },
      }
    );

    console.log(
      "✅ response from book hotel api",
      JSON.stringify(response.data, null, 2)
    );
    return response.data;
  } catch (error) {
    console.error("❌ Error in callBookHotelAPI:", {
      message: error.message,
      code: error.code,
      responseData: error.response?.data,
    });

    throw error;
  }
};

// export const cancelHotelBooking = async (req, res) => {
//   try {
//     const TokenId = await getTboToken();

//     console.log(
//       "Cancel Hotel Booking request:",
//       JSON.stringify(req.body, null, 2)
//     );

//     const { EndUserIp, BookingId, Remarks } = req.body;

//     // validate required fields
//     const missing = [];
//     if (!EndUserIp) missing.push("EndUserIp");
//     if (!TokenId) missing.push("TokenId");
//     if (!BookingId) missing.push("BookingId");
//     if (!Remarks) missing.push("Remarks");

//     if (missing.length > 0) {
//       return res.status(400).json({
//         success: false,
//         message: `Missing mandatory fields: ${missing.join(",")}`,
//       });
//     }

//     // Build request body for Tektravels Cancel API
//     const requestBody = {
//       EndUserIp,
//       TokenId,
//       BookingId: Number(BookingId),
//       RequestType: 4, // 4 means full cancel = HotelCancel
//       Remarks,
//     };

//     console.log(
//       "Sending to TBO SendChangeRequest:",
//       JSON.stringify(requestBody, null, 2)
//     );

//     // Call tektravels Cancel API
//     const resposne = await axios.post(
//       "https://hotelbe.tektravels.com/hotelservice.svc/rest/SendChangeRequest",
//       requestBody,
//       {
//         headers: { "Content-Type": "application/json" },
//         timeout: 30000, // 30 seconds timeout
//       }
//     );

//     console.log(
//       "Hotel Cancel API Response:",
//       JSON.stringify(resposne.data, null, 2)
//     );

//     // Return success resposne
//     return res.status(200).json({
//       success: true,
//       message: "Hotel booking cancelled successfully",
//       data: resposne.data,
//     });
//   } catch (error) {
//     console.error(
//       "Error in cancelHotelBooking:",
//       error.response?.data || error.message
//     );

//     return res.status(500).json({
//       success: false,
//       message: "Failed to cancel hotel booking",
//       error: error.response?.data || error.message,
//     });
//   }
// };

export const getBookingDetail = async (req, res) => {
  try {
    const TokenId = await getTboToken();

    if (!TokenId) {
      return res.status(500).json({
        success: false,
        message: "Token missing or invalid",
      });
    }

    const { EndUserIp, BookingId, ConfirmationNo, TraceId } = req.body;

    if (!EndUserIp)
      return res.status(400).json({ message: "EndUserIp required" });

    if (!BookingId && !ConfirmationNo && !TraceId) {
      return res.status(400).json({
        message: "Send BookingId OR ConfirmationNo OR TraceId",
      });
    }

    const requestBody = {
      EndUserIp,
      TokenId,
      BookingId: BookingId || 0,
      ConfirmationNo: ConfirmationNo || "",
      TraceId: TraceId || "",
    };

    console.log("requestobdy before hotel getting booking detals", requestBody);

    const response = await axios.post(
      "https://hotelbe.tektravels.com/HotelService.svc/rest/GetBookingDetail",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    return res.status(200).json({
      success: true,
      message: "Booking details fetched successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "🔥 Error in getBookingDetail:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch booking details",
      error: error.response?.data || error.message,
    });
  }
};

// export const cancelHotelBooking = async (req, res) => {
//   try {
//     const TokenId = await getTboToken();
//     const { bookingId, EndUserIp, Remarks } = req.body;

//     if (!bookingId) {
//       return res
//         .status(400)
//         .json({ success: false, message: "bookingId is required" });
//     }

//     console.log("bookingid", bookingId);

//     const booking = await bookings.findOne({ where: { bookingId } });
//     if (!booking) {
//       return res
//         .status(404)
//         .json({ success: false, message: "Booking not found" });
//     }

//     console.log("booking one", booking);

//     const requestBody = {
//       EndUserIp,
//       TokenId,
//       BookingId: Number(booking.vendorBookingId),
//       RequestType: 4,
//       Remarks,
//     };
//     console.log("request body before cancel", requestBody);

//     const response = await axios.post(
//       "https://hotelbe.tektravels.com/hotelservice.svc/rest/SendChangeRequest",
//       requestBody,
//       { headers: { "Content-Type": "application/json" } }
//     );

//     const vendorResp = response.data;

//     await booking.update({
//       cancellationStatus: "processing",
//       cancellationReason: Remarks,
//       vendorCancelResponse: vendorResp,
//       cancelledAt: new Date(),
//     });

//     // Find payment record
//     const payment = await payments.findOne({ where: { bookingId } });

//     if (payment) {
//       // Extract refund eligible amount from Vendor response
//       const refundableAmount =
//         vendorResp?.HotelChangeRequestResult?.RefundedAmount || 0;
//       const cancellationCharge =
//         vendorResp?.HotelChangeRequestResult?.CancellationCharge || 0;

//       await payment.update({
//         refundableAmount,
//         cancellationCharge,
//       });

//       // if (refundableAmount > 0) {
//       //   // Initiate Refund at Cashfree
//       //   const refundResp = await initiateRefund(
//       //     payment.cashfreeOrderId,
//       //     payment.transactionId,
//       //     refundableAmount,
//       //     Remarks
//       //   );

//       //   if (refundResp.success) {
//       //     await payment.update({
//       //       refundStatus: "initiated",
//       //       refundDetails: refundResp.data,
//       //       refundReferenceId: refundResp.data.refund.reference_id,
//       //     });
//       //   }
//       // }
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Cancellation request sent to vendor",
//       data: vendorResp,
//     });
//   } catch (error) {
//     console.error("Cancel error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to cancel booking",
//       error: error?.response?.data || error.message,
//     });
//   }
// };

export const cancelHotelBooking = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    const { bookingId, EndUserIp, Remarks } = req.body;

    if (!bookingId) {
      return res
        .status(400)
        .json({ success: false, message: "bookingId is required" });
    }

    const booking = await bookings.findOne({ where: { bookingId } });
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    const requestBody = {
      EndUserIp,
      TokenId,
      BookingId: Number(booking.vendorBookingId),
      RequestType: 4, // Hotel cancellation request
      Remarks,
    };

    console.log("request body sending to cancel hotel", requestBody);

    const response = await axios.post(
      "https://hotelbe.tektravels.com/hotelservice.svc/rest/SendChangeRequest",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("response of hotel cancel api", response.data);

    return res.status(200).json({
      success: true,
      message: "Cancellation request sent to vendor",
      data: response.data,
    });
  } catch (error) {
    console.error("Hotel Cancel error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking",
      error: error?.response?.data || error.message,
    });
  }
};

export const getHotelCancelStatus = async (req, res) => {
  try {
    console.log(
      "Hotel Cancel Status request:",
      JSON.stringify(req.body, null, 2)
    );
    const TokenId = await getTboToken();
    const { EndUserIp, ChangeRequestId } = req.body;

    //  validate required fields
    const missing = [];
    if (!EndUserIp) missing.push("EndUserIp");
    if (!TokenId) missing.push("TokenId");
    if (!ChangeRequestId) missing.push("ChangeRequestId");

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing mandatory fields: ${missing.join(",")}`,
      });
    }

    // Build request body for TBO API
    const requestBody = {
      BookingMode: 5,
      EndUserIp,
      TokenId,
      ChangeRequestId: Number(ChangeRequestId),
      RequestType: 4,
    };

    console.log(
      "Sending to TBO GetChangeRequestStatus:",
      JSON.stringify(requestBody, null, 2)
    );

    // call TekTravels ApI

    const resposne = await axios.post(
      "https://hotelbe.tektravels.com/hotelservice.svc/rest/GetChangeRequestStatus",
      requestBody,
      {
        headers: { "Content-Type": "application/json" },
        timeout: 30000, // 30 seconds timeout
      }
    );
    +console.log(
      "Hotel Cancel Status API Response:",
      JSON.stringify(resposne.data, null, 2)
    );

    // Return success response
    return res.status(200).json({
      success: true,
      message: "Fetched hotel cancel status successfully",
      data: resposne.data,
    });
  } catch (error) {
    console.error(
      "Error in getHotelCancelStatus:",
      error.resposne?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "failed to fetch hotel cancel status",
      error: error.resposne?.data || error.message,
    });
  }
};

// const cityCategories = {
//   mountain: ["Manali", "Shimla", "Leh", "Gulmarg", "Auli"],
//   spiritual: ["Varanasi", "Rishikesh", "Haridwar", "Bodh Gaya", "Amritsar"],
//   beach: ["Goa", "Kochi", "Puri", "Mumbai"],
//   desert: ["Jaisalmer", "Bikaner", "Pushkar"],
//   honeymoon: ["Goa", "Manali", "Shimla", "Kerala", "Udaipur"],
// };

// export const getFilteredCities = async (req, res) => {
//   try {
//     // Fetch city list from TBO
//     const resposne = await axios.get(
//       "https://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
//     );

//     const cities = resposne.data?.Cities || [];

//     //  categories cities
//     const categorizedCities = {
//       mountain: cities.filter((c) =>
//       cityCategories.mountain.includes(c.CityName)
//     ),
//     spiritual: cities.filter((c) =>
//       cityCategories.spiritual.includes(c.CityName)
//     ),
//     beach: cities.filter((c) => cityCategories.beach.includes(c.CityName)),
//     desert: cities.filter((c) => cityCategories.desert.includes(c.CityName)),
//     honeymoon: cities.filter((c) =>
//     cityCategories.honeymoon.includes(c.CityName)
//   ),
//   };

//   return res.status(200).json({
//     success: true,
//     totalCities: cities.length,
//     categories: categorizedCities,
//   });
//   } catch (error) {
//     console.error("City List Error:", error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch city list",
//       error: error.message,
//     });
//   }
// };

// export const getFilteredCities = async (req, res) => {
//   try {
//     const response = await axios.post(
//       "http://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
//       {
//         " ClientId" : "ApiIntegrationNew",
//         " UserName" : "SAFARIX",
//         " Password" : "SAFARIX@123",
//         "EndUserIp": "136.185.32.75" // Replace with your server/public IP
//       },
//       { headers: { "Content-Type": "application/json" } }
//     );

//     const cities = response.data?.Cities || response.data?.CityList || [];

//     // ✅ Categorize dynamically
//     const categorizedCities = {
//       mountain: cities.filter(
//         (c) => cityCategories.mountain.includes(c.Name) || cityCategories.mountain.includes(c.Code)
//       ),
//       spiritual: cities.filter(
//         (c) => cityCategories.spiritual.includes(c.Name) || cityCategories.spiritual.includes(c.Code)
//       ),
//       beach: cities.filter(
//         (c) => cityCategories.beach.includes(c.Name) || cityCategories.beach.includes(c.Code)
//       ),
//       desert: cities.filter(
//         (c) => cityCategories.desert.includes(c.Name) || cityCategories.desert.includes(c.Code)
//       ),
//       honeymoon: cities.filter(
//         (c) => cityCategories.honeymoon.includes(c.Name) || cityCategories.honeymoon.includes(c.Code)
//       )
//     };

//     return res.status(200).json({
//       success: true,
//       totalCities: cities.length,
//       categories: categorizedCities
//     });
//   } catch (error) {
//     console.error("City List Error:", error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch city list",
//       error: error.message
//     });
//   }
// };

// export const getFilteredCities = async (req, res) => {
//   try {
//     // ✅ Call TBO CityList API
//     const response = await axios.post(
//       "http://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
//       {
//         ClientId: "ApiIntegrationNew",
//         UserName: "SAFARIX",
//         Password: "SAFARIX@123",
//         EndUserIp: "136.185.32.75", // Replace with server/public IP
//       },
//       { headers: { "Content-Type": "application/json" } }
//     );

//     const cities = response.data?.Cities || response.data?.CityList || [];

//     // ✅ Categorize cities (for now just returning full list in categories)
//     let mountain = cities.filter((c) =>
//       ["Manali", "Shimla", "Leh", "Darjeeling"].some((name) =>
//         c.Name?.toLowerCase().includes(name.toLowerCase())
//       )
//     );

//     // 👉 Manually add Darjeeling if not present
//     const darjeeling = {
//       Code: "116264",
//       Name: "Darjeeling,   West Bengal",
//     };
//     if (!mountain.some((c) => c.Code === darjeeling.Code)) {
//       mountain.push(darjeeling);
//     }

//     const categorizedCities = {
//       mountain,
//       spiritual: [],
//       beach: [],
//       desert: [],
//       honeymoon: [],
//     };

//     return res.status(200).json({
//       success: true,
//       totalCities: cities.length,
//       categories: categorizedCities,
//     });
//   } catch (error) {
//     console.error("City List Error:", error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch city list",
//       error: error.message,
//     });
//   }
// };

// export const getFilteredCities = async (req, res) => {
//   try {
//     // ✅ Call TBO CityList API
//     const response = await axios.post(
//       "http://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
//       {
//         ClientId: "ApiIntegrationNew",
//         UserName: "SAFARIX",
//         Password: "SAFARIX@123",
//         EndUserIp: "223.177.181.199", // Replace with server/public IP
//       },
//       { headers: { "Content-Type": "application/json" } }
//     );

//     const cities = response.data?.Cities || response.data?.CityList || [];

//     // ✅ Default mapping for 8 cities
//     const cityMapping = {
//       mountain: ["Manali", "Shimla", "Leh", "Darjeeling"],
//       beach: ["Goa", "Kochi"],
//       spiritual: ["Varanasi", "Haridwar"],
//       desert: ["Jaisalmer"],
//       honeymoon: ["Udaipur"],
//     };

//     // ✅ Categorize cities
//     const categorizedCities = {
//       mountain: [],
//       beach: [],
//       spiritual: [],
//       desert: [],
//       honeymoon: [],
//     };

//     for (let [category, names] of Object.entries(cityMapping)) {
//       categorizedCities[category] = cities.filter((c) =>
//         names.some((name) =>
//           c.Name?.toLowerCase().includes(name.toLowerCase())
//         )
//       );
//     }

//     // 👉 Ensure Darjeeling is in mountain list
//     const darjeeling = { Code: "116264", Name: "Darjeeling,   West Bengal" };
//     if (!categorizedCities.mountain.some((c) => c.Code === darjeeling.Code)) {
//       categorizedCities.mountain.push(darjeeling);
//     }

//     // ✅ Limit to max 8 cities overall
//     const limitedCategories = {};
//     let count = 0;
//     for (let [key, arr] of Object.entries(categorizedCities)) {
//       if (count >= 8) {
//         limitedCategories[key] = [];
//       } else {
//         const remaining = 8 - count;
//         limitedCategories[key] = arr.slice(0, remaining);
//         count += limitedCategories[key].length;
//       }
//     }

//     return res.status(200).json({
//       success: true,
//       totalCities: cities.length,
//       categories: limitedCategories,
//     });
//   } catch (error) {
//     console.error("City List Error:", error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch city list",
//       error: error.message,
//     });
//   }
// };

// export const syncCities = async (req, res) => {
//   try {
//     const response = await axios.post(
//       "http://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
//       {
//         ClientId: process.env.TBO_CLIENT_ID,
//         UserName: process.env.TBO_USERNAME,
//         Password: process.env.TBO_PASSWORD
//       },
//       { headers: { "Content-Type": "application/json" } }
//     );

//     if (!response.data || !response.data.CityList) {
//       return res.status(400).json({ success: false, message: "Invalid response from TBO API" });
//     }

//     const cities = response.data.CityList;

//     for (const city of cities) {
//       const category = categorizeCity(city.Name);
//       await City.upsert({
//         code: city.Code,
//         name: city.Name,
//         category
//       });
//     }

//     return res.json({ success: true, message: "Cities synced successfully" });
//   } catch (err) {
//     console.error("Error syncing cities:", err.message);
//     return res.status(500).json({ success: false, message: "Error syncing cities", error: err.message });
//   }
// };

export const getFilteredCityList = async (req, res) => {
  try {
    const tokenId = "YOUR_TOKEN_ID"; // Authenticate API se lo

    const requestBody = {
      CountryCode: "IN",
      EndUserIp: "103.145.32.18",
      TokenId: tokenId,
    };

    const response = await axios.post(
      "https://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
      requestBody,
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const allCities = response.data?.CityList || [];

    // ✅ Required exact city names
    const requiredCities = [
      "Goa,   Goa",
      "Jammu,   Jammu and Kashmir",
      "Ooty,   Tamil Nadu",
      "Pelling,   Sikkim",
      "Pragpur,   Himachal Pradesh",
      "Katra,   Jammu and Kashmir",
      "Khas Nagrota,   Himachal Pradesh",
      "Ladakh,   Ladakh",
    ];

    // ✅ Filter strictly by Name
    const filteredCities = allCities.filter(
      (city) => city?.Name && requiredCities.includes(city.Name.trim())
    );

    return res.status(200).json({
      success: true,
      message: "Filtered City List fetched successfully",
      data: filteredCities,
    });
  } catch (error) {
    console.error(
      "Error in getFilteredCityList:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch filtered city list",
      error: error.response?.data || error.message,
    });
  }
};

export const getUserBookingDetails = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId is required",
      });
    }

    // Fetch all bookings and include payment details
    const userBookings = await bookings.findAll({
      where: { userId },
      include: [
        {
          model: payments,
          as: "bookingPayments",
          required: false, // so even if payment not exists, booking still comes
        },
        {
          model: insurance,
          as: "insuranceDetails",
          required: false,
        },
      ],
      order: [["createdAt", "DESC"]],
    });

    if (!userBookings.length) {
      return res.status(404).json({
        success: false,
        message: "No bookings found for this user",
      });
    }

    return res.status(200).json({
      success: true,
      totalBookings: userBookings.length,
      data: userBookings,
    });
  } catch (error) {
    console.error("getUserBookingDetails:", error);
    return res.status(500).json({
      success: false,
      message: "Internal Server Error",
    });
  }
};

export const insertHotelCities = async (req, res) => {
  try {
    const tokenId = "YOUR_TOKEN_ID"; // Apna TBO token id lagao

    const requestBody = {
      CountryCode: "IN",
      EndUserIp: "103.145.32.18",
      TokenId: tokenId,
    };

    // Call TBO API
    const response = await axios.post(
      "https://api.tbotechnology.in/TBOHolidays_HotelAPI/CityList",
      requestBody,
      {
        auth: {
          username: "TBOStaticAPITest",
          password: "Tbo@11530818",
        },
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const cityList = response.data.CityList;

    if (!cityList || cityList.length === 0) {
      return res
        .status(400)
        .json({ success: false, message: "No cities found" });
    }

    // Transform data for DB
    const cities = cityList.map((city) => ({
      code: city.Code,
      name: city.Name,
    }));

    // Insert into DB (bulk insert)
    await HotelCityModel.bulkCreate(cities, { ignoreDuplicates: true });

    return res.status(200).json({
      success: true,
      message: "Cities inserted successfully",
      totalInserted: cities.length,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

export const getHotelCityByCategory = async (req, res) => {
  try {
    // Static categories with cities
    const categories = [
      {
        category: "Mountain",
        cities: [
          { code: "138673", name: "Shimla, Himachal Pradesh" },
          { code: "126388", name: "Manali, Himachal Pradesh" },
          { code: "139456", name: "Srinagar, Jammu and Kashmir" },
          { code: "116264", name: "Darjeeling, West Bengal" },
          { code: "128573", name: "Munnar, Kerala" },
          { code: "130990", name: "Ooty, Tamil Nadu" },
          { code: "130341", name: "Mussoorie, Uttarakhand" },
          { code: "125144", name: "Leh, Jammu and Kashmir" },
        ],
      },
      {
        category: "Spiritual",
        cities: [
          { code: "141618", name: "Varanasi, Uttar Pradesh" },
          { code: "299949", name: "Srikalahasti" },
          { code: "121175", name: "Hampi, Karnataka" },
          {
            code: "100307",
            name: "Prayagraj (Formally-Allahabad), Uttar Pradesh",
          },
          { code: "123231", name: "Kedarnath, Uttarakhand" },
          { code: "141391", name: "Vrindavan, Uttar Pradesh" },
          { code: "134932", name: "Rishikesh, Uttarakhand" },
          { code: "417924", name: "Gokul, Mathura" },
        ],
      },
      {
        category: "Honeymoon",
        cities: [
          { code: "128573", name: "Munnar, Kerala" },
          { code: "110248", name: "Auli, Uttarakhand" },
          { code: "126388", name: "Manali, Himachal Pradesh" },
          { code: "119221", name: "Gangtok, Sikkim" },
          { ode: "109524", name: "Alleppey/Alappuzha, Kerala" },
          { code: "115400", name: "Coorg, Karnataka" },
          { code: "119924", name: "Gulmarg, Jammu and Kashmir" },
          { code: "116613", name: "Dalhousie, Himachal Pradesh" },
        ],
      },
      {
        category: "Desert",
        cities: [
          { code: "122798", name: "Kutch, Gujarat" },
          { code: "122326", name: "Jaisalmer, Rajasthan" },
          { code: "111142", name: "Barmer, Rajasthan" },
          { code: "143481", name: "Wuste Thar, Rajasthan" },
          { code: "145836", name: "Jodhpur, Rajasthan" },
          { code: "123676", name: "Khimsar, Rajasthan" },
          { code: "122175", name: "Jaipur, Rajasthan" },
          { code: "122326", name: "Jaisalmer, Rajasthan" }, // duplicate as per your list
        ],
      },
      {
        category: "Hill Station",
        cities: [
          { code: "115880", name: "Dharamshala, Himachal Pradesh" },
          { code: "122950", name: "Kasauli, Himachal Pradesh" },
          { code: "125144", name: "Leh, Jammu and Kashmir" },
          { code: "104313", name: "Madikeri, Karnataka" },
          { code: "129726", name: "Nainital, Uttarakhand" },
          { code: "126630", name: "Lonavala, Maharashtra" },
          { code: "146545", name: "Matheran, Maharashtra" },
          { code: "133838", name: "Ranikhet, Uttarakhand" },
        ],
      },
    ];

    res.status(200).json({
      success: true,
      message: "Hotel cities by category fetched successfully",
      data: categories,
    });
  } catch (err) {
    console.error("Error fetching hotel cities by category:", err);
    res.status(500).json({
      success: false,
      message: "Server Error",
      error: err.message,
    });
  }
};

// export const confirmCancellation = async (req, res) => {
//   try {
//     const {
//       bookingId,
//       refundAmount,
//       cancellationCharge,
//       creditNote,
//       vendorResponse,
//     } = req.body;

//     console.log("body in confirm cancellation", req.body);

//     if (!bookingId) {
//       return res
//         .status(400)
//         .json({ success: false, message: "bookingId required" });
//     }

//     const booking = await bookings.findOne({ where: { bookingId } });
//     if (!booking)
//       return res
//         .status(404)
//         .json({ success: false, message: "Booking not found" });

//     // Update booking table
//     await booking.update({
//       status: "cancelled",
//       cancellationStatus: "confirmed",
//       vendorCancelResponse: vendorResponse,
//       refundEligibleAmount: refundAmount,
//       cancellationReason: booking.cancellationReason || "User Requested",
//       cancelledAt: new Date(),
//     });

//     // Get payment row
//     const payment = await payments.findOne({ where: { bookingId } });
//     console.log("payment in confirmcancellation funciton", payment);

//     if (!payment) {
//       return res.status(200).json({
//         success: true,
//         message: "Cancelled successfully, but no payment record found.",
//       });
//     }

//     // Update refund info
//     await payment.update({
//       refundableAmount: refundAmount,
//       cancellationCharge,
//       refundStatus: refundAmount > 0 ? "initiated" : "none",
//     });

//     console.log("refund amount before initiate refund", refundAmount);

//     // 🔥 Call Refund only if refundAmount > 0
//     let refundResp = null;
//     if (refundAmount > 0) {
//       refundResp = await initiateRefund(
//         payment.cashfreeOrderId,
//         payment.transactionId,
//         refundAmount,
//         booking.serviceType
//       );

//       console.log("refund resp after initiate refund", refundResp);

//       await payment.update({
//         refundDetails: refundResp,
//         refundReferenceId: refundResp?.refund?.reference_id,
//         refundStatus: refundResp.success ? "processing" : "failed",
//       });
//     }

//     return res.status(200).json({
//       success: true,
//       message: "Booking cancelled & refund initiated",
//       refundResponse: refundResp,
//     });
//   } catch (error) {
//     console.error("Confirm Cancellation Error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Cancellation Confirm DB Update Failed",
//       error,
//     });
//   }
// };

export const confirmCancellation = async (req, res) => {
  try {
    const {
      bookingId,
      refundAmount,
      cancellationCharge,
      creditNote,
      vendorResponse,
    } = req.body;

    if (!bookingId) {
      return res
        .status(400)
        .json({ success: false, message: "bookingId required" });
    }

    const booking = await bookings.findOne({ where: { bookingId } });

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });
    }

    // -----------------------------
    // STEP 1: Vendor cancellation CONFIRMED
    // -----------------------------
    await booking.update({
      status: "cancelled",
      cancellationStatus: "confirmed", // ← vendor has confirmed
      vendorCancelResponse: vendorResponse,
      refundEligibleAmount: refundAmount,
      cancellationReason: booking.cancellationReason || "User Requested",
      cancelledAt: new Date(),
    });

    // -----------------------------
    // STEP 2: Cancel Insurance if selected
    // -----------------------------
    if (booking.insuranceSelected) {
      try {
        const insuranceRow = await insurance.findOne({ where: { bookingId } });

        if (insuranceRow) {
          const token = await getTboToken();

          const insResp = await cancelInsurancePolicy({
            EndUserIp: "192.168.1.11",
            TokenId: token,
            InsuranceBookingId: insuranceRow.insuranceBookingId,
          });

          await insuranceRow.update({
            status: "cancelled",
            cancellationStatus: "completed", // ← insurance cancellation done fully
            cancellationResponse: insResp.data,
            cancellationCharge: insResp.data?.CancellationCharge,
            refundedAmount: insResp.data?.RefundedAmount,
            creditNoteNumber: insResp.data?.CreditNoteNo,
            changeRequestId: insResp.data?.ChangeRequestId,
            changeRequestStatus: insResp.data?.ChangeRequestStatus,
            cancelledAt: new Date(),
          });
        }
      } catch (err) {
        console.error("❌ Insurance Cancel Failed:", err);
      }
    }

    // -----------------------------
    // STEP 3: Payment & Refund Handling
    // -----------------------------
    const payment = await payments.findOne({ where: { bookingId } });

    if (!payment) {
      return res.status(200).json({
        success: true,
        message: "Booking cancelled, no payment record found.",
      });
    }

    await payment.update({
      refundableAmount: refundAmount,
      cancellationCharge,
      refundStatus: refundAmount > 0 ? "initiated" : "none",
    });

    let refundResp = null;

    if (refundAmount > 0) {
      // Call Cashfree API
      refundResp = await initiateRefund(
        payment.cashfreeOrderId,
        payment.transactionId,
        refundAmount,
        booking.serviceType
      );

      // Update payment table
      await payment.update({
        refundDetails: refundResp,
        refundReferenceId: refundResp?.refund?.reference_id,
        refundStatus: refundResp.success ? "processing" : "failed",
      });

      // -----------------------------
      // STEP 4: If refund is SUCCESS → Mark cancellation COMPLETED
      // -----------------------------
      if (refundResp?.success) {
        await booking.update({
          cancellationStatus: "completed",
        });
      }
    }

    return res.status(200).json({
      success: true,
      message: "Booking cancellation workflow completed",
      refundResponse: refundResp,
    });
  } catch (error) {
    console.error("Confirm Cancellation Error:", error);
    return res.status(500).json({
      success: false,
      message: "DB update failed",
      error,
    });
  }
};

export const userSubscribtion = async (req, res) => {
    try {
        const { email } = req.body;

        if (!email) {
            return res.status(400).json({
                success: false,
                message: "Email is required",
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({
                success: false,
                message: "Invalid email format",
            });
        }

        const existing = await Suscriber.findOne({ where: { email } });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Email already subscribed",
            });
        }

        const subscribe = await Suscriber.create({ email });

        const transporter = nodemailer.createTransport({
            service: "gmail",
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: email,
            subject: "Thank you for subscribing!",
            html: `
        <h2>Thank you for subscribing!</h2>
        <p>Hello,</p>
        <p>We appreciate your interest. You will now receive updates from us.</p>
        <p>– <strong>Safari X</strong></p>
      `,
        };

        await transporter.sendMail(mailOptions);

        res.status(201).json({
            success: true,
            message: "Subscribed successfully",
            data: subscribe,
        });
    } catch (error) {
        console.error("Subscription error:", error);
        res.status(500).json({
            success: false,
            message: "Something went wrong",
        });
    }
};
