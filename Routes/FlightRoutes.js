import express from 'express'
const FlightRoutes = express.Router();
import { authenticate, searchFlights, getFareRule, getFareQuote, getSSR, bookFlight, 
ticketFlight, getBookingDetails, releasePNR, sendChangeRequest, getChangeRequestStatus, getCancellationCharges } from '../Controllers/Flight_Controller.js';
import { ipMiddleware } from '../Middlewares/API_Directory.js/EndUserIp.js'

FlightRoutes.post("/authenticate",ipMiddleware, authenticate);
FlightRoutes.post("/search-flights",ipMiddleware, searchFlights);
FlightRoutes.post("/fare-rule", ipMiddleware, getFareRule);
FlightRoutes.post("/fare-quote",ipMiddleware, getFareQuote);
FlightRoutes.post("/SSR-flight",ipMiddleware,  getSSR);
FlightRoutes.post("/flight-book",ipMiddleware, bookFlight);
FlightRoutes.post("/flight-ticket",ipMiddleware, ticketFlight)
FlightRoutes.post("/get-booking-details",ipMiddleware, getBookingDetails);
FlightRoutes.post("/release-pnr", releasePNR);
FlightRoutes.post("/send-change-request", ipMiddleware,  sendChangeRequest);
FlightRoutes.post("/get-change-request-status", ipMiddleware, getChangeRequestStatus);
FlightRoutes.post("/get-cancellation-charges", ipMiddleware,  getCancellationCharges);
export default FlightRoutes;