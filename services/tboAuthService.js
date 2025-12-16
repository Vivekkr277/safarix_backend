import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

let cachedToken = null;
let tokenExpiry = null;

export const getTboToken = async () => {
  const now = new Date();

  // ✅ If valid token exists, return it
  if (cachedToken && tokenExpiry && now < tokenExpiry) {
    return cachedToken;
  }

  console.log("🔐 Generating new TBO token...");

  try {
    const authResponse = await axios.post(
      "http://Sharedapi.tektravels.com/SharedData.svc/rest/Authenticate",
    //   "https://hotelbe.tektravels.com/HotelService.svc/rest/Authenticate",
      {
        ClientId: process.env.TBO_CLIENT_ID,
        UserName: process.env.TBO_USERNAME,
        Password: process.env.TBO_PASSWORD,
        EndUserIp: "192.168.1.1", // can be static or dynamic
      },
      { headers: { "Content-Type": "application/json" } }
    );

    const data = authResponse.data;
    if (data?.TokenId) {
      cachedToken = data.TokenId;

      // Token usually valid for 24 hours
      tokenExpiry = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      console.log("✅ TBO Token generated:", cachedToken);
      return cachedToken;
    } else {
      throw new Error("Failed to get TokenId from TBO");
    }
  } catch (error) {
    console.error("❌ Error getting TBO token:", error.message);
    throw error;
  }
};
