import GuideUnavailability from "../Models/ApiModel/GuideUnavailability_Model.js";
import CareerGuides from "../Models/ApiModel/CareerGuideModel.js"; // adjust path if needed
import bookings from "../Models/ApiModel/BookingModel.js";
import Users from "../Models/ApiModel/UserModel.js";
import Guide from "../Models/AdminModel/GuideModel.js";
import GuideBooking from "../Models/AdminModel/GuideBookingModel.js";
import { encrypt, decrypt } from "../Utils/encryption.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// export const guideLogin = async (req, res) => {
//   try {
//     const { email, password } = req.body;

//     // ✅ Step 1: Validate Required Fields
//     const missingFields = [];
//     if (!email) missingFields.push("email");
//     if (!password) missingFields.push("password");

//     if (missingFields.length > 0) {
//       return res.status(400).json({
//         success: false,
//         message: `Missing fields: ${missingFields.join(", ")}`,
//       });
//     }

//     // ✅ Step 2: Fetch guide by email
//     const guide = await Guide.findOne({ where: { emailAddress:email } });

//     if (!guide) {
//       return res.status(404).json({
//         success: false,
//         message: "Guide not found",
//       });
//     }

//     const guideData = guide.get({ plain: true });
//     const guideId = guideData.guideId;

//     // ✅ Step 3: Password check
//     let decryptedPassword;
//     try {
//       decryptedPassword = decrypt(guide.password);
//     } catch (err) {
//       console.error("Password decryption failed:", err.message);
//       return res.status(500).json({
//         success: false,
//         message: "Password decryption error. Contact support.",
//       });
//     }

//     if (password !== decryptedPassword) {
//       return res.status(401).json({
//         success: false,
//         message: "Invalid password",
//       });
//     }

//     // ✅ Step 4: Token generation
//     const token = jwt.sign(
//       { id: guideId, role: "guide" },
//       process.env.ACCESS_TOKEN_SECRET,
//       { expiresIn: "1h" }
//     );

//     const refreshToken = jwt.sign(
//       { id: guideId, role: "guide" },
//       process.env.REFRESH_TOKEN_SECRET,
//       { expiresIn: "7d" }
//     );

//     // ✅ Step 5: Remove password from response
//     const { password: pwd, ...safeGuideData } = guideData;

//     // ✅ Step 6: Final response
//     return res.status(200).json({
//       success: true,
//       message: "Guide login successful",
//       token,
//       refreshToken,
//       user: req.session.user,
//     });
//   } catch (error) {
//     console.error("Guide login error:", error);
//     return res.status(500).json({
//       success: false,
//       message: "Server error",
//       error: error.message,
//     });
//   }
// };

export const guideLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // ✅ Fetch guide
    const guide = await Guide.findOne({
      where: { emailAddress: email },
    });

    if (!guide) {
      return res.status(404).json({
        success: false,
        message: "Guide not found",
      });
    }

    // ✅ Password check (bcrypt)
    const isValid = await bcrypt.compare(password, guide.password);
    if (!isValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    // ✅ Token generation
    const token = jwt.sign(
      { id: guide.guideId, role: "guide" },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: "1h" }
    );

    const refreshToken = jwt.sign(
      { id: guide.guideId, role: "guide" },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: "7d" }
    );

    const { password: pwd, ...safeGuide } = guide.get({ plain: true });

    return res.status(200).json({
      success: true,
      message: "Guide login successful",
      token,
      refreshToken,
      user: safeGuide,
    });
  } catch (error) {
    console.error("Guide login error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

export const markGuideUnavailable = async (req, res) => {
  try {
    const { guideId, startDate, endDate, reason } = req.body;

    const missingFields = [];
    if (!guideId) missingFields.push("guideId");
    if (!startDate) missingFields.push("startDate");
    if (!endDate) missingFields.push("endDate");

    if (missingFields.length > 0) {
      req.flash("error", `Missing fields: ${missingFields.join(", ")}`);
      return res.redirect("/guide/unavailable");
    }

    await GuideUnavailability.create({
      guideId,
      startDate,
      endDate,
      reason,
    });

    req.flash("success", "Guide marked as unavailable.");
    res.redirect("/guide/unavailable");
  } catch (error) {
    console.error("Error marking guide unavailable:", error);
    req.flash("error", "Internal Server Error");
    res.redirect("/guide/unavailable");
  }
};

export const addCareerGuide = async (req, res) => {
  try {
    const {
      fullName,
      gender,
      emailAddress,
      phoneNumber,
      idProofType,
      idProofNumber,
      address,
      city,
      state,
      country,
      additionalInfo,
      groupSizesManaged,
      professionalSummary,
      typesOfTours,
      destinationsGuided,
      preferredLocations,
      communicationRating,
      problemSolvingRating,
      historyCultureRating,
      navigationRating,
      reference1,
      reference2,
      availability,
      certifications,
      education,
      languageProficiency,
      workExperience,
      otherTourType,
    } = req.body;

    const profileImage = req.file?.filename;

    // Convert to JSON if frontend sends stringified JSON
    const parseJSON = (field) => {
      if (!field) return [];
      return typeof field === "string" ? JSON.parse(field) : field;
    };

    const guideData = {
      fullName,
      gender,
      emailAddress,
      phoneNumber,
      idProofType,
      idProofNumber,
      address,
      city,
      state,
      country,
      additionalInfo,
      groupSizesManaged,
      professionalSummary,
      typesOfTours: parseJSON(typesOfTours),
      destinationsGuided: parseJSON(destinationsGuided),
      preferredLocations: parseJSON(preferredLocations),
      communicationRating,
      problemSolvingRating,
      historyCultureRating,
      navigationRating,
      reference1: parseJSON(reference1),
      reference2: parseJSON(reference2),
      availability: parseJSON(availability),
      certifications: parseJSON(certifications),
      education: parseJSON(education),
      languageProficiency: parseJSON(languageProficiency),
      workExperience: parseJSON(workExperience),
      otherTourType,
      profileImage,
    };

    // Save to DB here (pseudo example)
    const created = await CareerGuides.create(guideData);

    return res.status(201).json({
      message: "Guide registered successfully",
      data: guideData,
    });
  } catch (error) {
    console.error("Guide Upload Error:", error);
    return res.status(500).json({ error: error.message });
  }
};

export const rejectCareerGuide = async (req, res) => {
  try {
    const { id } = req.params;

    const guide = await CareerGuides.findOne({ where: { guideId: id } });

    if (!guide) {
      return res.status(404).json({ error: "Career guide not found" });
    }

    await guide.update({ status: "Rejected" });

    res.status(200).json({ message: "Career guide rejected successfully" });
  } catch (error) {
    console.error("Reject Career Guide Error:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

//guide booking

// export const bookGuide = async (booking) => {
//   try {
//     // Fetch user and guide info
//     const user = await Users.findByPk(booking.userId);
//     const guide = await Guide.findByPk(booking.serviceProviderId);

//     if (!guide) {
//       throw new Error("Guide not found");
//     }

//     // Example: create a structured vendorResp-like response
//     const vendorResp = {
//       status: "success",
//       message: "Guide booking confirmed successfully",
//       bookingDetails: {
//         guideId: guide.id,
//         guideName: guide.name,
//         startDate: booking.serviceDetails.startDate,
//         endDate: booking.serviceDetails.endDate,
//          city: guide.city,
//         totalAmount: booking.totalAmount,
//         user: {
//           id: user.id,
//           name: user.name,
//           email: user.email,
//         },
//       },
//     };

//     // Update booking table
//     await bookings.update(
//       {
//         status: "confirmed",
//         vendorResponse: vendorResp,
//       },
//       { where: { id: booking.id } }
//     );

//     return vendorResp;
//   } catch (err) {
//     console.error("Error booking guide:", err);
//     return {
//       status: "failed",
//       message: err.message || "Guide booking failed",
//     };
//   }
// };

// export const bookGuide = async (booking) => {
//   try {
//     console.log("Booking payload received:", booking);

//     // 1️⃣ Validate required fields
//     if (!booking.guideId || !booking.startDate || !booking.endDate) {
//       throw new Error("Missing required fields: guideId, startDate, endDate");
//     }

//     // 2️⃣ Fetch guide
//     const guide = await Guide.findOne({ where: { guideId: booking.guideId } });
//     if (!guide) throw new Error("Guide not found");

//     // 3️⃣ Create guide booking
//     const guideBookingRecord = await GuideBooking.create({
//       guideId: booking.guideId,
//       BookingStartDate: booking.startDate,
//       BookingEndDate: booking.endDate,
//     });

//     // 4️⃣ Vendor response object
//     const vendorResp = {
//       status: "success",
//       message: "Guide booked successfully",
//       bookingId: guideBookingRecord.id,
//       guideDetails: {
//         guideId: guide.guideId,
//         guideName: guide.fullName,
//         city: guide.city,
//         startDate: booking.startDate,
//         endDate: booking.endDate,
//       },
//       totalAmount: booking.totalAmount,
//     };

//     // 5️⃣ Update main bookings table
//     if (booking.bookingId) {
//       await bookings.update(
//         {
//           status: "confirmed",
//           vendorResponse: vendorResp,
//         },
//         { where: { bookingId: booking.bookingId } }
//       );
//     }

//     return vendorResp;
//   } catch (err) {
//     console.error("Guide booking error:", err);

//     return {
//       status: "failed",
//       message: err.message || "Guide booking failed",
//     };
//   }
// };

export const bookGuide = async (booking) => {
  try {
    // 1️⃣ Validate required fields
    if (!booking.guideId || !booking.startDate || !booking.endDate) {
      throw new Error("Missing required fields: guideId, startDate, endDate");
    }

    // 2️⃣ Guide exists?
    const guide = await Guide.findOne({ where: { guideId: booking.guideId } });
    if (!guide) throw new Error("Guide not found");

    // 3️⃣ Duplicate booking check
    const existingBooking = await GuideBooking.findOne({
      where: {
        guideId: booking.guideId,
        BookingStartDate: booking.startDate,
        BookingEndDate: booking.endDate,
      },
    });

    if (existingBooking) {
      throw new Error("This guide is already booked for the selected dates");
    }

    // 4️⃣ Create booking
    const guideBookingRecord = await GuideBooking.create({
      guideId: booking.guideId,
      BookingStartDate: booking.startDate,
      BookingEndDate: booking.endDate,
    });

    // 5️⃣ Build vendor response
    const vendorResp = {
      status: "success",
      message: "Guide booked successfully",
      bookingId: guideBookingRecord.id,
      guideDetails: {
        guideId: guide.guideId,
        guideName: guide.fullName,
        city: guide.city,
        startDate: booking.startDate,
        endDate: booking.endDate,
      },
      totalAmount: booking.totalAmount,
    };

    // 6️⃣ Update main booking table
    if (booking.bookingId) {
      await bookings.update(
        {
          status: "confirmed",
          vendorResponse: vendorResp,
        },
        { where: { bookingId: booking.bookingId } }
      );
    }

    return vendorResp;
  } catch (err) {
    console.error("Guide booking error:", err);

    return {
      status: "failed",
      message: err.message || "Guide booking failed",
    };
  }
};
