import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const HOTEL_BASE_URL =
  "http://api.tbotechnology.in/TBOHolidays_HotelAPI/Hoteldetails";

export const fetchHotels = async (city, checkIn, checkOut, guests) => {
  try {
    const response = await axios.get(HOTEL_BASE_URL, {
      params: {
        city,
        checkin_date: checkIn,
        checkout_date: checkOut,
        adults: guests,
      },

      auth: {
        username: process.env.HOTEL_API_USERNAME, // from .env
        password: process.env.HOTEL_API_PASSWORD, // from .env
      },
    });

    return response.data;
  } catch (error) {
    console.error(
      "Error fetching hotels:",
      error.response?.data || error.message
    );
    throw new Error("Failed to fetch hotel listings");
  }
};
