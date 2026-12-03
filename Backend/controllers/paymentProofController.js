import pool from "../config/db.js";
import { unlink } from "fs/promises";

// Upload customer payment proof
export const uploadPaymentProof = async (req, res) => {
  try {
    const reservationId = req.params.reservationId;
    const customerId = req.customer.customer_id;

    // Check if an image was uploaded
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload your payment proof."
      });
    }

    // Check if the reservation belongs to the logged-in customer
    const [reservations] = await pool.query(
      `SELECT reservation_id
       FROM reservations
       WHERE reservation_id = ?
       AND customer_id = ?
       AND status = 'confirmed'`,
      [reservationId, customerId]
    );

    if (reservations.length === 0) {
      await unlink(req.file.path).catch(() => {});

      return res.status(403).json({
        success: false,
        message: "You can only upload payment proof for your own confirmed reservation."
      });
    }

    // Check existing payment record
    const [payments] = await pool.query(
      `SELECT payment_id, payment_status
       FROM reservation_payments
       WHERE reservation_id = ?`,
      [reservationId]
    );

    // Do not allow another upload if payment is already verified
    if (
      payments.length > 0 &&
      payments[0].payment_status === "paid"
    ) {
      await unlink(req.file.path).catch(() => {});

      return res.status(400).json({
        success: false,
        message: "This reservation has already been marked as paid."
      });
    }

    const paymentProof = req.file.filename;

    // Update existing payment record
    if (payments.length > 0) {
      await pool.query(
        `UPDATE reservation_payments
         SET payment_proof = ?,
             payment_status = 'pending_verification',
             admin_note = NULL,
             uploaded_at = NOW(),
             verified_at = NULL
         WHERE reservation_id = ?`,
        [paymentProof, reservationId]
      );

    } else {
      // Create a new payment record
      await pool.query(
        `INSERT INTO reservation_payments
         (reservation_id, payment_proof, payment_status, uploaded_at)
         VALUES (?, ?, 'pending_verification', NOW())`,
        [reservationId, paymentProof]
      );
    }

    return res.status(200).json({
      success: true,
      message: "Payment proof uploaded successfully!"
    });

  } catch (error) {
    console.error("Payment Proof Upload Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to upload payment proof."
    });
  }
};