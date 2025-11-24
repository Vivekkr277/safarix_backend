import express, { request } from "express";
import axios from "axios";
import { stat } from "fs";

export const authenticateTBO = async (req, res) => {
  try {
    // Extract or define credentials
    const {
      ClientId = "ApiIntegrationNew",
      UserName = "SAFARIX",
      Password = "SAFARIX@123",
      EndUserIp = req.ip || "136.185.39.225",
    } = req.body;

    // Validate mandatory fields
    if (!ClientId || !UserName || !Password || !EndUserIp) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields in request body",
      });
    }

    // Build request body
    const requestBody = {
      ClientId,
      UserName,
      Password,
      EndUserIp,
    };

    console.log("🔹 Sending Authenticate Request:", requestBody);

    // Call TekTravel Authenticate API
    const response = await axios.post(
      "http://sharedapi.tektravels.com/SharedData.svc/rest/Authenticate",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const data = response.data;

    // Handle response
    if (data?.Status === 1 && data?.TokenId) {
      console.log("✅ Authentication successful. Token:", data.TokenId);

      // Optionally, you can save it in a session, cache, or DB for reuse
      // e.g. req.session.tokenId = data.TokenId;

      return res.status(200).json({
        success: true,
        message: "Authentication successful",
        tokenId: data.TokenId,
        member: data.Member,
        status: data.Status,
      });
    } else {
      console.warn("⚠️ Authentication failed:", data);
      return res.status(400).json({
        success: false,
        message: "Authentication failed",
        response: data,
      });
    }
  } catch (error) {
    console.error(
      "❌ Error in authenticateTBO:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Authentication request failed",
      error: error.response?.data || error.message,
    });
  }
};

export const getAgencyBalance = async (req, res) => {
  try {
    console.log(" getAgencyBalance called with body:", JSON.stringify(req.body, null, 2));

    const {
      ClientId = "ApiIntegrationNew",
      TokenAgencyId,
      TokenMemberId,
      EndUserIp = req.ip || "136.185.39.225",
      TokenId
    } = req.body;

    // validate required fields
    if (!ClientId || !TokenAgencyId || !TokenMemberId || !EndUserIp || !TokenId) {
      return res.status(400).json({
        success: false,
        message:
          "Missing mandatory fields: ClientId, TokenAgencyId, TokenMemberId, EndUserIp, TokenId",
      });
    }

    // Build request body
    const requestBody = {
      ClientId,
      TokenAgencyId,
      TokenMemberId,
      EndUserIp,
      TokenId,
    };

    console.log("➡️ Sending to TBO GetAgencyBalance:", requestBody);

    // call TekTravel API
    const resposne = await axios.post(
      "http://sharedapi.tektravels.com/SharedData.svc/rest/GetAgencyBalance",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json",
        },
      } 
    )
    const data = resposne.data;
    console.log(" TBO Response:", data);

    // Handle success/failure
    if (data?.Status === 1) {
      return res.status(200).json({
        success: true,
        message: "Agency balance fetched successfully",
        data,
      });
    } else {
      return res.status(400).json({
        success: false,
        message: "Failed to fetch agency balance",
        resposne: data,
      });
    }
} catch (error) {
  console.error(
    "Error in getAgencyBalance:",
    error.response?.data || error.message
  );

  return res.status(500).json({
    success: false,
    message: "Internal occured while fetching agency balance",
    error: error.response?.data || error.message,
  });
}
};

export const getBusCityList = async (req, res) => {
  try {
    console.log("getBusCityList called with body:", JSON.stringify(req.body, null, 2));

    const {
      TokenId,
      IpAddress = req.ip || "136.185.39.225",
      ClientId = "ApiIntegrationNew",
    } = req.body;

    // Validation 
    if (!TokenId || !IpAddress || !ClientId) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields: TokeId, IpAddress, ClientId",
      });
    }

    // Build request body
    const requestBody = {
      TokenId,
      IpAddress,
      ClientId,
    };

    console.log("Sending to TBO GetBusCityList:",requestBody);

    //  call TBO API
    const resposne = await axios.post(
      "https://Sharedapi.tektravels.com/StaticData.svc/rest/GetBusCityList",
      requestBody,
      {   
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const data = resposne.data;
    console.log("TBO Response:", data);

    // handle failed
    return res.status(200).json({
      success: false,
      message: "Failed to fetch bus city list",
      error: data?.Error || {},
      resposnse: data,
    });
  } catch (error) {
    console.error("Error in getBusCityList:", error.response?.data || error.message);

    return res.status(500).json({
      success: false,
      message: "Internal error occured while fetching bus city list",
      error: error.resposne?.data || error.message,
    });
  }
  }


//   export const busSearch = async (req, res) => {

//     try {
//       console.log("busSearch called with body:", JSON.stringify(req.body, null, 2));

//       const {
//         TokenId,
//         EndUserIp,
//         DateOfJourney,
//         OriginId,
//         DestinationId,  
//         PreferredCurrency
//       } = req.body;

//       // validation
//       const missingFields = [];
//       if (!TokenId) missingFields.push("TokenId");
//       if (!EndUserIp) missingFields.push("EndUserIp");
//       if (!DateOfJourney) missingFields.push("DateOfJourney");
//       if (!OriginIdriginId) missingFields.push("OriginId");
//       if (!DestinationId) missingFields.push("DestinationId");  

//       if (missingFields.length > 0) {
//         return res.status(400).json({
//           success: false,
//           message: `Missing required fields: ${missingFields.join(",")}`
//         });
//       }

//       // Build request body for TBO
//       const requestBody = {
//         TokenId,
//         EndUserIp,
//         DateOfJourney,
//         OriginId,
//         DestinationId,
//         PreferredCurrency: PreferredCurrency || "INR"
//     };

//     console.log("Sending Bus Search Request to TBO:", requestBody);

//     // Api call to tektravels 
//     const response = await axios.post(
//       "https://BusBE.tektravels.com/Busservice.svc/rest/Search",
//       requestBody,
//       { 
//         headers: {
//           "Content-Type": "application/json"
//         },
//         timeout: 30000
//       }
//     );

//     return res.status(200).json({
//       success: true,
//       message: "Bus search results fetched successfully",
//       data: response.data
//     });

//   } catch (error) {
//     console.error("Error in busSearch:", error.response?.data || error.message);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch bus search results",
//       error: error.response?.data || error.message,
//     });
//   }
// };


export const busSearch = async (req, res) => {
  try {
    console.log("busSearch called with body:", JSON.stringify(req.body, null, 2));

    const {
      TokenId,
      EndUserIp,
      DateOfJourney,
      OriginId,
      DestinationId,
      PreferredCurrency
    } = req.body;

    // ✅ Validate required fields
    const missingFields = [];
    if (!TokenId) missingFields.push("TokenId");
    if (!EndUserIp) missingFields.push("EndUserIp");
    if (!DateOfJourney) missingFields.push("DateOfJourney");
    if (!OriginId) missingFields.push("OriginId");
    if (!DestinationId) missingFields.push("DestinationId");

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`
      });
    }

    // ✅ Build request body for TBO API
    const requestBody = {
      TokenId,
      EndUserIp,
      DateOfJourney,
      OriginId,
      DestinationId,
      PreferredCurrency: PreferredCurrency || "INR"
    };

    console.log("Sending Bus Search Request to TBO:", requestBody);

    // ✅ API call to TekTravels
    const response = await axios.post(
      "https://BusBE.tektravels.com/Busservice.svc/rest/Search",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json"
        },
        timeout: 30000
      }
    );

    // ✅ Respond with API result
    return res.status(200).json({
      success: true,
      message: "Bus search results fetched successfully",
      data: response.data
    });

  } catch (error) {
    console.error("Error in busSearch:", error.response?.data || error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch bus search results",
      error: error.response?.data || error.message
    });
  }
};


export const getBusSeatLayout = async (req, res) => {
  try {
    const { TokenId, TraceId, ResultIndex } = req.body;

    if (!TokenId || !TraceId || !ResultIndex) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields in request body",
      });
    }

    const requestBody = {
      EndUserIp: "192.168.1.1", // replace with your user's real IP if available
      TokenId,
      TraceId,
      ResultIndex,
    };

    const response = await axios.post(
      "https://BusBE.tektravels.com/Busservice.svc/rest/GetBusSeatLayOut",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    const data = response.data;
    const result = data?.GetBusSeatLayOutResult;

    // ✅ Check if the external API responded successfully
    if (
      result &&
      result.ResponseStatus === 1 &&
      result.Error?.ErrorCode === 0
    ) {
      return res.status(200).json({
        success: true,
        message: "Seat layout fetched successfully",
        data: result,
      });
    } else {
      //  API responded but with an error status
      return res.status(500).json({
        success: false,
        message:
          result?.Error?.ErrorMessage || "Failed to fetch seat layout",
        errorCode: result?.Error?.ErrorCode || null,
        data: result || null,
      });
    }
  } catch (error) {
    console.error("Bus Seat Layout Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch seat layout",
      error: error.message,
    });
  }
};

  export const busBoardingPoints = async (req, res) => {
  try {
    const { TokenId, TraceId, ResultIndex } = req.body;

    // ✅ Validate required fields
    if (!TokenId || !TraceId || !ResultIndex) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields in request body",
      });
    }

    // ✅ Build request body for TBO API
    const requestBody = {
      EndUserIp: "192.168.1.1", // Replace with actual user IP if available
      TokenId,
      TraceId,
      ResultIndex,
    };

    console.log("Sending Bus Boarding Points Request:", requestBody);

    // ✅ Call TekTravels API
    const response = await axios.post(
      "https://BusBE.tektravels.com/Busservice.svc/rest/GetBoardingPointDetails",
      requestBody,
      { headers: { "Content-Type": "application/json" } }
    );

    const result = response.data?.GetBusRouteDetailResult;

    // ✅ Check TekTravels API response
    if (result && result.ResponseStatus === 1 && result.Error?.ErrorCode === 0) {
      return res.status(200).json({
        success: true,
        message: "Boarding and dropping points fetched successfully",
        data: result,
      });
    } else {
      // ❌ API returned an error
      return res.status(500).json({
        success: false,
        message: result?.Error?.ErrorMessage || "Failed to fetch boarding points",
        errorCode: result?.Error?.ErrorCode || null,
        data: result || null,
      });
    }
  } catch (error) {
    console.error("❌ Error in busBoardingPoints:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch boarding points",
      error: error.message,
    });
  }
};

export const busBlock = async (req, res) => {
  try {
    console.log("🚌 [Bus Block API] Request Body:", JSON.stringify(req.body, null, 2));

    const {
      TokenId,
      TraceId,
      ResultIndex,
      BoardingPointId,
      DroppingPointId,
      Passenger,
    } = req.body;

    // ✅ 1. Validate mandatory fields
    const missingFields = [];
    if (!TokenId) missingFields.push("TokenId");
    if (!TraceId) missingFields.push("TraceId");
    if (!ResultIndex && ResultIndex !== 0) missingFields.push("ResultIndex");
    if (!BoardingPointId) missingFields.push("BoardingPointId");
    if (!DroppingPointId) missingFields.push("DroppingPointId");
    if (!Passenger || !Array.isArray(Passenger) || Passenger.length === 0)
      missingFields.push("Passenger[]");

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Missing required fields: ${missingFields.join(", ")}`,
      });
    }

    // ✅ 2. Normalize Passenger seat data
    Passenger.forEach((p) => {
      if (p.Seat && Array.isArray(p.Seat)) {
        p.Seat = p.Seat.map((s) => ({
          SeatId: s.SeatId || s.SeatIndex, // Auto-map to correct field
        }));
      }
    });

    // ✅ 3. Prepare request body for TekTravels
    const requestBody = {
      EndUserIp: req.ip || "192.168.1.1",
      TokenId,
      TraceId,
      ResultIndex,
      BoardingPointId,
      DroppingPointId,
      Passenger,
    };

    console.log("📤 Sending Request to TekTravels /Block:", JSON.stringify(requestBody, null, 2));

    // ✅ 4. Make API call to TekTravels
    const { data } = await axios.post(
      "https://BusBE.tektravels.com/Busservice.svc/rest/Block",
      requestBody,
      {
        headers: { "Content-Type": "application/json" },
        timeout: 30000,
      }
    );

    console.log("✅ [TBO Raw Response]:", JSON.stringify(data, null, 2));

    // ✅ 5. Handle TekTravels response
    const result = data?.BlockBusResult || data?.BlockResult || null;

    if (!result) {
      return res.status(500).json({
        success: false,
        message: "Invalid response from TekTravels API",
        data,
      });
    }

    // ✅ 6. Success case
    if (result.ResponseStatus === 1 && (result.Error?.ErrorCode ?? 0) === 0) {
      return res.status(200).json({
        success: true,
        message: "Bus blocked successfully (tentative booking confirmed).",
        data: result,
      });
    }

    // ✅ 7. Validation / Known Error
    if (result.ResponseStatus === 3 || (result.Error?.ErrorCode && result.Error?.ErrorCode !== 0)) {
      return res.status(400).json({
        success: false,
        message: result.Error?.ErrorMessage || "Validation error from TekTravels",
        errorCode: result.Error?.ErrorCode,
        hint: "Ensure BoardingPointId, DroppingPointId, and SeatId are correct from /bus-seat-layout and /bus-boarding-points response.",
        data: result,
      });
    }

    // ✅ 8. Generic failure
    return res.status(500).json({
      success: false,
      message: "Failed to block bus seats",
      data: result,
    });
  } catch (error) {
    console.error("❌ [Bus Block Error]:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to block bus seats",
      error: error.response?.data || error.message,
    });
  }
};

export const busBook = async (req, res) => {
  try {
    const {
      EndUserIp,
      TokenId,
      TraceId,
      ResultIndex,
      BoardingPointId,
      DroppingPointId,
      Passenger
    } = req.body;

    // Validation
    if (!EndUserIp || !TokenId || !TraceId || !ResultIndex || !Passenger) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields. Please provide all mandatory parameters."
      });
    }

    // TekTravels API endpoint
    const url = "https://BusBE.tektravels.com/Busservice.svc/rest/Book";

    // API Request
    const response = await axios.post(url, {
      EndUserIp,
      TokenId,
      TraceId,
      ResultIndex,
      BoardingPointId,
      DroppingPointId,
      Passenger
    });

    return res.status(200).json({
      success: true,
      message: "Bus booking response received successfully.",
      data: response.data
    });
  } catch (error) {
    console.error("Book API Error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to confirm bus booking.",
      error: error.response?.data || error.message
    });
  }
};

export const getBookingDetail = async (req, res) => {
  try {
    const { EndUserIp, TokenId, TraceId, BusId, IsBaseCurrencyRequired } = req.body;

    //  check mandatory fields
    if (!EndUserIp || !TokenId || !TraceId || !BusId) {
      return res.status(400).json({
        status: "error",
        message: "Missing required fields: EndUserIp, TokenId, TraceId, BusId",
      });
    }

    const url = "https://BusBE.tektravels.com/Busservice.svc/rest/GetBookingDetail";

    const payload = {
      EndUserIp,
      TokenId,
      TraceId,
      BusId,
      IsBaseCurrencyRequired: IsBaseCurrencyRequired || false,
    };

    // Make Api request
    const resposne = await axios.post(url, payload, {
      headers: { "Content-Type": "application/json" },
    });

    return res.status(200).json({
      success: true,
      data: resposne.data,
    });

  } catch (error) {
    console.error("Error fetching booking detail:", error.message);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch booking details",
      error: error.message,
    });
  }
};




export const sendChangeRequest = async (req, res) => {
  try {
    const {
      EndUserIp = process.env.DEFAULT_ENDUSER_IP,
      TokenId,
      BusId,
      RequestType,
      Remarks
    } = req.body;

    // ✅ Validate required fields
    const missing = [];
    if (!EndUserIp) missing.push("EndUserIp");
    if (!TokenId) missing.push("TokenId");
    if (!BusId) missing.push("BusId");
    if (!RequestType) missing.push("RequestType");
    if (!Remarks) missing.push("Remarks");

    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        missing
      });
    }

    // ✅ Build request payload
    const payload = {
      EndUserIp,
      TokenId,
      BusId,
      RequestType,
      Remarks
    };

    // ✅ Define URL (from env or fallback)
    const url =
      process.env.TBO_SEND_CHANGE_REQUEST_URL ||
      "https://BusBE.tektravels.com/Busservice.svc/rest/SendChangeRequest";

    // ✅ Send POST request to TBO API
    const tboResponse = await axios.post(url, payload, {
      headers: { "Content-Type": "application/json" },
      timeout: 20000
    });

    const data = tboResponse.data?.SendChangeRequestResult || tboResponse.data || {};

    // ✅ Normalize & simplify response
    const normalized = {
      success: true,
      traceId: data.TraceId || null,
      responseStatus: data.ResponseStatus || null,
      changeRequestId: data.ChangeRequestId || null,
      creditNoteNo: data.CreditNoteNo || null,
      changeRequestStatus: data.ChangeRequestStatus || null,
      refundedAmount: data.RefundedAmount || null,
      cancellationCharge: data.CancellationCharge || null,
      totalPrice: data.TotalPrice || null,
      totalServiceCharge: data.TotalServiceCharge || null,
      gst: data.GST || null,
      busCRInfo: data.BusCRInfo || [],
      error: data.Error || {},
      rawResponse: data
    };

    return res.status(200).json(normalized);
  } catch (err) {
    console.error("❌ Error in sendChangeRequest:", err?.response?.data || err.message);

    if (err?.response?.data) {
      return res.status(err.response.status || 502).json({
        success: false,
        message: "TBO API error",
        details: err.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error while calling SendChangeRequest",
      error: err.message
    });
  }
};





export const getChangeRequestStatus = async (req, res) => {
  try {
    const {
      EndUserIp = process.env.DEFAULT_ENDUSER_IP,
      TraceId,
      TokenId,
      ClientId,
      ChangeRequestId
    } = req.body;

    const missing = [];
    if (!EndUserIp) missing.push("EndUserIp");
    if (!TraceId) missing.push("TraceId");
    if (!TokenId) missing.push("TokenId");
    if (!ClientId) missing.push("ClientId");
    if (!ChangeRequestId || !Array.isArray(ChangeRequestId) || ChangeRequestId.length === 0)
      missing.push("ChangeRequestId");

    if (missing.length) {
      return res.status(400).json({ success: false, message: "Missing required fields", missing });
    }

    const payload = { EndUserIp, TraceId, TokenId, ClientId, ChangeRequestId };

    const url =
      process.env.TBO_GET_CHANGE_STATUS_URL ||
      "https://BusBE.tektravels.com/Busservice.svc/rest/GetChangeRequestStatus";

    const response = await axios.post(url, payload, {
      headers: { "Content-Type": "application/json" },
      timeout: 20000
    });

    const result = response.data?.GetChangeRequestStatusResult;

    if (!result) {
      return res.status(500).json({
        success: false,
        message: "Invalid response structure from TBO",
        rawResponse: response.data
      });
    }

    const formatted = {
      success: true,
      traceId: result.TraceId,
      responseStatus: result.ResponseStatus,
      error: result.Error || {},
      busCRInfo:
        result.BusCRInfo?.map((info) => ({
          changeRequestId: info.ChangeRequestId,
          creditNoteNo: info.CreditNoteNo,
          creditNoteCreatedOn: info.CreditNoteCreatedOn,
          totalPrice: info.TotalPrice,
          refundedAmount: info.RefundedAmount,
          cancellationCharge: info.CancellationCharge,
          totalServiceCharge: info.TotalServiceCharge,
          totalGSTAmount: info.TotalGSTAmount,
          cancellationChargeBreakUp: info.CancellationChargeBreakUp,
          gst: info.GST
        })) || []
    };

    return res.status(200).json(formatted);
  } catch (err) {
    console.error("❌ Error in getChangeRequestStatus:", err?.response?.data || err.message);

    if (err?.response?.data) {
      return res.status(err.response.status || 502).json({
        success: false,
        message: "TBO API error",
        details: err.response.data
      });
    }

    return res.status(500).json({
      success: false,
      message: "Internal server error while calling GetChangeRequestStatus",
      error: err.message
    });
  }
};

