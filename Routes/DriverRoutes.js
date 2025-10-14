import express from 'express'
const DriverRoute = express.Router();

import {markDriverUnavailable} from '../Controllers/Driver_Controller.js'

// DriverRoute.post('/change-password/:driverId',changeDriverPassword);

// DriverRoute.get("/profile/:driverId", getDriverProfileById);

// DriverRoute.put("/update/:driverId", updateDriverProfile);

DriverRoute.post('/:driverId/unavailable', markDriverUnavailable);

export default DriverRoute;
