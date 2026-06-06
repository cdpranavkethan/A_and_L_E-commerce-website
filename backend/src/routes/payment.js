import { Router } from "express";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import crypto from "crypto";
import { requireAuth } from "../middleware/auth.js";
import { Payment } from "../models/Payment.js";

const router = Router();

let razorpayClient = null;

const getRazorpayClient = () => {
  if (razorpayClient) {
    return razorpayClient;
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error(
      "Razorpay keys are missing. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env"
    );
  }

  razorpayClient = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  return razorpayClient;
};

router.post("/create-order", requireAuth, async (req, res) => {
  try {
    const { amount, productId } = req.body;

    if (!amount || amount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid amount",
      });
    }

    const options = {
      amount: amount * 100,
      currency: "INR",
      receipt: `receipt_${req.user.username}_${Date.now()}`,
    };

    const razorpay = getRazorpayClient();
    const order = await razorpay.orders.create(options);

    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      key: process.env.RAZORPAY_KEY_ID,
      productId: productId || null,
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create order",
      error: error.message,
    });
  }
});

router.post("/verify", requireAuth, async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, amount, productId, productName, items } =
      req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: "Missing payment details",
      });
    }

    const sign = razorpay_order_id + "|" + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(sign.toString())
      .digest("hex");

    if (razorpay_signature !== expectedSign) {
      return res.status(400).json({
        success: false,
        message: "Invalid signature",
      });
    }

    const existingPayment = await Payment.findOne({
      razorpayPaymentId: razorpay_payment_id,
    });
    if (existingPayment) {
      return res.json({
        success: true,
        message: "Payment already recorded",
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        payment: existingPayment,
      });
    }

    const paymentData = {
      user: req.user._id,
      username: req.user.username,
      email: req.user.email,
      amount: amount ? Number(amount) : 0,
      currency: "INR",
      razorpayOrderId: razorpay_order_id,
      razorpayPaymentId: razorpay_payment_id,
      status: "verified",
      items: [],
    };

    // Store single product purchase in items format
    if (productId && productName) {
      // Fetch the product to get seller's username
      const { Product } = await import("../models/Product.js");
      const product = await Product.findById(productId);
      const sellerUsername = product ? product.username : "";
      
      paymentData.items.push({
        productId: productId,
        productName: productName,
        sellerUsername: sellerUsername,
        quantity: 1,
        price: amount ? Number(amount) : 0,
      });
    } else if (items && Array.isArray(items) && items.length > 0) {
      // Cart checkout with multiple items - fetch each product to get sellerUsername
      const { Product } = await import("../models/Product.js");
      const enrichedItems = [];
      for (const item of items) {
        const product = await Product.findById(item.productId);
        enrichedItems.push({
          productId: item.productId,
          productName: item.productName,
          sellerUsername: product ? product.username : "",
          quantity: item.quantity,
          price: item.price,
        });
      }
      paymentData.items = enrichedItems;
    }

    const paymentRecord = await Payment.create(paymentData);

    res.json({
      success: true,
      message: "Payment verified and saved",
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      payment: paymentRecord,
    });
  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({
      success: false,
      message: "Failed to verify payment",
      error: error.message,
    });
  }
});

router.get("/my-payments", requireAuth, async (req, res) => {
  try {
    console.log("my-payments called, user:", req.user._id);
    
    const payments = await Payment.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .select("-__v")
      .populate("productId", "name image price")
      .populate("items.productId", "name image price");

    console.log("Found payments:", payments.length);
    
    res.json({
      success: true,
      payments,
    });
  } catch (error) {
    console.error("Error fetching payments:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch payments",
    });
  }
});

router.get("/debug-all", async (req, res) => {
  try {
    const payments = await Payment.find().limit(5).sort({ createdAt: -1 });
    res.json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Debug: Get payments by username (workaround)
router.get("/by-username/:username", async (req, res) => {
  try {
    const { username } = req.params;
    const payments = await Payment.find({ username })
      .sort({ createdAt: -1 })
      .limit(10);
    res.json({ success: true, count: payments.length, payments });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get("/payment/:paymentId", requireAuth, async (req, res) => {
  try {
    const { paymentId } = req.params;
    const razorpay = getRazorpayClient();
    const payment = await razorpay.payments.fetch(paymentId);

    res.json({
      success: true,
      payment,
    });
  } catch (error) {
    console.error("Error fetching payment:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch payment details",
      error: error.message,
    });
  }
});

// Get all purchases for products owned by the current user
router.get("/sales", requireAuth, async (req, res) => {
  try {
    const { username: currentUsername } = req.user;
    
    // Get products owned by this user for backwards compatibility
    const { Product } = await import("../models/Product.js");
    const userProducts = await Product.find({ username: currentUsername }).select("_id name");
    const userProductIds = userProducts.map(p => p._id.toString());
    
    // Find all payments that might contain products from this user
    // Check both sellerUsername (new format) and product ownership (old format)
    const query = userProductIds.length > 0 
      ? { $or: [
          { "items.sellerUsername": currentUsername },
          { "items.productId": { $in: userProductIds.map(id => new mongoose.Types.ObjectId(id)) } }
        ]}
      : { "items.sellerUsername": currentUsername };
    
    const payments = await Payment.find(query)
      .sort({ createdAt: -1 })
      .populate("items.productId", "name image price");
    
    // Build unique sales list
    const sales = [];
    const seen = new Set();
    
    for (const payment of payments) {
      for (const item of payment.items) {
        // Get productId as string for comparison
        const itemProductId = item.productId?._id?.toString() || item.productId?.toString() || String(item.productId);
        
        // Create unique key
        const key = `${payment.razorpayPaymentId}-${itemProductId}`;
        
        // Skip if already processed
        if (seen.has(key)) continue;
        
        // Check if this is a sale for current user
        const isNewFormatSale = item.sellerUsername === currentUsername;
        const isOldFormatSale = userProductIds.includes(itemProductId);
        
        if (isNewFormatSale || isOldFormatSale) {
          seen.add(key);
          sales.push({
            _id: payment._id,
            buyer: payment.username,
            email: payment.email,
            amount: item.price * item.quantity,
            quantity: item.quantity,
            unitPrice: item.price,
            productId: item.productId,
            razorpayPaymentId: payment.razorpayPaymentId,
            createdAt: payment.createdAt,
          });
        }
      }
    }
    
    res.json({
      success: true,
      sales,
    });
  } catch (error) {
    console.error("Error fetching sales:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch sales",
      error: error.message,
    });
  }
});

export default router;
