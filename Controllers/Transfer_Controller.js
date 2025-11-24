import express, { request, response } from "express";
import axios from "axios";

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
            "Error in authenticateTBO:",
            error.response?.data || error.message
        );

        return res.status(500).json({
            success: false,
            message: "Authentication request failed",
            error: error.response?.data || error.message,
        });
    }
};


export const getCountryList = async (req, res) => {
    try {
        const {
            ClientId = "ApiIntegrationNew",
            EndUserIp = req.ip || "136.185.39.225",
            TokenId,
        } = req.body;

        const missing = [];
        if (!ClientId) missing.push("ClientId");
        if (!EndUserIp) missing.push("EndUserIp");
        if (!TokenId) missing.push("TokenId");

        if (missing.length) {
            return res.status(400).json({
                success: false,
                message: "Missing mandatory fields",
                missing
            });
        }

        const payload = { ClientId, EndUserIp, TokenId };

        console.log("👉 Requesting Country List:", payload);

        const url = "http://Sharedapi.tektravels.com/SharedData.svc/rest/CountryList";

        const response = await axios.post(url, payload, {
            headers: { "Content-Type": "application/json" },
            timeout: 15000,
        });

        const data = response.data;

        if (data.Status !== 1) {
            return res.status(400).json({
                success: false,
                message: "Failed to fetch country list",
                status: data.Status,
                error: data.Error || {},
            });
        }

        res.status(200).json({
            success: true,
            message: "Country list fetched successfully",
            countryXML: data.CountryList,
            status: data.Status,
            error: data.Error || {}
        });

    } catch (err) {
        console.error("❌ getCountryList Error:", err.response?.data || err.message);

        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: err.response?.data || err.message
        });
    }
};




// export const getDestinationStaticData = async (req, res) => {
//   try {
//     const {
//       ClientId = "ApiIntegrationNew",
//       EndUserIp = req.ip || "136.185.39.225",
//       TokenId,
//       SearchType,
//       CountryCode
//     } = req.body;

//     // Validate fields
//     const missing = [];
//     if (!ClientId) missing.push("ClientId");
//     if (!EndUserIp) missing.push("EndUserIp");
//     if (!TokenId) missing.push("TokenId");
//     if (!SearchType) missing.push("SearchType");
//     if (!CountryCode) missing.push("CountryCode");

//     if (missing.length > 0) {
//       return res.status(400).json({
//         success: false,
//         message: "Missing mandatory fields",
//         missing,
//       });
//     }

//     const requestBody = {
//       ClientId,
//       EndUserIp,
//       TokenId,
//       SearchType,
//       CountryCode,
//     };

//     console.log("🔹 Sending GetDestinationSearchStaticData Request:", requestBody);

//     const response = await axios.post(
//       "http://sharedapi.tektravels.com/staticdata.svc/rest/GetDestinationSearchStaticData",
//       requestBody,
//       {
//         headers: {
//           "Content-Type": "application/json",
//         },
//       }
//     );

//     const data = response.data;

//     console.log("🔸 Full API Response:", data);

//     return res.status(200).json({
//       success: true,
//       message: "Destination static data fetched successfully",
//       destinations: data.GetDestinationSearchStaticDataResult || null,
//       status: data.Status,
//       error: data.Error
//     });
//   } catch (error) {
//     console.error("❌ Error in getDestinationStaticData:", error.response?.data || error.message);

//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch destination static data",
//       error: error.response?.data || error.message,
//     });
//   }
// };






export const getDestinationStaticData = async (req, res) => {
    try {
        const {
            ClientId = "ApiIntegrationNew",
            EndUserIp = req.ip || "127.0.0.1",
            TokenId,
            SearchType,
            CountryCode,
        } = req.body;

        const missing = [];
        if (!TokenId) missing.push("TokenId");
        if (!SearchType) missing.push("SearchType");
        if (!CountryCode) missing.push("CountryCode");

        if (missing.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Missing mandatory fields",
                missing,
            });
        }

        const requestBody = {
            ClientId,
            EndUserIp,
            TokenId,
            SearchType,
            CountryCode,
        };

        console.log("🔹 Sending Request:", requestBody);

        const response = await axios.post(
            "http://sharedapi.tektravels.com/staticdata.svc/rest/GetDestinationSearchStaticData",
            requestBody,
            {
                headers: { "Content-Type": "application/json" },
            }
        );

        const data = response.data;

        console.log("🔸 Full API Response:", data);
        console.log("🔹 Keys in response:", Object.keys(data));

        // ✔ Correct Field (confirmed from terminal)
        const result = data.Destinations || null;

        return res.status(200).json({
            success: true,
            message: "Destination static data fetched successfully",
            destinations: result,
            status: data.Status,
            error: data.Error,
        });
    } catch (error) {
        console.error("❌ Error:", error.response?.data || error.message);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch static data",
            error: error.response?.data || error.message,
        });
    }
};


export const getTransferStaticData = async (req, res) => {
  try {
    const {
      CityId,
      ClientId = "apiintegrationnew",
      EndUserIp = req.ip || "127.0.0.1",
      TransferCategoryType,
      TokenId,
    } = req.body;

    // Validate required fields
    const missing = [];
    if (!CityId) missing.push("CityId");
    if (!TokenId) missing.push("TokenId");
    if (!TransferCategoryType) missing.push("TransferCategoryType");

    if (missing.length > 0) {
      return res.status(400).json({
        success: false,
        message: "Missing mandatory fields",
        missing,
      });
    }

    // Build TBO request payload
    const requestBody = {
      CityId,
      ClientId,
      EndUserIp,
      TransferCategoryType: Number(TransferCategoryType),
      TokenId,
    };

    console.log("🔹 Sending GetTransferStaticData Request:", requestBody);

    // API call to TBO
    const response = await axios.post(
      "http://sharedapi.tektravels.com/staticdata.svc/rest/GetTransferStaticData",
      requestBody,
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    const data = response.data;

    console.log("🔸 TBO Response:", data);

    return res.status(200).json({
      success: true,
      message: "Transfer static data fetched successfully",
      tokenId: data?.TokenId || null,
      status: data?.Status || null,
      error: data?.Error || {},
      transferStaticData: data?.TransferStaticData || null, // EXACT FIELD YOU WANT
      raw: data, // optional (remove if you don’t want it)
    });
  } catch (error) {
    console.error(
      "❌ Error in getTransferStaticData:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Failed to fetch transfer static data",
      error: error.response?.data || error.message,
    });
  }
};





// Transfer Search
export const searchTransfer = async (req, res) => {
  try {
    const {
      EndUserIp,
      TokenId,
      CountryCode,
      CityId,
      PickUpCode,
      DropOffCode,
      PickUpPointCode,
      DropOffPointCode,
      TransferDate,
      TransferTime,
      AdultCount,
      PreferredLanguage,
      AlternateLanguage,
      PreferredCurrency
    } = req.body;

    // ---------------------------------------
    // Validate Required Fields
    // ---------------------------------------
    const missing = [];

    if (!EndUserIp) missing.push("EndUserIp");
    if (!TokenId) missing.push("TokenId");
    if (!CountryCode) missing.push("CountryCode");
    if (!CityId) missing.push("CityId");
    if (PickUpCode === undefined) missing.push("PickUpCode");
    if (DropOffCode === undefined) missing.push("DropOffCode");
    if (!PickUpPointCode) missing.push("PickUpPointCode");
    if (!DropOffPointCode) missing.push("DropOffPointCode");
    if (!TransferDate) missing.push("TransferDate");
    if (!TransferTime) missing.push("TransferTime");
    if (!AdultCount) missing.push("AdultCount");
    if (!PreferredLanguage) missing.push("PreferredLanguage");
    if (!PreferredCurrency) missing.push("PreferredCurrency");

    if (missing.length > 0) {
      return res.status(400).json({
        ResponseStatus: 3,
        Error: {
          ErrorCode: 100,
          ErrorMessage: `Missing fields: ${missing.join(", ")}`
        }
      });
    }

    // ---------------------------------------
    // Build Request Body
    // ---------------------------------------
    const requestBody = {
      EndUserIp,
      TokenId,
      CountryCode,
      CityId,
      PickUpCode,
      DropOffCode,
      PickUpPointCode,
      DropOffPointCode,
      TransferDate,
      TransferTime,
      AdultCount,
      PreferredLanguage,
      AlternateLanguage,
      PreferredCurrency
    };

    const url =
      "https://TransferBE.tektravels.com/TransferService.svc/rest/Search";

    // ---------------------------------------
    // Make API Call
    // ---------------------------------------
    let apiResponse;

    try {
      apiResponse = await axios.post(url, requestBody, {
        headers: {
          "Content-Type": "application/json"
        }
      });
    } catch (err) {
      return res.status(500).json({
        TransferSearchResults: [],
        ResponseStatus: 2,
        Error: {
          ErrorCode: 500,
          ErrorMessage: err.response?.data || err.message
        },
        TraceId: null,
        PreferredCurrency: PreferredCurrency
      });
    }

    // ---------------------------------------
    // SUCCESS RESPONSE
    // ---------------------------------------
    return res.status(200).json({
      TransferSearchResults: apiResponse.data.TransferSearchResults || [],
      ResponseStatus: apiResponse.data.ResponseStatus ?? 1,
      Error: apiResponse.data.Error || { ErrorCode: 0, ErrorMessage: "" },
      TraceId: apiResponse.data.TraceId || null,
      PreferredCurrency:
        apiResponse.data.PreferredCurrency || PreferredCurrency
    });
  } catch (error) {
    return res.status(500).json({
      TransferSearchResults: [],
      ResponseStatus: 2,
      Error: {
        ErrorCode: 500,
        ErrorMessage: error.message
      },
      TraceId: null,
      PreferredCurrency: "INR"
    });
  }
};






