import express from "express";
const TransferRoutes = express.Router();
import { ipMiddleware } from "../Middlewares/API_Directory.js/EndUserIp.js";
import { authenticateTBO, getCountryList, getDestinationStaticData, getTransferStaticData, searchTransfer } from "../Controllers/Transfer_Controller.js";

TransferRoutes.post("/Authenticate", ipMiddleware, authenticateTBO);
TransferRoutes.post("/Country-list", ipMiddleware, getCountryList);
TransferRoutes.post("/Destination-static-data", ipMiddleware, getDestinationStaticData);
TransferRoutes.post("/transfer-static-data", ipMiddleware, getTransferStaticData);
TransferRoutes.post("/search", ipMiddleware, searchTransfer);
export default TransferRoutes;