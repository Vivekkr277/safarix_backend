import express from "express";
const ApiRoute = express.Router();
// import sendEmail from "../services/emailService.js";
import { sendMail } from "../Utils/mailer/index.js";

import {
  registerOrLogin,
  UserLogout,
  userchangepassword,
  userUpdateProfile,
  getuserprofile,
  getAllBanners,
  listFAQs,
  contactUs,
  getAllGuides,
  getAllCabs,
  chatbot,
  getTestimonialsList,
  createCartPackage,
  getCartPackages,
  deleteCartPackage,
  getUserStats,
  getCountryList,
  getCityList,
  getHotelCodeList,
  getHotelDetails,
  searchHotels,
  getHotelImages,
  preBookHotel,
  bookHotel,
  getBookingDetail,
  getHotelsWithImagesnew,
  cancelHotelBooking,
  getHotelCancelStatus,
  getUserBookingDetails,
  insertHotelCities,
  getHotelCityByCategory,
  getFilteredCityList,
  confirmCancellation,
  listBlogs,
  userSubscribtion,
} from "../Controllers/Api_Controller.js";

import { isAuthenticated } from "../Middlewares/isAuthenticated.js";
import { authenticateJWT } from "../Middlewares/JwtAuthLogin.js";
import { ipMiddleware } from "../Middlewares/API_Directory.js/EndUserIp.js";

ApiRoute.post("/user/register-or-login", registerOrLogin);
ApiRoute.post("/user/logout", UserLogout);
ApiRoute.post("/user/change-password/:id", authenticateJWT, userchangepassword);
ApiRoute.get("/user/get-profile/:id", authenticateJWT, getuserprofile);
ApiRoute.post("/user/update-profile/:id", authenticateJWT, userUpdateProfile);

ApiRoute.get("/banner/image", getAllBanners);
ApiRoute.get("/FAQ/list", listFAQs);

ApiRoute.get("/Blog/list", listBlogs);

ApiRoute.post("/send/Contactus", contactUs);

ApiRoute.get("/guide/list", getAllGuides);

ApiRoute.get("/cab/list", getAllCabs);

ApiRoute.post("/chatbot", chatbot);

ApiRoute.get("/testimonial/list", getTestimonialsList);

ApiRoute.post("/create-package", createCartPackage);

ApiRoute.get("/get/list/cart", getCartPackages);

ApiRoute.delete("/cart/:id", deleteCartPackage);

// Graph on Dashboard

ApiRoute.get("/userstats", getUserStats);

// ApiRoute.post("/createcoupon", createCoupon);

// Third-party API routes
ApiRoute.get("/country-list", ipMiddleware, getCountryList);
ApiRoute.post("/citylist", ipMiddleware, getCityList);
ApiRoute.post("/hotel-code-list", ipMiddleware, getHotelCodeList);
ApiRoute.post("/hotels", ipMiddleware, getHotelDetails);
ApiRoute.post("/hotel/images", ipMiddleware, getHotelImages);
ApiRoute.post("/search-hotels", ipMiddleware, searchHotels);
ApiRoute.post("/prebook", ipMiddleware, preBookHotel);
ApiRoute.post("/book", ipMiddleware, bookHotel);
ApiRoute.post("/booking-detail", ipMiddleware, getBookingDetail);
ApiRoute.post("/search-list-new", ipMiddleware, getHotelsWithImagesnew);
ApiRoute.post("/hotel/cancel", ipMiddleware, cancelHotelBooking);
ApiRoute.post("/hotel/cancel-status", ipMiddleware, getHotelCancelStatus);

ApiRoute.post("/insertHotelCities", insertHotelCities);
ApiRoute.get("/getHotelCityByCategory", getHotelCityByCategory);
ApiRoute.post("/filter/citylist", getFilteredCityList);
// ApiRoute.post("/filtered-cities", getFilteredCities);
// ApiRoute.get("/sync", syncCities); // fetch & save all cities from TBO API
// ApiRoute.get("/getcitiesbyCategory", getCitiesByCategory); // get cities, optional filter by ?category=mountain

ApiRoute.get("/user/booking-details/:userId", getUserBookingDetails);
ApiRoute.post("/booking/cancel/confirm", confirmCancellation);

ApiRoute.post('/news/later', userSubscribtion);

export default ApiRoute;
