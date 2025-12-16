import express, { request } from "express";
import axios from "axios";
import AirportModel from "../Models/ApiModel/AirportModel.js";
import xlsx from "xlsx";
import { getTboToken } from "../services/tboAuthService.js";

// Authenticate API endpoint
export const authenticate = async (req, res) => {
  try {
    const { ClientId, UserName, Password, EndUserIp } = req.body;

    // ✅ Validation
    if (!ClientId || !UserName || !Password || !EndUserIp) {
      return res.status(400).json({
        success: false,
        message:
          "Missing mandatory fields: ClientId, UserName, Password, EndUserIp",
      });
    }

    // ✅ Build Request Body
    const requestBody = {
      ClientId,
      UserName,
      Password,
      EndUserIp,
    };

    // ✅ Call TBO Authenticate API
    const response = await axios.post(
      "http://Sharedapi.tektravels.com/SharedData.svc/rest/Authenticate",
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
      message: "Authentication successful",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in authenticate:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Authentication failed",
      error: error.response?.data || error.message,
    });
  }
};

export const searchFlights = async (req, res) => {
  try {
    console.log("flight search Request:", JSON.stringify(req.body, null, 2));
    const {
      EndUserIp,
      TokenId,
      AdultCount,
      ChildCount,
      InfantCount,
      DirectFlight = false,
      OneStopFlight = false,
      JourneyType,
      PreferredAirlines = [],
      Segments,
      Sources = [],
    } = req.body;

    if (
      !EndUserIp ||
      !TokenId ||
      !AdultCount ||
      ChildCount == null ||
      InfantCount == null ||
      !JourneyType ||
      !Segments
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Missing mandatory fields: EndUserIp, TokenId, AdultCount, ChildCount, InfantCount, JourneyType, Segments",
      });
    }

    const requestBody = {
      EndUserIp,
      TokenId,
      AdultCount: parseInt(AdultCount),
      ChildCount: parseInt(ChildCount),
      InfantCount: parseInt(InfantCount),
      DirectFlight,
      OneStopFlight, // ✅ fixed typo
      JourneyType,
      PreferredAirlines,
      Segments: Segments.map((seg) => ({
        Origin: seg.Origin,
        Destination: seg.Destination, // ✅ fixed
        FlightCabinClass: seg.FlightCabinClass,
        PreferredDepartureTime: seg.PreferredDepartureTime, // ✅ added
        PreferredArrivalTime: seg.PreferredArrivalTime,
      })),
      Sources,
    };

    console.log(
      "Sending to TBO flight search:",
      JSON.stringify(requestBody, null, 2)
    );

    const response = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Search",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Flights search successful",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in flight search:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Flight search failed",
      error: error.response?.data || error.message,
    });
  }
};

export const getFareRule = async (req, res) => {
  try {
    console.log("FareRule Request body:", JSON.stringify(req.body, null, 2));

    const { EndUserIp, TokenId, TraceId, ResultIndex } = req.body;

    //  validation
    if (!EndUserIp || !TokenId || !TraceId || ResultIndex == null) {
      return res.status(400).json({
        success: false,
        message:
          "Missing mandatory fields (EndUserIp, TokenId, TraceId, ResultIndex)",
      });
    }

    //  Build Request Body
    const requestBody = {
      EndUserIp,
      TokenId,
      TraceId,
      ResultIndex,
    };

    console.log(
      "Sending to TBO FareRule API:",
      JSON.stringify(requestBody, null, 2)
    );

    // API Call
    const response = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/FareRule",
      requestBody,
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Fare Rule fetched successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in getFareRule:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Failed to fetch fare rule",
      error: error.response?.data || error.message,
    });
  }
};

export const getFareQuote = async (req, res) => {
  try {
    console.log("FareQuote Request body:", JSON.stringify(req.body, null, 2));
    const { EndUserIp, TokenId, TraceId, ResultIndex } = req.body;

    // 🔹 Validation
    if (!EndUserIp || !TokenId || !TraceId || ResultIndex == null) {
      return res.status(400).json({
        success: false,
        message:
          "Missing mandatory fields (EndUserIp, TokenId, TraceId, ResultIndex)",
      });
    }

    // 🔹 Build Request Body
    const requestBody = {
      EndUserIp: EndUserIp.trim(), // in your logs it had extra space!
      TokenId,
      TraceId,
      ResultIndex,
    };

    console.log(
      "Sending to TBO FareQuote API:",
      JSON.stringify(requestBody, null, 2)
    );

    // 🔹 API Call
    const apiResponse = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/FareQuote",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );
    console.log("resp of farequote", apiResponse.data);

    return res.status(200).json({
      success: true,
      message: "Fare Rule fetched successfully",
      data: apiResponse.data,
    });
  } catch (error) {
    console.error(
      "Error in getFareRule:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch fare rule",
      error: error.response?.data || error.message,
    });
  }
};

export const fetchFareQuote = async ({ EndUserIp, TraceId, ResultIndex }) => {
  try {
    const TokenId = await getTboToken();
    if (!EndUserIp || !TokenId || !TraceId || ResultIndex == null) {
      throw new Error(
        "Missing mandatory fields (EndUserIp, TokenId, TraceId, ResultIndex)"
      );
    }

    const requestBody = {
      EndUserIp: EndUserIp.trim(),
      TokenId,
      TraceId,
      ResultIndex,
    };

    console.log(
      "Sending to TBO FareQuote API:",
      JSON.stringify(requestBody, null, 2)
    );

    const apiResponse = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/FareQuote",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );
    console.log("response of fligh farequote", apiResponse.data);
    return apiResponse.data;
  } catch (error) {
    console.error(
      "❌ Error at fetchFareQuote():",
      error.response?.data || error.message
    );

    // Create a normalized error with readable message
    const errorMessage =
      error.response?.data?.Error?.ErrorMessage ||
      error.response?.data?.message ||
      error.message ||
      "FareQuote API failed";

    throw new Error(errorMessage);
  }
};

export const getSSR = async (req, res) => {
  try {
    console.log("SSR Request body:", JSON.stringify(req.body, null, 2));
    const TokenId = await getTboToken();
    const { EndUserIp, TraceId, ResultIndex } = req.body;

    if (!EndUserIp || !TokenId || !TraceId || !ResultIndex) {
      return res.status(400).json({
        success: false,
        message:
          "Missing mandatory fields (EndUserIp, TokenId, TraceId, ResultIndex)",
      });
    }

    const requestBody = {
      EndUserIp: EndUserIp.trim(),
      TokenId,
      TraceId,
      ResultIndex,
    };

    console.log(
      "Sending to TBO SSR API:",
      JSON.stringify(requestBody, null, 2)
    );

    const apiResponse = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/SSR",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );
    console.log("resp of ssr", apiResponse.data);

    return res.status(200).json({
      success: true,
      message: "SSR fetched successfully",
      data: apiResponse.data,
    });
  } catch (error) {
    console.error("Error in getSSR:", error.response?.data || error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch SSR",
      error: error.response?.data || error.message,
    });
  }
};

//can remove this function
export const bookFlight = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    console.log("Book Request:", JSON.stringify(req.body, null, 2));

    const { EndUserIp, TraceId, ResultIndex, Passengers } = req.body;

    // Validate mandatory fields
    if (
      !EndUserIp ||
      !TokenId ||
      !TraceId ||
      !ResultIndex ||
      !Passengers ||
      !Passengers.length
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Missing mandatory fields: EndUserIp, TokenId, TraceId, ResultIndex, Passengers[]",
      });
    }

    // Build request body for TBO Book API
    const requestBody = {
      EndUserIp,
      TokenId,
      TraceId,
      ResultIndex,
      Passengers: Passengers.map((pax) => {
        const passengerData = {
          Title: pax.Title,
          FirstName: pax.FirstName,
          LastName: pax.LastName,
          PaxType: pax.PaxType,
          DateOfBirth: pax.DateOfBirth || null,
          Gender: pax.Gender,
          PassportNo: pax.PassportNo || null,
          PassportExpiry: pax.PassportExpiry || null,
          PassportIssueDate: pax.PassportIssueDate || null,
          AddressLine1: pax.AddressLine1,
          AddressLine2: pax.AddressLine2 || "",
          City: pax.City,
          CountryCode: pax.CountryCode,
          CountryName: pax.CountryName || null,
          ContactNo: pax.ContactNo,
          Email: pax.Email,
          IsLeadPax: pax.IsLeadPax,
          Nationality: pax.Nationality,
          CellCountryCode: pax.CellCountryCode || null,
          Fare: pax.Fare
            ? {
                BaseFare: pax.Fare.BaseFare || 0,
                Tax: pax.Fare.Tax || 0,
                TransactionFee: pax.Fare.TransactionFee || 0,
                YQTax: pax.Fare.YQTax || 0,
                AdditionalTxnFeeOfrd: pax.Fare.AdditionalTxnFeeOfrd || 0,
                AdditionalTxnFeePub: pax.Fare.AdditionalTxnFeePub || 0,
                AirTransFee: pax.Fare.AirTransFee || 0,
              }
            : {},
          GSTCompanyAddress: pax.GSTCompanyAddress || "",
          GSTCompanyContactNumber: pax.GSTCompanyContactNumber || "",
          GSTCompanyName: pax.GSTCompanyName || "",
          GSTNumber: pax.GSTNumber || "",
          GSTCompanyEmail: pax.GSTCompanyEmail || "",
        };

        // ✅ Only include Meal if valid
        if (pax.Meal && pax.Meal.Code && pax.Meal.Description) {
          passengerData.Meal = pax.Meal;
        }

        // ✅ Only include Seat if valid
        if (pax.Seat && pax.Seat.Code && pax.Seat.Description) {
          passengerData.Seat = pax.Seat;
        }

        return passengerData;
      }),
    };

    console.log(
      "Sending to TBO Book API:",
      JSON.stringify(requestBody, null, 2)
    );

    // Call TBO Book API
    const response = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Book",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Flight booked successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in bookFlight:",
      error.response?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Flight booking failed",
      error: error.response?.data || error.message,
    });
  }
};

export const callTBOFlightBookAPI = async (body) => {
  try {
    const TokenId = await getTboToken();

    const { EndUserIp, TraceId, ResultIndex, Passengers } = body;
    console.log("body in book flighth api", body);
    console.log(
      "passengers before bookflightapi",
      JSON.stringify(Passengers, null, 2)
    );
    // 🔹 Validation
    if (!EndUserIp || !TraceId || !ResultIndex || !Passengers?.length) {
      throw new Error("Missing mandatory fields in request body");
    }

    // 🔹 Build TBO request body
    const requestBody = {
      EndUserIp,
      TokenId,
      TraceId,
      ResultIndex,
      Passengers: Passengers.map((p) => ({
        Title: p.Title,
        FirstName: p.FirstName,
        LastName: p.LastName,
        Gender: p.Gender,
        PaxType: p.PaxType,
        DateOfBirth: p.DateOfBirth || null,
        ContactNo: p.ContactNo,
        CountryCode: p.CountryCode,
        CellCountryCode: p.CellCountryCode,
        Email: p.Email,
        IsLeadPax: p.IsLeadPax,
        Nationality: p.Nationality,
        PassportNo: p.PassportNo,
        PassportExpiry: p.PassportExpiry,
        AddressLine1: p.AddressLine1,
        Fare: p.Fare || {},
        ...(p.Meal?.Code && { Meal: p.Meal }),
        ...(p.Seat?.Code && { Seat: p.Seat }),
      })),
    };

    console.log(
      "➡️ Sending TBO Flight Book Request:",
      JSON.stringify(requestBody, null, 2)
    );

    // 🔹 Call TBO API
    const response = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Book",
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
    console.log("tbo book api respones", response.data);
    return response.data; // success return
  } catch (error) {
    console.error(
      "❌ TBO Flight Book API Error:",
      error?.response?.data || error.message
    );

    // 🔹 Normalize error message for logging + DB storage
    let errorMessage =
      error?.response?.data?.Error?.ErrorMessage ||
      error?.response?.data?.message ||
      error.message ||
      "TBO Book API failed";

    // 🔹 If HTML error returned → extract clean text
    if (typeof errorMessage === "string" && errorMessage.includes("<")) {
      const match = errorMessage.match(/The exception message is '([^']+)'/);
      errorMessage = match ? match[1] : "Vendor returned HTML error";
    }

    throw new Error(errorMessage);
  }
};

//we can remove this function
export const ticketFlight = async (req, res) => {
  try {
    console.log("Ticket Request body:", JSON.stringify(req.body, null, 2));

    const {
      EndUserIp,
      TokenId,
      TraceId,
      IsLCC, // boolean: true for LCC, false for Non-LCC
      ResultIndex, // LCC
      Passengers, // LCC
      PNR, // Non-LCC
      BookingId, // Non-LCC
      Passport, // Non-LCC (optional)
      IsPriceChangeAccepted = false,
    } = req.body;

    if (!EndUserIp || !TokenId || !TraceId) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields: EndUserIp, TokenId, TraceId",
      });
    }

    let requestBody = {
      EndUserIp,
      TokenId,
      TraceId,
      IsPriceChangeAccepted,
    };

    if (Boolean(IsLCC)) {
      // ticket request for LCC
      if (!ResultIndex || !Passengers || !Passengers.length) {
        return res.status(400).json({
          success: false,
          message:
            "Missing mandatory fields for LCC: ResultIndex, Passengers[]",
        });
      }

      requestBody.ResultIndex = ResultIndex;
      requestBody.Passengers = Passengers.map((pax) => ({
        Title: pax.Title,
        FirstName: pax.FirstName,
        LastName: pax.LastName,
        PaxType: pax.PaxType,
        DateOfBirth: pax.DateOfBirth || null,
        Gender: pax.Gender,
        PassportNo: pax.PassportNo || null,
        PassportExpiry: pax.PassportExpiry || null,
        AddressLine1: pax.AddressLine1,
        AddressLine2: pax.AddressLine2 || "",
        City: pax.City,
        CountryCode: pax.CountryCode,
        CountryName: pax.CountryName,
        ContactNo: pax.ContactNo,
        Email: pax.Email,
        IsLeadPax: pax.IsLeadPax,
        FFAirlineCode: pax.FFAirlineCode || null,
        FFNumber: pax.FFNumber || null,
        GSTCompanyAddress: pax.GSTCompanyAddress || null,
        GSTCompanyContactNumber: pax.GSTCompanyContactNumber || null,
        GSTCompanyName: pax.GSTCompanyName || null,
        GSTNumber: pax.GSTNumber || null,
        GSTCompanyEmail: pax.GSTCompanyEmail || null,
        Fare: {
          BaseFare: pax.Fare?.BaseFare || 0,
          Tax: pax.Fare?.Tax || 0,
          TransactionFee: pax.Fare?.TransactionFee || 0,
          YQTax: pax.Fare?.YQTax || 0,
          AdditionalTxnFeeOfrd: pax.Fare?.AdditionalTxnFeeOfrd || 0,
          AdditionalTxnFeePub: pax.Fare?.AdditionalTxnFeePub || 0,
          AirTransFee: pax.Fare?.AirTransFee || 0,
        },
        Baggage: pax.Baggage || [],
        MealDynamic: pax.MealDynamic || [],
      }));
    } else {
      // Ticket request for Non-LCC
      if (!PNR || !BookingId) {
        return res.status(400).json({
          success: false,
          message: "Missin mandatory fields for Non-LCC: PNR, BookingId",
        });
      }

      requestBody.PNR = PNR;
      requestBody.BookingId = BookingId;
      requestBody.Passport = Passport || [];
    }

    console.log(
      "Sending to TBO Ticket Api:",
      JSON.stringify(requestBody, null, 2)
    );

    const response = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Ticket",
      requestBody,
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    return res.status(200).json({
      success: true,
      message: "Ticket generated successfully",
      data: response.data,
    });
  } catch (error) {
    console.error(
      "Error in ticketFlightL:",
      error.resposne?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Ticket generation failed",
      error: error.resposne?.data || error.message,
    });
  }
};

export const callTBOFlightTicketAPI = async (payload) => {
  try {
    const TokenId = await getTboToken();
    console.log("TBO Ticket API Payload:", JSON.stringify(payload, null, 2));

    const {
      EndUserIp,
      TraceId,
      IsLCC,
      ResultIndex,
      Passengers,
      PNR,
      BookingId,
      Passport,
      IsPriceChangeAccepted = false,
    } = payload;

    if (!EndUserIp || !TokenId || !TraceId) {
      throw new Error("Missing mandatory: EndUserIp, TokenId, TraceId");
    }

    let requestBody = {
      EndUserIp,
      TokenId,
      TraceId,
      IsPriceChangeAccepted,
      PNR,
      BookingId,
    };
    // Call TBO Ticket API

    const response = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/Ticket",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    console.log("Ticket API Response:", JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error(
      "❌ TBO Ticket API Error:",
      error.response?.data || error.message
    );

    throw new Error(
      error.response?.data?.Error?.ErrorMessage ||
        error.message ||
        "Ticket API failed"
    );
  }
};

export const getBookingDetails = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    console.log(
      "GetBookingDetails Request body:",
      JSON.stringify(req.body, null, 2)
    );

    const { EndUserIp, BookingId, PNR, FirstName, LastName, TraceId } =
      req.body;

    // Validation
    if (!EndUserIp || !TokenId) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields: EndUsrerIp, TokenId",
      });
    }
    // Determine which lookup method user wants and validate accordingly
    // Allowed cases (per docs):
    // 1) BookingId
    // 2) BookingId + PNR (allowed - just passes both)
    // 3) PNR + FirstName or LastName (or both)
    // 4) TraceId
    const hasBookingId =
      BookingId != null && BookingId !== "" && !Number.isNaN(Number(BookingId));
    const hasPNR = PNR && String(PNR).trim() !== "";
    const hasName =
      (FirstName && String(FirstName).trim() !== "") ||
      (LastName && String(LastName).trim() !== "");
    const hasTraceId = TraceId && String(TraceId).trim() !== "";

    if (!hasBookingId && !hasPNR && !hasTraceId) {
      return res.satsus(400).json({
        success: false,
        message:
          "One of BookingId, PNR (with firstName/LastName), or TraceId is required",
      });
    }

    //  Build the request body to send to TeKTravels
    const requestBody = {
      EndUserIp,
      TokenId,
      // TekTravels expects BookingId (integer) - if not provided, pass 0 (docs say if 0 use TraceId/PNR)
      BookingId: hasBookingId ? Number(BookingId) : 0,
    };

    // Add optional fields depending on provided data
    if (hasPNR) requestBody.PNR = String(PNR).trim();
    if (FirstName) requestBody.FirstName = String(FirstName).trim();
    if (LastName) requestBody.LastName = String(LastName).trim();
    if (hasTraceId) requestBody.TraceId = String(TraceId).trim();

    console.log(
      "Sending to TBO GetBookingDetails:",
      JSON.stringify(requestBody, null, 2)
    );

    // call TekTravels GetBookingDetails endpoint

    const resposne = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/GetBookingDetails",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000,
      }
    );
    // Success resposne
    return res.status(200).json({
      success: true,
      message: "Booking details fetched successfully",
      data: resposne.data,
    });
  } catch (error) {
    // log helpful error info
    console.error(
      "Error in getBookingDetails:",
      error.response?.data || error.message
    );

    // return structurd error response
    return res.status(500).json({
      success: false,
      message: "Failed to fecth booking details",
      error: error.resposne?.data || error.message,
    });
  }
};

export const releasePNR = async (req, res) => {
  try {
    const TokenId = await getTboToken();

    const BookingId = req.body.BookingId;
    const Source = req.body.Source;
    const EndUserIp = req.clientIp || req.body.EndUserIp;

    // Validate mandatory fields
    if (!TokenId || !BookingId || !Source || !EndUserIp) {
      return res.status(400).json({
        success: false,
        message:
          "Missing required fields: TokenId, BookingId, Source, EndUserIp",
      });
    }

    const response = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/ReleasePNRRequest",
      {
        TokenId,
        BookingId,
        Source: Number(Source), // ensure numeric
        EndUserIp,
      },
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    return res.json({
      success: true,
      message: "Flight cancel request processed successfully.",
      data: response.data,
    });
  } catch (error) {
    console.error("Release PNR Error:", error.response?.data || error.message);
    return res.status(400).json({
      success: false,
      message: "Failed to release PNR",
      error: error.response?.data || error.message,
    });
  }
};

export const sendChangeRequest = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    console.log("SendChangeRequest body:", JSON.stringify(req.body, null, 2));

    const {
      EndUserIp,

      BookingId,
      RequestType,
      CancellationType,
      Remarks,
      Sectors,
      TicketId,
    } = req.body;

    // Validate mandatory fields
    const missing = [];
    if (!EndUserIp) missing.push("EndUserIp");
    if (!TokenId) missing.push("TokenId");
    if (BookingId == null) missing.push("BookingId");
    if (RequestType == null) missing.push("RequestType");
    if (CancellationType == null) missing.push("CancellationType");
    if (!Remarks) missing.push("Remarks");

    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields",
        missingFields: missing,
      });
    }

    // Build request body
    const requestBody = {
      EndUserIp,
      TokenId,
      BookingId: parseInt(BookingId, 10),
      RequestType: parseInt(RequestType, 10),
      CancellationType: parseInt(CancellationType, 10),
      Remarks,
    };

    // Apply TBO rules for Full vs Partial cancellation
    if (RequestType === 1) {
      // FullCancellation
      // TBO does NOT accept TicketId/Sectors for full cancellation
      if (TicketId || (Sectors && Sectors.length > 0)) {
        console.warn(
          "TBO Rule: Removing TicketId/Sectors for FullCancellation"
        );
      }
    } else if (RequestType === 2) {
      // PartialCancellation
      // TBO requires TicketId or Sectors
      if (!TicketId && (!Sectors || Sectors.length === 0)) {
        return res.status(400).json({
          success: false,
          message: "PartialCancellation requires TicketId or Sectors array",
        });
      }

      // Format TicketId or Sectors correctly
      if (TicketId)
        requestBody.TicketId = Array.isArray(TicketId)
          ? TicketId.join(",")
          : String(TicketId);
      if (Sectors && Array.isArray(Sectors)) {
        requestBody.Sectors = Sectors.map((s) => ({
          Origin: s.Origin,
          Destination: s.Destination,
          TicketId: Array.isArray(s.TicketId)
            ? s.TicketId.join(",")
            : String(s.TicketId),
        }));
      }
    }

    console.log(
      "Sending to TBO SendChangeRequest:",
      JSON.stringify(requestBody, null, 2)
    );

    // Call TBO API
    const tboResponse = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/SendChangeRequest",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    return res.status(200).json({
      success: true,
      message: "Change request sent successfully",
      data: tboResponse.data,
    });
  } catch (error) {
    console.error(
      "Error in sendChangeRequest:",
      error.response?.data || error.message
    );

    return res.status(error.response?.status || 500).json({
      success: false,
      message: "Failed to send change request",
      error: error.response?.data || error.message,
    });
  }
};

export const getChangeRequestStatus = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    const { EndUserIp, ChangeRequestId } = req.body;

    // validation
    if (!EndUserIp || !TokenId || !ChangeRequestId) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // API Call
    const resposne = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/GetChangeRequestStatus",
      {
        EndUserIp,
        TokenId,
        ChangeRequestId,
      },
      {
        headers: { "Content-Type": "application/json" },
      }
    );
    console.log("flight change request status", resposne.data);

    return res.json({
      success: true,
      message: "Fetched change request status",
      data: resposne.data,
    });
  } catch (error) {
    console.error(
      "GetChangeRequestStatus Error:",
      error.resposne?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Failed to get change request status",
      error: error.resposne?.data || error.message,
    });
  }
};

export const getCancellationCharges = async (req, res) => {
  try {
    const TokenId = await getTboToken();
    const { EndUserIp, RequestType, BookingId, BookingMode } = req.body;

    // validation
    if (!EndUserIp || !TokenId || !RequestType || !BookingId) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
      });
    }

    // API call TekTravels GETCancellationCharges
    const resposne = await axios.post(
      "http://api.tektravels.com/BookingEngineService_Air/AirService.svc/rest/GetCancellationCharges",
      {
        EndUserIp,
        TokenId,
        RequestType,
        BookingId,
        BookingIdMode: BookingMode || 5, // default API = 5
      },
      {
        headers: { "Content-Type": "application/json" },
      }
    );

    return res.json({
      success: true,
      message: "Cancellation charges fetched successfully",
      data: resposne.data,
    });
  } catch (error) {
    console.error(
      "GetCancellationCharges Error:",
      error.resposne?.data || error.message
    );
    return res.status(500).json({
      success: false,
      message: "Failed to get cancellation charges",
      error: error.response?.data || error.message,
    });
  }
};

//new

export const uploadAirports = async (req, res) => {
  try {
    const filePath = req.file.path;

    // Read Excel file
    const workbook = xlsx.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheetData = xlsx.utils.sheet_to_json(workbook.Sheets[sheetName]);

    // Insert into DB
    const records = sheetData.map((row) => ({
      airport_name: row["AIRPORTNAME"],
      airport_code: row["AIRPORTCODE"],
      city_name: row["CITYNAME"],
      city_code: row["CITYCODE"],
      country_code: row["COUNTRYCODE"],
      country_name: row["COUNTRYNAME"],
    }));

    await AirportModel.bulkCreate(records);

    res.status(200).json({ message: "Airports inserted successfully!" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Error uploading airports" });
  }
};

export const getIndianAirports = async (req, res) => {
  try {
    const airports = await AirportModel.findAll({
      where: { country_name: "India" },
      attributes: [
        "airport_name",
        "airport_code",
        "city_name",
        "city_code",
        "country_code",
        "country_name",
      ],
    });

    res.status(200).json({
      status: true,
      message: "Indian airports fetched successfully",
      total: airports.length,
      data: airports,
    });
  } catch (error) {
    console.error("Error fetching Indian airports:", error);
    res.status(500).json({
      status: false,
      message: "Server error",
      error: error.message,
    });
  }
};
