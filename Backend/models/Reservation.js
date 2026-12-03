import pool from "../config/db.js";

const Reservation = {

  // Create new reservation
  async create(reservationData) {
    const {
      customer_id,
      check_in,
      check_out,
      guests,
      special_requests
    } = reservationData;

    const [result] = await pool.query(
      `INSERT INTO reservations
       (customer_id, check_in, check_out, guests, special_requests, status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        customer_id,
        check_in,
        check_out,
        guests,
        special_requests,
        "pending"
      ]
    );

    return result.insertId;
  },

  // Retrieve reservations and payment information
  async findByCustomerId(customerId) {
    const [rows] = await pool.query(
      `SELECT
          r.reservation_id,
          r.check_in,
          r.check_out,
          r.guests,
          r.special_requests,
          r.status,
          rp.payment_proof,
          CASE
            WHEN r.status = 'confirmed'
            THEN COALESCE(rp.payment_status, 'awaiting_payment')
            ELSE 'not_applicable'
          END AS payment_status,
          rp.admin_note,
          rp.uploaded_at,
          rp.verified_at
       FROM reservations r
       LEFT JOIN reservation_payments rp
         ON r.reservation_id = rp.reservation_id
       WHERE r.customer_id = ?
       ORDER BY r.check_in DESC`,
      [customerId]
    );

    return rows;
  },

  // Find a reservation owned by a specific customer
  async findByIdAndCustomerId(reservationId, customerId) {
    const [rows] = await pool.query(
      `SELECT reservation_id, check_in, check_out, guests,
              special_requests, status
       FROM reservations
       WHERE reservation_id = ? AND customer_id = ?`,
      [reservationId, customerId]
    );

    return rows[0];
  },

  // Update only pending reservations owned by the customer
  async updatePendingByIdAndCustomerId(
    reservationId,
    customerId,
    reservationData
  ) {
    const {
      check_in,
      check_out,
      guests,
      special_requests
    } = reservationData;

    const [result] = await pool.query(
      `UPDATE reservations
       SET check_in = ?, check_out = ?, guests = ?,
           special_requests = ?
       WHERE reservation_id = ?
         AND customer_id = ?
         AND status = 'pending'`,
      [
        check_in,
        check_out,
        guests,
        special_requests,
        reservationId,
        customerId
      ]
    );

    return result.affectedRows;
  },

  // Cancel only pending reservations owned by the customer
  async cancelPendingByIdAndCustomerId(reservationId, customerId) {
    const [result] = await pool.query(
      `UPDATE reservations
       SET status = 'cancelled'
       WHERE reservation_id = ?
         AND customer_id = ?
         AND status = 'pending'`,
      [reservationId, customerId]
    );

    return result.affectedRows;
  }

};

export default Reservation;