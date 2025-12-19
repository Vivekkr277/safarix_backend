import express from "express";
const GuideRoute = express.Router();

import {
  markGuideUnavailable,
  addCareerGuide,
  rejectCareerGuide,
  guideLogin
} from "../Controllers/Guide_Controller.js";
import uploadGuide from "../Middlewares/fileupload/multerGuide.js";

GuideRoute.post('/login',guideLogin);
GuideRoute.post("/:guideId/unavailable", markGuideUnavailable);
// GuideRoute.post('/career-guide', addCareerGuide);
GuideRoute.post("/careerguides/:id/reject", rejectCareerGuide);
GuideRoute.post(
  "/career-guide",
  uploadGuide.single("profileImage"),
  addCareerGuide
);

export default GuideRoute;
