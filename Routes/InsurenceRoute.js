import express from "express";
const InsurenceRoute = express.Router();
import {
  authenticate,
  getAgencyBalance,
  searchInsurance,
  bookInsurance,
  generateInsurancePolicy,
  getInsuranceBookingDetail,
  cancelInsurancePolicy,
} from "../Controllers/Insurance_Controller.js";
import { ipMiddleware } from "../Middlewares/API_Directory.js/EndUserIp.js";

InsurenceRoute.post("/authenticate", ipMiddleware, authenticate);
InsurenceRoute.post("/balance", ipMiddleware, getAgencyBalance);
InsurenceRoute.post("/search", ipMiddleware, searchInsurance);
InsurenceRoute.post("/book", ipMiddleware, bookInsurance);
InsurenceRoute.post("/generate-policy", ipMiddleware, generateInsurancePolicy);
InsurenceRoute.post(
  "/getBookingDetail",
  ipMiddleware,
  getInsuranceBookingDetail
);
InsurenceRoute.post("/cancel-policy", ipMiddleware, cancelInsurancePolicy);

export default InsurenceRoute;
