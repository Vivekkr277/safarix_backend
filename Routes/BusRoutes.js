import express from "express";
const BusRoutes = express.Router();
 import { ipMiddleware } from "../Middlewares/API_Directory.js/EndUserIp.js";
import { authenticateTBO, getAgencyBalance, getBusCityList, busSearch, getBusSeatLayout, busBoardingPoints,
   busBlock, busBook, getBookingDetail, sendChangeRequest, getChangeRequestStatus } from "../Controllers/Bus_Controller.js";

  

 BusRoutes.post("/Authenticate",ipMiddleware, authenticateTBO);

  // post api for agency balance
 BusRoutes.post("/getAgencyBalance", ipMiddleware, getAgencyBalance);

//   post api for get bus city list
BusRoutes.post("/getBusCityList", ipMiddleware, getBusCityList);

BusRoutes.post("/busSearch", ipMiddleware, busSearch )
// Bus seat layout route
BusRoutes.post("/bus-layout", ipMiddleware, getBusSeatLayout);
// bus boarding points route
BusRoutes.post("/bus-boarding-points", ipMiddleware, busBoardingPoints );
// Bus Block Route
BusRoutes.post("/bus-block", ipMiddleware, busBlock )
// exporting BusRoutes
BusRoutes.post("/bus-book", ipMiddleware, busBook )
// exporting BusRoutes
BusRoutes.post("/getBookingDetail", ipMiddleware, getBookingDetail );
// POST /api/bus/send-change-request
BusRoutes.post("/send-change-request", ipMiddleware, sendChangeRequest);
// exporting BusRoutes
BusRoutes.post("/get-change-request-status", ipMiddleware,  getChangeRequestStatus);




export default BusRoutes;                                                                                                   