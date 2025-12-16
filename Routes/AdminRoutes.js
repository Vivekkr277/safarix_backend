import express from 'express';
import upload from '../Middlewares/fileupload/multerConfig.js';
import uploadCabImage from '../Middlewares/fileupload/cabMulterConfig.js';
import bannerimage from '../Middlewares/fileupload/bannerMulterConfig.js';
import uploadBlog from '../Middlewares/fileupload/blogMulterConfig.js';
import uploadDriverPhoto from '../Middlewares/fileupload/driverUpload.js';
import uploadTestimonial from '../Middlewares/fileupload/testimonialMulterConfig.js';
import uploadGuide from '../Middlewares/fileupload/multerGuide.js';
import { getUserStats } from '../Controllers/Api_Controller.js';

import {
    AdminRegister, renderdashbord, AdminLogin,
    AdminLogout, AdminProfile,
    updateAdminProfile, AdminChangePassword,
    renderAdminLogin, renderChangePassword,
    renderUserList, deleteUser, addcabform, addCab, addguideform, addGuide,
    addbannerform, addBanner, getAllBanners,
    addFaqForm, addFAQs, listFAQs,
     getAllGuides,  addTestimonial, addTestimonialForm, getTestimonialsList,
    deleteTestimonial,  deleteguide,  deleteBanner,
    deleteFAQ,
    editGuideForm, updateGuide, editBannerForm, updateBanner, editTestimonialForm,
    updateTestimonial, editFaqForm, updateFaq, renderMarkDriverUnavailable,
    renderMarkGuideUnavailable, listGuideUnavailabilities, editUnavailableGuide,
    renderPendingCareerGuides, renderRejectedCareerGuides, rejectCareerGuide,
    approveCareerGuide, updateUnavailableGuide, listCoupons,
    deleteCoupon, renderCouponForm, createCoupon, addVlogCategory,
    renderVlogCategoryForm, getVlogCategories, editVlogCategoryForm, updateVlogCategory, deleteVlogCategory,
    addBlogForm, addBlogs,filterGraphData,getAvailableMonths, listBlogs, updateBlog, editBlogForm, deleteBlog,viewGuideDetails,getGuides, getAllPayments, getAllBookings,
    filterGuideGraphData,
    getAvailableGuideMonths,
    filterPaymentGraphData,
    getAvailablePaymentMonths
} from "../Controllers/Admin_Controller.js";

import verifyToken from '../Middlewares/verifyToken.js';
import { isAdminLoggedIn } from '../Middlewares/sessionauth.js';
import { markDriverUnavailable } from '../Controllers/Driver_Controller.js';
import { markGuideUnavailable } from '../Controllers/Guide_Controller.js';

const router = express.Router();


router.post('/adminregister', AdminRegister);
router.post("/adminlogin", AdminLogin);
// router.get('/dashboard', isAdminLoggedIn, renderdashbord);
router.get('/dashboard', isAdminLoggedIn, renderdashbord);
// user graph routes
router.get("/dashboard/filter-graph", filterGraphData);
router.get('/dashboard/available-months', getAvailableMonths);

// Add these guide routes to your routes file
router.get('/dashboard/filter-guide-graph', filterGuideGraphData);
router.get('/dashboard/available-guide-months', getAvailableGuideMonths);

// Add these routes to your routes file
router.get('/dashboard/filter-payment-graph', filterPaymentGraphData);
router.get('/dashboard/available-payment-months', getAvailablePaymentMonths);
router.get("/", renderAdminLogin);
router.get("/admin/profile", isAdminLoggedIn, AdminProfile);
router.post('/admin/updateprofile', updateAdminProfile);
router.get('/admin/changepassword', isAdminLoggedIn, renderChangePassword);
router.post('/admin/changepassword', AdminChangePassword);
router.get("/adminlogout", AdminLogout);
router.get('/login', renderAdminLogin);

// __User Routes__

router.get('/users', isAdminLoggedIn, renderUserList);
router.post('/users/delete/:id', deleteUser);

// __Cab Routes__

// router.get('/addcabform', isAdminLoggedIn, addcabform);
// router.post('/cab/add', uploadCabImage, addCab);
// router.get('/cab/list', getAllCabs);
// router.get('/cab/edit/:id', editCabForm);
// router.post('/cab/update/:id', upload.single('image'), updateCab);
// router.post('/cab/delete/:id', deleteCab);

// Driver routes
// router.get('/driver/addform', addDriverForm);
// router.post('/driver/add', uploadDriverPhoto, addDriver);
// router.get('/driver/list', getAllDrivers);
// router.get('/driver/edit/:id', editDriverForm);
// router.post('/driver/update/:id', upload.single('image'), updateDriver);
// router.post('/driver/delete/:id', deleteDriver);
// router.get("/driver/unavailable", renderMarkDriverUnavailable);
// router.post("/driver/unavailable", markDriverUnavailable);
// router.get('/cab/assign/form', cabAssignment);
// router.post('/cab/assign/to', updateCabAssignTo);
// router.get('/cab/assign/list', getAllAssignCab);


// __Guide Routes__
router.get('/addguideform', isAdminLoggedIn, addguideform);
router.post('/submitguide', uploadGuide.single('profileImage'), addGuide);
router.get('/guide/list', getAllGuides);
router.get('/guide/edit/:id', editGuideForm);
router.post('/guide/update/:id', upload.single('profileImage'), updateGuide);
router.post('/guide/delete/:id', deleteguide);
router.get('/guide/unavailable', renderMarkGuideUnavailable);
router.post('/guide/unavailable', markGuideUnavailable);
router.get('/guide/unavailable/list', listGuideUnavailabilities);
router.get('/guide/unavailable/:id/edit', editUnavailableGuide);
router.post('/guide/unavailable/:id/update', updateUnavailableGuide);
router.get('/get-available-guides', getGuides);
router.get("/guide/view/:id",viewGuideDetails);


// Frontend UserViews Routes
router.get('/banner/addform', addbannerform);
router.post("/banner/add", bannerimage.array("bannerimage[]", 10), addBanner);
router.get('/banner/list', getAllBanners);
router.get('/banner/edit/:id', editBannerForm);
router.post('/banner/update/:id', bannerimage.single('image'), updateBanner);
router.post('/banner/delete/:id', deleteBanner);

router.get('/faq/addform', addFaqForm);
router.post('/faq/add', addFAQs);
router.get('/faq/list', listFAQs);
router.get('/faq/edit/:id', editFaqForm);
router.post('/faq/update/:id', updateFaq);
router.post('/faq/delete/:id', deleteFAQ);

router.get('/blog/addform', addBlogForm);
router.post("/blog/add", uploadBlog.array("image[]"), addBlogs);

// router.post("/add",uploadvlog.array("images"), addVlogs);
router.get('/blog/list', listBlogs);
router.post('/blog/update/:id', uploadBlog.single('image'), updateBlog);
router.get('/blog/edit/:id', editBlogForm);
router.post('/blog/delete/:id', deleteBlog);

router.get('/testimonial/addform', addTestimonialForm);
router.post('/testimonial/add', uploadTestimonial.array("image[]"), addTestimonial);
router.get('/testimonial/list', getTestimonialsList);
router.get('/testimonial/edit/:id', editTestimonialForm);
router.post('/testimonial/update/:id', uploadTestimonial.single('image'), updateTestimonial);
router.post('/testimonial/delete/:id', deleteTestimonial);


router.get('/careerguides/pending', renderPendingCareerGuides);
router.post('/careerguides/rejected/:id', rejectCareerGuide);
router.get('/careerguides/rejected', renderRejectedCareerGuides);
router.post('/admin/careerguides/:id/approve', approveCareerGuide);


// graph on dashboard
router.get('/user-stats', getUserStats);


// coupons route
router.post("/createcoupon", createCoupon);
router.get("/coupon/add", renderCouponForm);
router.get("/couponsList", listCoupons);
router.post("/deleteCoupon/:id", deleteCoupon)

// vlogcategory routes
router.post("/vlogcategory/add", addVlogCategory);
router.get("/vlogcategory/add", renderVlogCategoryForm);
router.get('/vlog-category/list', getVlogCategories);
router.get('/vlog-category/edit/:id', editVlogCategoryForm);
router.post('/vlog-category/update/:id', updateVlogCategory);
router.post('/vlog-category/delete/:id', deleteVlogCategory);

// payment routes
router.get("/get-payments", getAllPayments);

// booking routes
router.get("/get-bookings", getAllBookings);


export default router;  