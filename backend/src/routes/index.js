import { Router } from "express";
import paymentRoutes from "./payment.js";
import authRoutes from "./auth.js";
import productRoutes from "./products.js";
import reviewRoutes from "./reviews.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok", message: "Backend is running" });
});

router.use("/auth", authRoutes);
router.use("/payment", paymentRoutes);
router.use("/products", productRoutes);
router.use("/reviews", reviewRoutes);

export default router;
