import express from "express";
const FlightRoutes = express.Router();
import {
  authenticate,
  searchFlights,
  getFareRule,
  getFareQuote,
  getSSR,
  bookFlight,
  ticketFlight,
  getBookingDetails,
  releasePNR,
  sendChangeRequest,
  getChangeRequestStatus,
  getCancellationCharges,
  uploadAirports,
  getIndianAirports,
} from "../Controllers/Flight_Controller.js";
import { ipMiddleware } from "../Middlewares/API_Directory.js/EndUserIp.js";
import multer from "multer";

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/"); // excel file store hone ka folder
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});
const upload = multer({ storage: storage });

// API route

FlightRoutes.post("/authenticate", ipMiddleware, authenticate);
FlightRoutes.post("/search-flights", ipMiddleware, searchFlights);
FlightRoutes.post("/fare-rule", ipMiddleware, getFareRule);
FlightRoutes.post("/fare-quote", ipMiddleware, getFareQuote);
FlightRoutes.post("/SSR-flight", ipMiddleware, getSSR);
FlightRoutes.post("/flight-book", ipMiddleware, bookFlight);
FlightRoutes.post("/flight-ticket", ipMiddleware, ticketFlight);
FlightRoutes.post("/get-booking-details", ipMiddleware, getBookingDetails);
FlightRoutes.post("/release-pnr", releasePNR);
FlightRoutes.post("/send-change-request", ipMiddleware, sendChangeRequest);
FlightRoutes.post(
  "/get-change-request-status",
  ipMiddleware,
  getChangeRequestStatus
);
FlightRoutes.post(
  "/get-cancellation-charges",
  ipMiddleware,
  getCancellationCharges
);

FlightRoutes.post("/upload-airports", upload.single("file"), uploadAirports);
FlightRoutes.get("/getIndianAirports", getIndianAirports);
export default FlightRoutes;
