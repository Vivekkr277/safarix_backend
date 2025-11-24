import axios from "axios";


export const searchTransfers = async (req, res) => {
  try {
    const {
      EndUserIp = process.env.DEFAULT_ENDUSER_IP,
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
      PreferredLanguage = 4, // English default
      AlternateLanguage = 0,
      PreferredCurrency = "INR"
    } = req.body;

    // Required field validation
    const missing = [];
    if (!TokenId) missing.push("TokenId");
    if (!CountryCode) missing.push("CountryCode");
    if (!CityId && CityId !== 0) missing.push("CityId");
    if (PickUpCode === undefined) missing.push("PickUpCode");
    if (DropOffCode === undefined) missing.push("DropOffCode");
    if (!PickUpPointCode) missing.push("PickUpPointCode");
    if (!DropOffPointCode) missing.push("DropOffPointCode");
    if (!TransferDate) missing.push("TransferDate");
    if (!TransferTime) missing.push("TransferTime");
    if (AdultCount === undefined) missing.push("AdultCount");
    if (!PreferredCurrency) missing.push("PreferredCurrency");

    if (missing.length) {
      return res.status(400).json({
        success: false,
        message: "Missing required fields",
        missing
      });
    }

    // Basic format checks (you can add stricter validation)
    // TransferDate -> yyyy-mm-dd, TransferTime -> hhmm
    if (!/^\d{4}-\d{2}-\d{2}$/.test(TransferDate)) {
      return res.status(400).json({ success:false, message: "TransferDate must be yyyy-mm-dd" });
    }
    if (!/^\d{3,4}$/.test(String(TransferTime))) {
      return res.status(400).json({ success:false, message: "TransferTime must be hhmm or hmm (e.g. 0900 or 900)" });
    }

    const payload = {
      EndUserIp,
      TokenId,
      CountryCode,
      CityId: Number(CityId),
      PickUpCode: Number(PickUpCode),
      DropOffCode: Number(DropOffCode),
      PickUpPointCode: String(PickUpPointCode),
      DropOffPointCode: String(DropOffPointCode),
      TransferDate,   // yyyy-mm-dd
      TransferTime: String(TransferTime), // hhmm
      AdultCount: Number(AdultCount),
      PreferredLanguage: Number(PreferredLanguage),
      AlternateLanguage: Number(AlternateLanguage),
      PreferredCurrency: String(PreferredCurrency)
    };

    console.log("🔹 TBO Transfer Search payload:", payload);

    const url = process.env.TBO_TRANSFER_SEARCH_URL || "https://TransferBE.tektravels.com/TransferService.svc/rest/Search";
    const tboRes = await axios.post(url, payload, {
      headers: { "Content-Type": "application/json" },
      timeout: 20000
    });

    const data = tboRes.data || {};

    // TBO returns a TraceId + TransferSearchResults (array) and Status & Error
    // Normalize response for client
    const result = {
      success: true,
      traceId: data.TraceId || null,
      status: data.Status ?? null,
      error: data.Error || { ErrorCode: 0, ErrorMessage: "" },
      transferSearchResults: data.TransferSearchResults || [],
      raw: data
    };

    return res.status(200).json(result);
  } catch (err) {
    console.error("❌ searchTransfers error:", err?.response?.data || err.message);
    if (err?.response?.data) {
      return res.status(err.response.status || 502).json({
        success: false,
        message: "TBO Transfer Search API error",
        details: err.response.data
      });
    }
    return res.status(500).json({ success:false, message:"Internal server error", error: err.message });
  }
};



// POST /transfer/search
router.post("/search", searchTransfers);