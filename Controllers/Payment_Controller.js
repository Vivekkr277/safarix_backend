import { bookings, payments } from "../Models/index.js";
import {
  cashfree,
  generateOrderId,
  verifyCashfreeWebhook,
} from "../services/cashfree-service.js";
import { bookHotel } from "./Api_Controller.js";
import axios from "axios";
import { preBookHotelService } from "./Api_Controller.js";
import { callBookHotelAPI } from "./Api_Controller.js";
import Users from "../Models/ApiModel/UserModel.js";
import {
  busBlock,
  busBookInternal,
  callBusBlock,
  convertToBusBlockRequest,
} from "./Bus_Controller.js";
import { bookInsuranceInternal } from "./Insurance_Controller.js";
import { sendMail } from "../Utils/mailer/index.js";

import { bookGuide } from "./Guide_Controller.js";
import {
  fetchFareQuote,
  getFareQuote,
  bookFlight,
  callTBOFlightBookAPI,
  callTBOFlightTicketAPI,
} from "./Flight_Controller.js";

export const createBookingDraft = async (req, res) => {
  try {
    const {
      userId,
      serviceType, // "hotel" | "flight" | "cab" | "guide" | "insurance"
      vendorType, // new field: "hotel" | "flight" | "cab" | "guide" | "insurance"
      vendorId, // new field: vendor's unique id (string)
      serviceDetails = {}, // flexible JSON for each service
      HotelRoomsDetails,
      startDate,
      endDate,
      totalAmount,
      currency = "INR",
      vendorResponse, // optional full API response from vendor
      insuranceSelected,
      insurancePlan,
    } = req.body;

    console.log(
      "createBookingDraft req.body:",
      JSON.stringify(req.body),
      null,
      2
    );

    if (!userId || !serviceType || !totalAmount) {
      return res.status(400).json({
        success: false,
        message:
          "userId, serviceType, vendorType, and totalAmount are required",
      });
    }

    const bookingId = `BK_${Date.now()}`;

    const draft = await bookings.create({
      bookingId,
      userId,
      serviceType,
      vendorType,
      vendorId: vendorId || null,
      serviceDetails,
      HotelRoomsDetails: HotelRoomsDetails || null,
      startDate: startDate || null,
      endDate: endDate || null,
      totalAmount,
      currency,
      vendorResponse: vendorResponse || null,
      insuranceSelected: insuranceSelected || false,
      insurancePlan: insurancePlan || null, // ⬅ store JSON
      status: "pending",
    });

    return res.json({ success: true, booking: draft });
  } catch (err) {
    console.error("createBookingDraft", err);
    return res
      .status(500)
      .json({ success: false, message: "Unable to create booking draft" });
  }
};

export const initiateBookingPayment = async (req, res) => {
  try {
    const { bookingId } = req.body;
    console.log("req body in initiateBookingPayment", req.body);

    // 1️⃣ Fetch booking draft
    const booking = await bookings.findOne({ where: { bookingId } });
    if (!booking)
      return res
        .status(404)
        .json({ success: false, message: "Booking not found" });

    console.log(
      "boolkinh data in initiatebookingpaymenbt",
      JSON.stringify(booking, null, 2)
    );

    // 2️⃣ PreBook hotel if serviceType is hotel
    if (booking.serviceType === "hotel") {
      // try {
      //   const prebookData = await preBookHotelService(
      //     booking.serviceDetails.BookingCode
      //   );
      //   // Optionally, store prebook response in booking
      //   await bookings.update(
      //     { prebookResponse: prebookData },
      //     { where: { bookingId } }
      //   );
      // } catch (err) {
      //   console.error("PreBook failed:", err.message || err);
      //   return res.status(500).json({
      //     success: false,
      //     message: "PreBook failed, cannot initiate payment",
      //     error: err.response?.data || err.message,
      //   });
      // }
    }
    //prebook bus if serviceType is bus
    else if (booking.serviceType === "bus") {
      // try {
      //   const BlockRequest = convertToBusBlockRequest(booking.serviceDetails);
      //   const prebookData = await callBusBlock(BlockRequest);
      //   // Optionally, store prebook response in booking
      //   await bookings.update(
      //     { prebookResponse: prebookData },
      //     { where: { bookingId } }
      //   );
      // } catch (err) {
      //   console.error("PreBook failed:", err.message || err);
      //   return res.status(500).json({
      //     success: false,
      //     message: "PreBook failed, cannot initiate payment",
      //     error: err.response?.data || err.message,
      //   });
      // }
      // Implement pre-book logic for bus if needed
    } else if (booking.serviceType === "flight") {
      // try {
      //   const prebookData = await fetchFareQuote(booking.serviceDetails);
      //   // Optionally, store prebook response in booking
      //   await bookings.update(
      //     { prebookResponse: prebookData },
      //     { where: { bookingId } }
      //   );
      // } catch (err) {
      //   console.error("PreBook failed:", err.message || err);
      //   return res.status(500).json({
      //     success: false,
      //     message: "PreBook failed, cannot initiate payment",
      //     error: err.response?.data || err.message,
      //   });
      // }
    }

    const userData = await Users.findOne({ where: { id: booking.userId } });
    console.log("userData in initaitebooking payment", userData);

    // 3️⃣ Create Cashfree PG order
    const request = {
      order_amount: Number(booking.totalAmount),
      order_currency: booking.currency,
      customer_details: {
        customer_id: String(booking.userId),
        customer_phone: userData.phonenumber,
        customer_name: userData.fullname,
        customer_email: userData.emailid,
      },
      order_meta: {
        return_url: `${process.env.FRONTEND_URL}/payment-status?order_id={order_id}`,
        notify_url: `${process.env.BACKEND_URL}/api/webhook/cashfree`,
      },
    };

    const cfRes = await cashfree.PGCreateOrder(request);
    const cfOrderId = cfRes.data.order_id;

    // 4️⃣ Save payment row
    await payments.create({
      bookingId,
      userId: booking.userId,
      cashfreeOrderId: cfOrderId,
      amount: booking.totalAmount,
      currency: booking.currency,
      paymentStatus: "pending",
    });

    return res.json({
      success: true,
      cashfreeOrderId: cfOrderId,
      paymentSessionId: cfRes.data.payment_session_id,
    });
  } catch (err) {
    console.error("initiateBookingPayment", err?.response?.data || err);
    return res
      .status(500)
      .json({ success: false, message: "Unable to initiate payment" });
  }
};

export const cashfreeWebhook = async (req, res) => {
  try {
    const raw = req.rawBody;
    const headers = req.headers;

    // 1️⃣ Verify signature (your existing helper)
    const ok = verifyCashfreeWebhook(headers, raw);
    if (!ok) {
      console.warn("❌ Cashfree webhook signature invalid");
      return res.status(401).send("Invalid signature");
    }

    const body = JSON.parse(raw.toString());
    const data = body?.data || body;

    // Extract order id / payment fields (support multiple shapes)
    const orderId =
      data?.order?.order_id ||
      data?.order_id ||
      data?.orderId ||
      data?.order?.orderId;

    const payment = data?.payment || {};
    const paymentStatus =
      payment?.payment_status || data?.order_status || data?.status;

    // 2️⃣ Update payments table with webhook payload
    await payments.update(
      {
        paymentStatus: normalizeStatus(paymentStatus),
        transactionId: payment?.cf_payment_id || payment?.payment_id || null,
        paymentMethod:
          payment?.payment_group || payment?.payment_method || null,
        rawPayload: body,
      },
      { where: { cashfreeOrderId: orderId } }
    );

    // Only proceed if payment was successful
    if (normalizeStatus(paymentStatus) !== "success") {
      console.log("💬 Payment not successful — vendor call skipped.");
      return res.status(200).send("OK");
    }

    // 3️⃣ Fetch payment + related booking
    const pay = await payments.findOne({ where: { cashfreeOrderId: orderId } });
    if (!pay) {
      console.warn("⚠ Payment record not found for orderId:", orderId);
      return res.status(200).send("OK");
    }

    const booking = await bookings.findOne({
      where: { bookingId: pay.bookingId },
    });

    // 📧 PAYMENT SUCCESS EMAIL (send only once)
    if (!pay.paymentMailSent) {
      const user = await Users.findByPk(pay.userId);

      await sendMail({
        to: user.emailid,
        subject: "Payment Successful – Safarix Journeys",
        template: "user/paymentSuccess",
        context: {
          userName: user.fullname,
          bookingId: booking.vendorBookingId,
          serviceType: booking.serviceType,
          amount: pay.amount,
          paymentId: pay.transactionId,
          status: "Payment Successful",
          // bookingUrl: `${process.env.FRONTEND_URL}/booking/${booking.bookingId}`,
        },
      });

      await payments.update(
        { paymentMailSent: true },
        { where: { id: pay.id } }
      );

      console.log("📧 Payment success email sent");
    }

    if (!booking) {
      console.warn("⚠ Booking not found for payment bookingId:", pay.bookingId);
      return res.status(200).send("OK");
    }

    // 4️⃣ Acquire processing lock atomically: pending -> processing
    const [updatedCount] = await bookings.update(
      { status: "processing" },
      {
        where: {
          bookingId: booking.bookingId,
          status: "pending", // only flip if still pending
        },
      }
    );

    if (updatedCount === 0) {
      // We couldn't obtain lock (someone else processed or DB already changed)
      const latest = await bookings.findOne({
        where: { bookingId: booking.bookingId },
      });

      if (!latest) {
        console.warn(
          "⚠ Booking disappeared after lock attempt:",
          booking.bookingId
        );
        return res.status(200).send("OK");
      }

      // Idempotency and safety rules:
      // - If already confirmed -> skip
      // - If processing -> skip (another worker)
      // - If failed -> skip (do not retry vendor booking automatically)
      if (latest.status === "confirmed") {
        console.log("⛔ Booking already confirmed, skipping vendor call.");
        return res.status(200).send("OK");
      }

      if (latest.status === "processing") {
        console.log(
          "⏳ Booking already processing, skipping duplicate webhook."
        );
        return res.status(200).send("OK");
      }

      if (latest.status === "failed") {
        console.log("⛔ Booking already failed, skipping vendor call.");
        return res.status(200).send("OK");
      }

      // If status is something unexpected (e.g., still pending but updateCount 0) fall back to skip to be safe:
      console.log(
        "⚠ Lock not acquired and current status is",
        latest.status,
        "→ skipping to avoid race."
      );
      return res.status(200).send("OK");
    }

    // We have the lock and DB status is now 'processing'
    let vendorResp;

    // 5️⃣ Call appropriate vendor booking based on serviceType
    switch (booking.serviceType) {
      case "hotel": {
        // if (!booking.prebookResponse) {
        //   throw new Error("Missing pre-book info for hotel booking");
        // }
        console.log(
          "booking service detials before hotel final booking",
          JSON.stringify(booking.serviceDetails, null, 2)
        );
        const prebook = booking.prebookResponse;
        const room = prebook?.HotelResult?.[0]?.Rooms?.[0];

        const bookRequest = {
          EndUserIp: booking.serviceDetails?.enduserip || "127.0.0.1",
          BookingCode: booking.serviceDetails.BookingCode,
          // BookingCode: room?.BookingCode,
          GuestNationality: booking.serviceDetails?.GuestNationality || "IN",
          IsVoucherBooking: true,
          NetAmount: booking?.serviceDetails?.NetAmount,
          HotelRoomsDetails: booking.HotelRoomsDetails,
          IsPackageFare:
            booking?.serviceDetails?.ValidationInfo?.PackageFare || false,
          IsPackageDetailsMandatory:
            booking?.serviceDetails?.ValidationInfo?.PackageDetailsMandatory ||
            false,
          // IsPackageFare: prebook?.ValidationInfo?.PackageFare || false,
          // IsPackageDetailsMandatory:
          //   prebook?.ValidationInfo?.PackageDetailsMandatory || false,
          ArrivalTransport: {},
        };

        vendorResp = await callBookHotelAPI(bookRequest);
        break;
      }

      case "flight": {
        // send full serviceDetails (you already had this)
        vendorResp = await callTBOFlightBookAPI(booking.serviceDetails);

        // if book succeeded, also fetch ticket (keep existing behaviour)
        if (vendorResp?.Response?.ResponseStatus === 1) {
          const ticketResp = await callTBOFlightTicketAPI({
            EndUserIp: booking.serviceDetails.EndUserIp,
            TraceId: booking.serviceDetails.TraceId,
            PNR: vendorResp?.Response?.Response?.PNR,
            BookingId: vendorResp?.Response?.Response?.BookingId,
          });
          vendorResp = { ...vendorResp, ticketResponse: ticketResp };
        }
        break;
      }

      case "bus": {
        // send whole serviceDetails object to busBookInternal (as you requested)
        vendorResp = await busBookInternal(booking.serviceDetails);
        break;
      }

      case "guide": {
        vendorResp = await bookGuide({
          guideId: booking.serviceDetails.guideId,
          startDate: booking.startDate,
          endDate: booking.endDate,
          totalAmount: booking.totalAmount,
          bookingId: booking.bookingId,
        });
        break;
      }

      default:
        throw new Error(`Unknown serviceType: ${booking.serviceType}`);
    }

    // 6️⃣ Decide success/failure (keep same detection logic)
    let success = false;
    if (booking.serviceType === "flight") {
      success = vendorResp?.Response?.ResponseStatus === 1;
    } else if (booking.serviceType === "bus") {
      success = vendorResp?.BookResult?.ResponseStatus === 1;
    } else if (booking.serviceType === "hotel") {
      success = vendorResp?.BookResult?.ResponseStatus === 1;
    } else {
      success = vendorResp?.status === "success";
    }

    // 7️⃣ Update DB safely
    if (success) {
      const isFirstConfirmation = booking.status !== "confirmed";

      await bookings.update(
        {
          status: "confirmed",
          vendorResponse: vendorResp,
          vendorBookingId:
            vendorResp?.Response?.Response?.BookingId ||
            vendorResp?.BookResult?.BookingId ||
            vendorResp?.BookResult?.BusId ||
            null,
        },
        { where: { bookingId: booking.bookingId } }
      );

      console.log("🎉 Booking confirmed:", booking.bookingId);
      if (success && isFirstConfirmation) {
        const user = await Users.findByPk(booking.userId);

        await sendMail({
          to: user.emailid,
          subject: "Booking Confirmed - Safarix Journeys",
          template: "user/bookingConfirmed",
          context: {
            userName: user.fullname,
            bookingId: booking.vendorBookingId,
            serviceType: booking.serviceType,
            travelDate: booking.startDate,
            // bookingUrl: `${process.env.FRONTEND_URL}/booking/${booking.bookingId}`,
          },
        });

        console.log("📧 Booking confirmation email sent");
      }

      // 🚀 Run insurance only once, and only if selected
      if (
        booking.serviceType === "flight" &&
        booking.insuranceSelected &&
        isFirstConfirmation
      ) {
        await bookInsuranceInternal(booking);
      }
    } else {
      // Re-check latest booking status before marking failed:
      const latestAfterVendor = await bookings.findOne({
        where: { bookingId: booking.bookingId },
      });

      // If it got confirmed by some other process in the meantime, do NOT overwrite:
      if (latestAfterVendor.status === "confirmed") {
        console.log(
          "⛔ Vendor returned failure but DB already confirmed. Ignoring vendor failure."
        );
        return res.status(200).send("OK");
      }

      // Otherwise mark failed and store vendor response for debugging
      await bookings.update(
        {
          status: "failed",
          vendorResponse: vendorResp,
          failureReason:
            vendorResp?.Response?.Error?.ErrorMessage ||
            vendorResp?.BookResult?.Error?.ErrorMessage ||
            "Vendor booking failed",
        },
        { where: { bookingId: booking.bookingId } }
      );

      console.log("❌ Booking failed at vendor for:", booking.bookingId);
    }

    return res.status(200).send("OK");
  } catch (err) {
    console.error("❌ Webhook Error:", err);
    return res.status(500).send("Server error");
  }
};

// export const cashfreeWebhook = async (req, res) => {
//   try {
//     const raw = req.rawBody;
//     const headers = req.headers;

//     // 1️⃣ Verify Signature
//     const ok = verifyCashfreeWebhook(headers, raw);
//     if (!ok) {
//       console.warn("❌ Cashfree webhook signature invalid");
//       return res.status(401).send("Invalid signature");
//     }

//     const body = JSON.parse(raw.toString());
//     const data = body?.data || body;

//     const orderId =
//       data?.order?.order_id ||
//       data?.order_id ||
//       data?.orderId ||
//       data?.order?.orderId;

//     const payment = data?.payment || {};
//     const paymentStatus =
//       data?.payment?.payment_status || data?.order_status || data?.status;

//     // 2️⃣ Update Payments Table
//     await payments.update(
//       {
//         paymentStatus: normalizeStatus(paymentStatus),
//         transactionId: payment?.cf_payment_id || payment?.payment_id || null,
//         paymentMethod:
//           payment?.payment_group || payment?.payment_method || null,
//         rawPayload: body,
//       },
//       { where: { cashfreeOrderId: orderId } }
//     );

//     if (normalizeStatus(paymentStatus) !== "success") {
//       console.log("💬 Payment not success yet, ignoring vendor call");
//       return res.status(200).send("OK");
//     }

//     // 3️⃣ Fetch Payment Info & Booking
//     const pay = await payments.findOne({ where: { cashfreeOrderId: orderId } });
//     if (!pay) return res.status(200).send("OK");

//     const booking = await bookings.findOne({
//       where: { bookingId: pay.bookingId },
//     });

//     if (!booking) {
//       console.warn("⚠ Booking not found for payment");
//       return res.status(200).send("OK");
//     }

//     // 4️⃣ Idempotency → Prevent duplicate vendor booking calls
//     if (["confirmed", "failed"].includes(booking.status)) {
//       console.log(
//         "⛔ Webhook repeated. Booking already processed:",
//         booking.status
//       );
//       return res.status(200).send("OK");
//     }

//     // Prevent parallel double processing
//     if (booking.status === "processing") {
//       console.log("⏳ Booking still processing... ignoring duplicate webhook");
//       return res.status(200).send("OK");
//     }

//     // 5️⃣ Mark Booking as Processing BEFORE calling vendor API
//     await bookings.update(
//       { status: "processing" },
//       { where: { bookingId: booking.bookingId } }
//     );

//     let vendorResp;

//     // 6️⃣ VENDOR BOOKING PROCESS
//     switch (booking.serviceType) {
//       // -------------------- HOTEL --------------------
//       case "hotel": {
//         if (!booking.prebookResponse) {
//           throw new Error("No pre-book info found for hotel");
//         }

//         const prebookData = booking.prebookResponse;
//         const serviceDetails = booking.serviceDetails;
//         const hotelResult = prebookData.HotelResult?.[0];
//         const room = hotelResult?.Rooms?.[0];

//         console.log("room before calling callbookhotel", room);

//         const bookRequest = {
//           EndUserIp: serviceDetails.enduserip || "127.0.0.1",
//           BookingCode: room?.BookingCode,
//           GuestNationality: serviceDetails.GuestNationality || "IN",
//           IsVoucherBooking: true,
//           NetAmount: room?.NetAmount,
//           HotelRoomsDetails: booking.HotelRoomsDetails,
//           IsPackageFare: prebookData.ValidationInfo?.PackageFare || false,
//           IsPackageDetailsMandatory:
//             prebookData.ValidationInfo?.PackageDetailsMandatory || false,
//           ArrivalTransport: {},
//         };

//         vendorResp = await callBookHotelAPI(bookRequest);
//         break;
//       }

//       // -------------------- FLIGHT --------------------
//       case "flight": {
//         vendorResp = await callTBOFlightBookAPI(booking.serviceDetails);

//         // If failed first time, do NOT mark failed if already success before
//         if (vendorResp?.Response?.ResponseStatus !== 1) {
//           console.warn("Flight BOOK error:", vendorResp?.Response?.Error);
//         } else {
//           // Ticket API
//           const ticketResp = await callTBOFlightTicketAPI({
//             EndUserIp: booking.serviceDetails.EndUserIp,
//             TraceId: booking.serviceDetails.TraceId,
//             PNR: vendorResp?.Response?.Response?.PNR,
//             BookingId: vendorResp?.Response?.Response?.BookingId,
//           });

//           vendorResp = {
//             ...vendorResp,
//             ticketResponse: ticketResp,
//           };
//         }

//         break;
//       }

//       // -------------------- BUS (BLOCK → CONFIRM) --------------------
//       case "bus": {
//         console.log("🚌 Starting BUS BOOKING flow...");
//         if (!booking.prebookResponse) {
//           throw new Error("Missing prebookResponse for bus booking");
//         }

//         const block = booking.prebookResponse?.BlockResult;
//         if (!block) {
//           throw new Error("Invalid prebookResponse format for bus");
//         }
//         // PREPARE Bus Book API payload
//         const bookRequest = {
//           EndUserIp: booking.serviceDetails.EndUserIp || "127.0.0.1",
//           TokenId: booking.serviceDetails.TokenId,
//           TraceId: booking.serviceDetails.TraceId,
//           ResultIndex: booking.serviceDetails.ResultIndex,
//           BoardingPointId: booking.serviceDetails.BoardingPointId,
//           DroppingPointId: booking.serviceDetails.DroppingPointId,
//           Passenger: booking.serviceDetails.Passenger,
//         };

//         console.log("📤 Sending Bus BOOK request:", bookRequest);

//         vendorResp = await busBookInternal(bookRequest);
//         break;
//       }

//       // -------------------- GUIDE --------------------
//       case "guide": {
//         vendorResp = await bookGuide({
//           guideId: booking.serviceDetails.guideId,
//           startDate: booking.serviceDetails.startDate,
//           endDate: booking.serviceDetails.endDate,
//           totalAmount: booking.totalAmount,
//           bookingId: booking.bookingId,
//         });
//         break;
//       }

//       default:
//         throw new Error(`Unknown service type: ${booking.serviceType}`);
//     }

//     // 7️⃣ Detect Booking Success / Failure
//     // const success =
//     //   booking.serviceType === "flight"
//     //     ? vendorResp?.Response?.ResponseStatus === 1
//     //     : vendorResp?.BookResult?.ResponseStatus === 1 ||
//     //       vendorResp?.status === "success";
//     let success = false;

//     if (booking.serviceType === "flight") {
//       success = vendorResp?.Response?.ResponseStatus === 1;
//     } else if (booking.serviceType === "bus") {
//       success = vendorResp?.BookResult?.ResponseStatus === 1;
//     } else {
//       success =
//         vendorResp?.BookResult?.ResponseStatus === 1 ||
//         vendorResp?.status === "success";
//     }

//     if (success) {
//       await bookings.update(
//         {
//           status: "confirmed",
//           vendorResponse: vendorResp,
//           vendorBookingId:
//             vendorResp?.Response?.Response?.BookingId ||
//             vendorResp?.BookResult?.BookingId ||
//             null,
//         },
//         { where: { bookingId: booking.bookingId } }
//       );
//       console.log("🎉 Booking confirmed!");
//       // 🔥 Call Insurance after confirming
//       if (booking.serviceType === "flight") {
//         await bookInsuranceInternal(booking);
//       }

//       // for later cases like hotels.bus
//       // if (["flight", "hotel"].includes(booking.serviceType)) {
//       //   await bookInsuranceInternal(booking);
//       // }
//     } else {
//       // Only mark failed if first processing – NOT if already success
//       await bookings.update(
//         {
//           status: "failed",
//           vendorResponse: vendorResp,
//           failureReason:
//             vendorResp?.Response?.Error?.ErrorMessage ||
//             vendorResp?.BookResult?.Error?.ErrorMessage ||
//             "Unknown vendor booking failure",
//         },
//         { where: { bookingId: booking.bookingId } }
//       );
//       console.log("❌ Booking failed from vendor side");
//     }

//     return res.status(200).send("OK");
//   } catch (err) {
//     console.error("❌ Webhook Error:", err);

//     return res.status(500).send("Server error");
//   }
// };

export const verifyOrderStatus_internal = async ({ orderId }) => {
  if (!orderId) throw new Error("orderId required");

  // 1) Fetch order info
  const cfOrderRes = await axios.get(
    `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}`,
    {
      headers: {
        "x-client-id": process.env.CLIENT_ID,
        "x-client-secret": process.env.CLIENT_SECRET,
        "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
      },
    }
  );
  const cfOrder = cfOrderRes.data || {};

  // 2) Fetch payment attempts
  const paymentsRes = await axios.get(
    `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}/payments`,
    {
      headers: {
        "x-client-id": process.env.CLIENT_ID,
        "x-client-secret": process.env.CLIENT_SECRET,
        "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
      },
    }
  );

  // Normalize payments data — Cashfree sometimes uses different wrappers
  let paymentsData = paymentsRes.data;
  if (!paymentsData) paymentsData = [];
  // if wrapper like { data: [...] } or { payments: [...] }
  if (Array.isArray(paymentsData) === false) {
    if (Array.isArray(paymentsData?.data)) paymentsData = paymentsData.data;
    else if (Array.isArray(paymentsData?.payments))
      paymentsData = paymentsData.payments;
    else if (paymentsData?.payment) paymentsData = [paymentsData.payment];
    else paymentsData = [];
  }

  // If no attempts — update DB to pending with raw payload
  if (paymentsData.length === 0) {
    await payments.update(
      { paymentStatus: "pending", rawPayload: { order: cfOrder } },
      { where: { cashfreeOrderId: orderId } }
    );
    return { status: "pending", order: cfOrder, payment: null };
  }

  // pick latest
  const latest = paymentsData.sort(
    (a, b) =>
      new Date(b.payment_time || b.created_at || 0) -
      new Date(a.payment_time || a.created_at || 0)
  )[0];

  const status = normalizeStatus(
    latest.payment_status ||
      latest.status ||
      latest.paymentStatus ||
      cfOrder.order_status
  );

  await payments.update(
    {
      paymentStatus: status,
      transactionId: latest.cf_payment_id || latest.payment_id || null,
      referenceId: latest.bank_reference || null,
      paymentMethod: latest.payment_group || latest.payment_method || null,
      rawPayload: { order: cfOrder, payment: latest },
    },
    { where: { cashfreeOrderId: orderId } }
  );

  // If success, confirm booking
  if (status === "success") {
    const pay = await payments.findOne({ where: { cashfreeOrderId: orderId } });
    if (pay) {
      await bookings.update(
        { status: "confirmed" },
        { where: { bookingId: pay.bookingId } }
      );
    }
  }

  return { status, order: cfOrder, payment: latest };
};

export const verifyOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res
        .status(400)
        .json({ success: false, message: "orderId is required" });
    }

    console.log("🔍 Verifying order:", orderId);

    // 1) Fetch order info
    const cfOrder = await axios.get(
      `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}`,
      {
        headers: {
          "x-client-id": process.env.CLIENT_ID,
          "x-client-secret": process.env.CLIENT_SECRET,
          "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
        },
      }
    );

    // 2) Fetch payment attempts
    const paymentsRes = await axios.get(
      `${process.env.CASHFREE_BASE_URL}/pg/orders/${orderId}/payments`,
      {
        headers: {
          "x-client-id": process.env.CLIENT_ID,
          "x-client-secret": process.env.CLIENT_SECRET,
          "x-api-version": process.env.CASHFREE_API_VERSION || "2023-08-01",
        },
      }
    );

    const paymentsData = paymentsRes.data || [];
    console.log("✅ Payments array:", paymentsData);

    // 3) If no attempts yet
    if (paymentsData.length === 0) {
      await payments.update(
        { paymentStatus: "pending", rawPayload: { order: cfOrder.data } },
        { where: { cashfreeOrderId: orderId } }
      );
      return res.json({
        success: true,
        status: "pending",
        message: "No payments yet",
      });
    }

    // 4) Latest attempt
    const latest = paymentsData.sort(
      (a, b) => new Date(b.payment_time) - new Date(a.payment_time)
    )[0];

    const status = normalizeStatus(latest.payment_status);

    // 5) Update DB
    await payments.update(
      {
        paymentStatus: status,
        transactionId: latest.cf_payment_id || null,
        referenceId: latest.bank_reference || null,
        paymentMethod: latest.payment_group || null,
        rawPayload: { order: cfOrder.data, payment: latest },
      },
      { where: { cashfreeOrderId: orderId } }
    );

    // 6) Confirm booking if paid
    if (status === "success") {
      const pay = await payments.findOne({
        where: { cashfreeOrderId: orderId },
      });
      if (pay) {
        await bookings.update(
          { status: "confirmed" },
          { where: { bookingId: pay.bookingId } }
        );
      }
    }

    return res.json({
      success: true,
      status,
      order: cfOrder.data,
      payment: latest,
    });
  } catch (err) {
    console.error(
      "❌ verifyOrderStatus error",
      err.response?.data || err.message
    );
    return res.status(500).json({
      success: false,
      message: "Verify API failed",
      error: err.response?.data || err.message,
    });
  }
};

export const getPaymentStatus = async (req, res) => {
  try {
    const { order_id } = req.query; // this is cashfreeOrderId

    if (!order_id) {
      return res.status(400).json({
        success: false,
        message: "order_id is required",
      });
    }

    // Find payment by cashfreeOrderId
    let payment = await payments.findOne({
      where: { cashfreeOrderId: order_id },
      include: [
        {
          model: bookings,
          as: "paymentBooking",
          attributes: [
            "bookingId",
            "serviceType",
            "status",
            "vendorBookingId",
            "vendorResponse",
          ],
        },
      ],
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment not found",
      });
    }

    // If still pending in DB, try to fetch latest from Cashfree (fallback)
    if (payment.paymentStatus === "pending") {
      // call your verifyOrderStatus helper which will update DB if it finds payments
      // note: ensure verifyOrderStatus is exported or inline the logic here
      try {
        await verifyOrderStatus_internal({ orderId: order_id });
        // re-fetch payment after update
        payment = await payments.findOne({
          where: { cashfreeOrderId: order_id },
          include: [
            {
              model: bookings,
              as: "paymentBooking",
              attributes: [
                "bookingId",
                "serviceType",
                "status",
                "vendorBookingId",
                "vendorResponse",
              ],
            },
          ],
        });
      } catch (err) {
        console.warn("verifyOrderStatus_internal fallback failed", err);
      }
    }

    let statusMessage = "";
    switch (payment.paymentStatus) {
      case "success":
        statusMessage = "Payment processed successfully";
        break;
      case "failed":
        statusMessage = payment.failureReason || "Payment failed";
        break;
      case "pending":
        statusMessage = "Payment is still pending, please wait";
        break;
      case "cancelled":
        statusMessage = "Payment was cancelled";
        break;
      case "refunded":
        statusMessage = "Payment was refunded";
        break;
      default:
        statusMessage = "Unknown status";
    }

    return res.json({
      success: true,
      status: payment.paymentStatus,
      message: statusMessage,
      bookingId: payment.bookingId,
      orderId: payment.cashfreeOrderId, // <--- IMPORTANT: return cashfreeOrderId
      amount: payment.amount,
      currency: payment.currency,
      transactionId: payment.transactionId,
      referenceId: payment.referenceId,
      paymentMethod: payment.paymentMethod,
      booking: payment.paymentBooking || null,
    });
  } catch (err) {
    console.error("Error fetching payment status:", err);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching payment status",
    });
  }
};

function normalizeStatus(status) {
  console.log("status in nornmalizestatus", status);
  if (!status) return "pending";
  switch (status.toLowerCase()) {
    case "success":
      return "success";
    case "failed":
    case "cancelled":
      return "failed";
    case "pending":
    case "initiated":
    default:
      return "pending";
  }
}

//can remove later
export const getRefundStatus = async (orderId, referenceId) => {
  try {
    const response = await axios.get(
      `https://api.cashfree.com/pg/orders/${orderId}/refunds/${referenceId}`,
      {
        headers: {
          "x-api-version": "2022-09-01",
          "x-client-id": process.env.CASHFREE_APP_ID,
          "x-client-secret": process.env.CASHFREE_SECRET_KEY,
        },
      }
    );

    return response.data;
  } catch (err) {
    console.error("Status error:", err?.response?.data || err);
  }
};
