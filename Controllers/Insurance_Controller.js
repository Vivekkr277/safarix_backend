import express, { request } from "express";
import axios from "axios";
import { parse } from "dotenv";
import { getTboToken } from "../services/tboAuthService.js";

// import Insurance from "../ApiModel/InsuranceModel.js";
import insurance from "../Models/ApiModel/InsuranceModel.js";

//  Authenticate API
export const authenticate = async (request, res) => {
  try {
    const { ClientId, UserName, Password, EndUserIp } = request.body;

    // Validation
    if (!ClientId || !UserName || !Password || !EndUserIp) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields (ClientId, UserName, Password, EndUserIp)",
      });
    }

    // Call TBO Authenticate API
    const response = await axios.post(
      "http://sharedapi.tektravels.com/SharedData.svc/rest/Authenticate",
      {
        ClientId,
        UserName,
        Password,
        EndUserIp,
      },
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    return res.json({
      success: true,
      message: "Authentication successful",
      data: response.data,
    });
  } catch (error) {
    console.error("Authenticate Error:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "Authentication failed",
      error: error.response?.data || error.message,
    });
  }
};

export const getAgencyBalance = async (req, res) => {
  try {
    const { ClientId, TokenAgencyId, TokenMemberId, EndUserIp, TokenId } =
      req.body;

    // Validation
    if (
      !ClientId ||
      !TokenAgencyId ||
      !TokenMemberId ||
      !EndUserIp ||
      !TokenId
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields (ClientId, TokenAgencyId, TokenMemberId, EndUserIp, TokenId)",
      });
    }

    //  Call TBO GetAgencyBalance API
    const response = await axios.post(
      "http://sharedapi.tektravels.com/SharedData.svc/rest/GetAgencyBalance",
      {
        ClientId,
        TokenAgencyId,
        TokenMemberId,
        EndUserIp,
        TokenId,
      },
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    return res.json({
      success: true,
      message: "Agency balance fetched successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "GetAgencyBalance Error:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Failed to fetch agency balance",
      error: error.response?.data || error.message,
    });
  }
};

export const searchInsurance = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    const {
      EndUserIp,
      PlanCategory,
      PlanCoverage,
      PlanType,
      TravelStartDate,
      TravelEndDate,
      NoOfPax,
      PaxAge,
    } = req.body;

    console.log("req body in insuranc search", req.body);
    console.log("tokenid in insuranc search", TokenId);

    // validation
    if (
      !EndUserIp ||
      !TokenId ||
      !PlanCategory ||
      !PlanCoverage ||
      !PlanType ||
      !TravelStartDate ||
      !NoOfPax ||
      !PaxAge ||
      !Array.isArray(PaxAge)
    ) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields or PaxAge should be an array",
      });
    }

    // Call TBO Insurance Search API
    const axiosResponse = await axios.post(
      "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/Search",
      {
        EndUserIp,
        TokenId,
        PlanCategory,
        PlanCoverage,
        PlanType,
        TravelStartDate,
        TravelEndDate,
        NoOfPax,
        PaxAge,
      },
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    // Extract only the data we need
    const apiResponse = axiosResponse.data;

    // Log safely
    console.log("Insurance API Response:", {
      status: axiosResponse.status,
      statusText: axiosResponse.statusText,
      data: apiResponse,
    });

    // Return clean response
    return res.json({
      success: true,
      message: "Insurance search successful",
      data: apiResponse,
    });
  } catch (error) {
    console.error("Insurance Search Error:");

    // Create a clean error object
    const cleanError = {
      message: error.message,
      code: error.code,
    };

    if (error.response) {
      cleanError.status = error.response.status;
      cleanError.data = error.response.data;
    }

    console.error("Clean Error Object:", JSON.stringify(cleanError, null, 2));

    return res.status(500).json({
      success: false,
      message: "Insurance search failed",
      error: cleanError,
    });
  }
};

//can remove this function later bookinsurance
export const bookInsurance = async (req, res) => {
  try {
    const {
      EndUserIp,
      TokenId,
      TraceId,
      GenerateInsurancePolicy,
      ResultIndex,
      PassengerInfo, // Correct key from your request
    } = req.body;

    // ✅ Validation
    const missingFields = [];
    if (!EndUserIp) missingFields.push("EndUserIp");
    if (!TokenId) missingFields.push("TokenId");
    if (!TraceId) missingFields.push("TraceId");
    if (!ResultIndex && ResultIndex !== 0) missingFields.push("ResultIndex");
    if (
      !PassengerInfo ||
      !Array.isArray(PassengerInfo) ||
      PassengerInfo.length === 0
    )
      missingFields.push("PassengerInfo");

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields in request body",
        missingFields,
      });
    }

    // ✅ Prepare request body
    const requestBody = {
      EndUserIp,
      TokenId,
      TraceId,
      GenerateInsurancePolicy: GenerateInsurancePolicy ?? true,
      ResultIndex,
      Passenger: PassengerInfo.map((p) => {
        const title = p.Title || "Mr";
        const firstName = p.FirstName || "";
        const lastName = p.LastName || "";
        return {
          Title: title,
          FirstName: firstName,
          LastName: lastName,
          BeneficiaryTitle: title,
          BeneficiaryName: `${title} ${firstName} ${lastName}`,
          RelationShipToInsured: p.RelationShipToInsured || "Self",
          RelationToBeneficiary: p.RelationToBeneficiary || "Self",
          Gender:
            p.Gender === "M" || p.Gender === "Male"
              ? 1
              : p.Gender === "F" || p.Gender === "Female"
              ? 2
              : 3,
          Sex: "",
          DOB: p.DOB,
          PassportNo: p.PassportNo,
          CountryCode: p.CountryCode === "IN" ? "IND" : p.CountryCode || "IND",
          PassportCountry:
            p.PassportCountry === "IN" ? "IND" : p.PassportCountry || "IND",
          PhoneNumber: p.PhoneNumber,
          EmailId: p.EmailId,
          AddressLine1: p.AddressLine1,
          AddressLine2: p.AddressLine2 || "",
          CityCode: p.CityCode,
          MajorDestination: p.MajorDestination,
          PinCode: p.PinCode,
        };
      }),
    };

    console.log(
      "Insurance Book Request:",
      JSON.stringify(requestBody, null, 2)
    );

    // ✅ Call TBO Insurance Book API
    const response = await axios.post(
      "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/Book",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("✅ Insurance Book Response:", response.data);

    return res.status(200).json({
      success: true,
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Insurance Book Error:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Failed to book insurance",
      error: error.response?.data || error.message,
    });
  }
};

export const bookInsuranceInternal = async (booking) => {
  try {
    const TokenId = await getTboToken();

    if (!booking || !booking.insuranceSelected || !booking.insurancePlan) {
      console.log("➡ Insurance not selected — skipping...");
      return null;
    }
    console.log(
      "booking body in book insurance",
      JSON.stringify(booking, null, 2)
    );

    // const paxList = booking.serviceDetails?.Passengers || [];
    const paxList = (booking.serviceDetails?.Passengers || []).filter(
      (p) => p.PaxType !== 3
    ); // ❌ remove infants

    const insurancePayload = {
      EndUserIp: booking.serviceDetails.EndUserIp,
      TokenId,
      TraceId: booking.serviceDetails?.InsuranceData?.insuranceTraceid,
      // TraceId: booking.serviceDetails?.InsuranceData?.TraceId,
      GenerateInsurancePolicy: true,
      ResultIndex:
        booking.serviceDetails?.InsuranceData?.ResultIndex ||
        booking.insurancePlan?.ResultIndex ||
        0,

      Passenger: paxList.map((p) => ({
        Title: p.Title,
        BeneficiaryTitle: p.Title || "Mr",
        FirstName: p.FirstName,
        LastName: p.LastName,
        DOB: p.DateOfBirth,
        Gender: p.Gender,
        Sex: p.Gender,
        PassportNo: p.PassportNo,
        CountryCode: p.CountryCode === "IN" ? "IND" : p.CountryCode || "IND",
        PassportCountry:
          p.CountryCode === "IN" ? "IND" : p.CountryCode || "IND",
        PhoneNumber: p.ContactNo,
        EmailId: p.Email,
        AddressLine1: p.AddressLine1 || "N/A",
        CityCode: p.City || "DEL",
        MajorDestination: booking.serviceDetails?.MajorDestination || "India",
        PinCode: "110001",
        BeneficiaryName: `${p.Title} ${p.FirstName} ${p.LastName}`,
        RelationShipToInsured: "Self",
        RelationToBeneficiary: "Self",
      })),
    };

    console.log(
      "insurance booking payload",
      JSON.stringify(insurancePayload, null, 2)
    );

    const response = await axios.post(
      "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/Book",
      insurancePayload,
      { headers: { "Content-Type": "application/json" } }
    );

    const resp = response.data;
    const status = resp?.Response?.ResponseStatus ?? 0;
    console.log("API resp of insurance booking", JSON.stringify(resp, null, 2));

    await insurance.create({
      bookingId: booking.bookingId,
      userId: booking.userId,
      vendorType: "TBO",
      insuranceBookingId: resp?.Response?.Itinerary?.BookingId,
      planCode:
        booking.serviceDetails?.InsuranceData?.PlanCode ||
        booking.insurancePlan?.PlanCode,
      planName:
        booking.serviceDetails?.InsuranceData?.PlanName ||
        booking.insurancePlan?.PlanName,
      sumInsured:
        booking.serviceDetails?.InsuranceData?.SumInsured ||
        booking.insurancePlan?.SumInsured,
      premiumAmount:
        booking.serviceDetails?.InsuranceData?.Premium ||
        booking.insurancePlan?.Premium,
      currency: "INR",
      policyNumber: resp?.Response?.Itinerary?.PaxInfo?.[0]?.PolicyNo || null,
      responsePayload: resp,
      requestPayload: insurancePayload,
      status: status === 1 ? "confirmed" : "failed",
    });

    return resp;
  } catch (err) {
    console.error("❌ Insurance Booking Failed:", err?.response?.data || err);

    await insurance.create({
      bookingId: booking.bookingId,
      userId: booking.userId,
      status: "failed",
      responsePayload: err.response?.data || { error: err.message },
    });

    return null;
  }
};

export const generateInsurancePolicy = async (req, res) => {
  try {
    const { EndUserIp, TokenId, BookingId } = req.body;

    // ✅ Validation
    const missing = [];
    if (!EndUserIp) missing.push("EndUserIp");
    if (!TokenId) missing.push("TokenId");
    if (!BookingId) missing.push("BookingId");

    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        missingFields: missing,
      });
    }

    // ✅ Prepare request body
    const requestBody = {
      EndUserIp,
      TokenId,
      BookingId: parseInt(BookingId, 10),
    };

    console.log(
      "GeneratePolicy Request Body:",
      JSON.stringify(requestBody, null, 2)
    );

    // ✅ Call TBO GeneratePolicy API
    const response = await axios.post(
      "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/GeneratePolicy",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("GeneratePolicy Response:", response.data);

    return res.status(200).json({
      success: true,
      data: response.data,
    });
  } catch (error) {
    console.error(
      "GeneratePolicy Error:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Failed to generate insurance policy",
      error: error.response?.data || error.message,
    });
  }
};

export const getInsuranceBookingDetail = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    const { EndUserIp, BookingId } = req.body;

    // ✅ Validation
    const missing = [];
    if (!EndUserIp) missing.push("EndUserIp");
    if (!TokenId) missing.push("TokenId");
    if (!BookingId) missing.push("BookingId");

    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        missingFields: missing,
      });
    }

    // ✅ Prepare request body
    const requestBody = {
      EndUserIp,
      TokenId,
      BookingId: parseInt(BookingId, 10),
    };

    console.log(
      "GetBookingDetail Request Body:",
      JSON.stringify(requestBody, null, 2)
    );

    // ✅ Call TBO GetBookingDetail API
    const response = await axios.post(
      "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/GetBookingDetail",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("GetBookingDetail Response:", response.data);

    // ✅ Forward response
    return res.status(200).json({
      success: true,
      data: response.data,
    });
  } catch (error) {
    console.error(
      "GetBookingDetail Error:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Failed to retrieve insurance booking details",
      error: error.response?.data || error.message,
    });
  }
};

// export const cancelInsurancePolicy = async (req, res) => {
//   try {
//     const { EndUserIp, TokenId, BookingId, Remarks } = req.body;

//     // ✅ Validation
//     const missing = [];
//     if (!EndUserIp) missing.push("EndUserIp");
//     if (!TokenId) missing.push("TokenId");
//     if (!BookingId) missing.push("BookingId");
//     if (!Remarks) missing.push("Remarks");

//     if (missing.length) {
//       return res.status(400).json({
//         success: false,
//         message: "Missing required fields",
//         missingFields: missing,
//       });
//     }

//     // ✅ Build request body for TBO
//     const requestBody = {
//       EndUserIp,
//       TokenId,
//       BookingId: parseInt(BookingId, 10),
//       RequestType: 3, // Refund
//       Remarks,
//     };

//     console.log("Cancel Insurance Policy Request:", requestBody);

//     // ✅ Call TBO API
//     const response = await axios.post(
//       "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/SendChangeRequest",
//       requestBody,
//       { headers: { "Content-Type": "application/json" } }
//     );

//     console.log("Cancel Insurance Policy Response:", response.data);

//     return res.status(200).json({
//       success: true,
//       data: response.data,
//     });
//   } catch (error) {
//     console.error(
//       "Cancel Insurance Policy Error:",
//       error.response?.data || error.message
//     );

//     return res.status(error.response?.status || 500).json({
//       success: false,
//       message: "Failed to cancel insurance policy",
//       error: error.response?.data || error.message,
//     });
//   }
// };

export const cancelInsurancePolicy = async ({
  EndUserIp,
  TokenId,
  InsuranceBookingId,
}) => {
  try {
    if (!EndUserIp || !TokenId || !InsuranceBookingId) {
      return {
        success: false,
        message: "Missing required fields",
        missing: { EndUserIp, TokenId, InsuranceBookingId },
      };
    }

    const requestBody = {
      EndUserIp,
      TokenId,
      BookingId: parseInt(InsuranceBookingId), // IMPORTANT
      RequestType: 3, // Refund
      Remarks: "User requested cancellation",
    };

    console.log("Insurance Cancel Payload:", requestBody);

    const response = await axios.post(
      "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/SendChangeRequest",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("Insurance Cancel Response:", response.data);

    return {
      success: true,
      data: response.data,
    };
  } catch (error) {
    console.error(
      "Cancel Insurance Error:",
      error.response?.data || error.message
    );

    return {
      success: false,
      error: error.response?.data || error.message,
    };
  }
};
