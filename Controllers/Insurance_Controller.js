import express, { request } from "express";
import axios from "axios";
import { parse } from "dotenv";

//  Authenticate API
export const authenticate = async (request, res) => {
    try {
        const { ClientId, UserName, Password, EndUserIp } = request.body;

        // Validation 
        if (!ClientId || !UserName || !Password || !EndUserIp) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields (ClientId, UserName, Password, EndUserIp)",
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
        const { ClientId, TokenAgencyId, TokenMemberId, EndUserIp, TokenId } = req.body;

        // Validation 
        if (!ClientId || !TokenAgencyId || !TokenMemberId || !EndUserIp || !TokenId) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields (ClientId, TokenAgencyId, TokenMemberId, EndUserIp, TokenId)",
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
                TokenId
            },
            {
                headers: { "Content-Type": "application/json" }
            }

        );

        return res.json({
            success: true,
            message: "Agency balance fetched successfully",
            data: response.data,
        });
    } catch (error) {
        console.error("GetAgencyBalance Error:", error.response?.data || error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch agency balance",
            error: error.response?.data || error.message,
        });
    }
};

export const searchInsurance = async (req, res) => {
    try {
        const {
            EndUserIp,
            TokenId,
            PlanCategory,
            PlanCoverage,
            PlanType,
            TravelStartDate,
            TravelEndDate,
            NoOfPax,
            PaxAge
        } = req.body;

        // validation
        if (
            !EndUserIp || !TokenId || !PlanCategory || !PlanCoverage || !PlanType ||
            !TravelStartDate || !TravelEndDate || !NoOfPax || !PaxAge || !Array.isArray(PaxAge)
        ) {
            return res.status(400).json({
                success: false,
                message: "Missing required fields or PaxAge should be an array",
            });
        }

        //  Call TBO Insurance Search API
        const resposne = await axios.post(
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
                PaxAge
            },
            {
                headers: { "Content-Type": "application/json" },
            }
        );
        return res.json({
            success: true,
            message: "Insurance search successful",
            data: resposne.data,
        });
    } catch (error) {
        console.error("Insurance Search Error:", error.response?.data || error.message);
        return res.status(500).json({
            success: false,
            message: "Insurance search failed",
            error: error.response?.data || error.message,
        });
    }
};

export const bookInsurance = async (req, res) => {
    try {
        const {
            EndUserIp,
            TokenId,
            TraceId,
            GenerateInsurancePolicy,
            ResultIndex,
            PassengerInfo // Correct key from your request
        } = req.body;

        // ✅ Validation
        const missingFields = [];
        if (!EndUserIp) missingFields.push("EndUserIp");
        if (!TokenId) missingFields.push("TokenId");
        if (!TraceId) missingFields.push("TraceId");
        if (!ResultIndex && ResultIndex !== 0) missingFields.push("ResultIndex");
        if (!PassengerInfo || !Array.isArray(PassengerInfo) || PassengerInfo.length === 0) missingFields.push("PassengerInfo");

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
                    Gender: p.Gender === "M" || p.Gender === "Male" ? 1 : p.Gender === "F" || p.Gender === "Female" ? 2 : 3,
                    DOB: p.DOB,
                    PassportNo: p.PassportNo,
                    CountryCode: p.CountryCode === "IN" ? "IND" : p.CountryCode || "IND",
                    PassportCountry: p.PassportCountry === "IN" ? "IND" : p.PassportCountry || "IND",
                    PhoneNumber: p.PhoneNumber,
                    EmailId: p.EmailId,
                    AddressLine1: p.AddressLine1,
                    AddressLine2: p.AddressLine2 || "",
                    CityCode: p.CityCode,
                    MajorDestination: p.MajorDestination,
                    PinCode: p.PinCode,
                };
            })
        };

        console.log("Insurance Book Request:", JSON.stringify(requestBody, null, 2));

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
        console.error("Insurance Book Error:", error.response?.data || error.message);
        return res.status(500).json({
            success: false,
            message: "Failed to book insurance",
            error: error.response?.data || error.message,
        });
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

    console.log("GeneratePolicy Request Body:", JSON.stringify(requestBody, null, 2));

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
    console.error("GeneratePolicy Error:", error.response?.data || error.message);

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Failed to generate insurance policy",
      error: error.response?.data || error.message,
    });
  }
};

export const getInsuranceBookingDetail = async (req, res) => {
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

    console.log("GetBookingDetail Request Body:", JSON.stringify(requestBody, null, 2));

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
    console.error("GetBookingDetail Error:", error.response?.data || error.message);

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Failed to retrieve insurance booking details",
      error: error.response?.data || error.message,
    });
  }
};

 export const cancelInsurancePolicy = async (req, res) => {
   try {
     const { EndUserIp, TokenId, BookingId, Remarks } = req.body;
 
     // ✅ Validation
     const missing = [];
     if (!EndUserIp) missing.push("EndUserIp");
     if (!TokenId) missing.push("TokenId");
     if (!BookingId) missing.push("BookingId");
     if (!Remarks) missing.push("Remarks");
 
     if (missing.length) {
       return res.status(400).json({
         success: false,
         message: "Missing required fields",
         missingFields: missing
       });
     }
 
     // ✅ Build request body for TBO
     const requestBody = {
       EndUserIp,
       TokenId,
       BookingId: parseInt(BookingId, 10),
       RequestType: 3, // Refund
       Remarks
     };
 
     console.log("Cancel Insurance Policy Request:", requestBody);
 
     // ✅ Call TBO API
     const response = await axios.post(
       "https://InsuranceBE.tektravels.com/InsuranceService.svc/rest/SendChangeRequest",
       requestBody,
       { headers: { "Content-Type": "application/json" } }
     );
 
     console.log("Cancel Insurance Policy Response:", response.data);
 
     return res.status(200).json({
       success: true,
       data: response.data
     });
 
   } catch (error) {
     console.error("Cancel Insurance Policy Error:", error.response?.data || error.message);
 
     return res.status(error.response?.status || 500).json({
       success: false,
       message: "Failed to cancel insurance policy",
       error: error.response?.data || error.message
     });
   }
 };
 




