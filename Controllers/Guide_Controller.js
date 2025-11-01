import GuideUnavailability from "../Models/ApiModel/GuideUnavailability_Model.js";
import CareerGuides from "../Models/ApiModel/CareerGuideModel.js"; // adjust path if needed
import bookings from "../Models/ApiModel/BookingModel.js";
import Users from "../Models/ApiModel/UserModel.js";
import Guide from "../Models/AdminModel/GuideModel.js";

export const guidelogin = async (req, res) => {
  res.send("hello guide you are login succefully");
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

export const bookGuide = async (booking) => {
  try {
    // Fetch user and guide info
    const user = await Users.findByPk(booking.userId);
    const guide = await Guide.findByPk(booking.serviceProviderId);

    if (!guide) {
      throw new Error("Guide not found");
    }

    // Basic validation
    if (!booking.serviceDetails?.selectedDate) {
      throw new Error("Selected date missing for guide booking");
    }

    // Example: create a structured vendorResp-like response
    const vendorResp = {
      status: "success",
      message: "Guide booking confirmed successfully",
      bookingDetails: {
        guideId: guide.id,
        guideName: guide.name,
        date: booking.serviceDetails.selectedDate,
        city: guide.city,
        totalAmount: booking.totalAmount,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      },
    };

    // Update booking table
    await bookings.update(
      {
        status: "confirmed",
        vendorResponse: vendorResp,
      },
      { where: { id: booking.id } }
    );

    return vendorResp;
  } catch (err) {
    console.error("Error booking guide:", err);
    return {
      status: "failed",
      message: err.message || "Guide booking failed",
    };
  }
};
