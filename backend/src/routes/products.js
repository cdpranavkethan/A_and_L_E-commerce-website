import { Router } from "express";
import multer from "multer";
import path from "path";
import { fileURLToPath } from "url";
import { Product } from "../models/Product.js";
import { requireAuth } from "../middleware/auth.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.join(__dirname, "../../uploads"));
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, uniqueSuffix + ext);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Only image files (jpeg, jpg, png, gif, webp) are allowed"));
    }
  },
});

const router = Router();

// Get all products (public)
router.get("/", async (_req, res) => {
  try {
    const products = await Product.find().sort({ createdAt: -1 });
    res.json({ success: true, products });
  } catch (error) {
    console.error("Error fetching products:", error);
    res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
});

// Get my products (authenticated, own products) - must be before /:id
router.get("/my/list", requireAuth, async (req, res) => {
  try {
    const products = await Product.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, products });
  } catch (error) {
    console.error("Error fetching my products:", error);
    res.status(500).json({ success: false, message: "Failed to fetch products" });
  }
});

// Get a single product (public)
router.get("/:id", async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }
    res.json({ success: true, product });
  } catch (error) {
    console.error("Error fetching product:", error);
    res.status(500).json({ success: false, message: "Failed to fetch product" });
  }
});

// Add a product (authenticated)
router.post("/", requireAuth, upload.array("images", 10), async (req, res) => {
  try {
    const { name, description, price } = req.body;

    if (!name || !description || !price) {
      return res.status(400).json({
        success: false,
        message: "Name, description, and price are required",
      });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "At least one image is required",
      });
    }

    const imagePaths = req.files.map((file) => `/uploads/${file.filename}`);

    const product = await Product.create({
      name,
      description,
      price: Number(price),
      image: imagePaths[0],
      images: imagePaths,
      userId: req.user._id,
      username: req.user.username,
    });

    res.status(201).json({
      success: true,
      message: "Product added successfully",
      product,
    });
  } catch (error) {
    console.error("Error adding product:", error);
    res.status(500).json({ success: false, message: "Failed to add product" });
  }
});

// Update a product (only by the user who added it)
router.put("/:id", requireAuth, upload.array("images", 10), async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    if (product.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to edit this product" });
    }

    const { name, description, price, existingImages } = req.body;
    if (!name || !description || !price) {
      return res.status(400).json({ success: false, message: "Name, description, and price are required" });
    }

    product.name = name;
    product.description = description;
    product.price = Number(price);

    if (req.files && req.files.length > 0) {
      const newImagePaths = req.files.map((file) => `/uploads/${file.filename}`);
      // If existingImages were provided, merge them with new uploads
      if (existingImages) {
        const parsed = JSON.parse(existingImages);
        product.images = [...parsed, ...newImagePaths];
      } else {
        product.images = newImagePaths;
      }
      product.image = product.images[0];
    } else if (existingImages) {
      const parsed = JSON.parse(existingImages);
      product.images = parsed;
      if (parsed.length > 0) {
        product.image = parsed[0];
      }
    }

    await product.save();

    res.json({ success: true, message: "Product updated successfully", product });
  } catch (error) {
    console.error("Error updating product:", error);
    res.status(500).json({ success: false, message: "Failed to update product" });
  }
});

// Delete a product (only by the user who added it)
router.delete("/:id", requireAuth, async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: "Product not found" });
    }

    if (product.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: "Not authorized to delete this product" });
    }

    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "Product deleted successfully" });
  } catch (error) {
    console.error("Error deleting product:", error);
    res.status(500).json({ success: false, message: "Failed to delete product" });
  }
});

export default router;