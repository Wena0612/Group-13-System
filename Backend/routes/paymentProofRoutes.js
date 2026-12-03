import express from "express";
import multer from "multer";
import path from "path";
import { randomUUID } from "crypto";

import customerAuthMiddleware from "../middleware/customerAuthMiddleware.js";
import {
  uploadPaymentProof
} from "../controllers/paymentProofController.js";

const router = express.Router();

// Save customer payment proof images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "uploadss/");
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const uniqueName = randomUUID() + extension;

    cb(null, uniqueName);
  }
});

// Accept image files only, with a 5 MB limit
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPG, PNG, and WEBP images are allowed."));
    }
  }
});

// Customer uploads payment proof
router.post(
  "/:reservationId/proof",
  customerAuthMiddleware,
  upload.single("paymentProof"),
  uploadPaymentProof
);

export default router;