import pool from '../config/db.js';

// Get dashboard summary from the database
export const getDashboardSummary = async () => {

  // Count all reservations
  const [totalReservations] = await pool.query(
    'SELECT COUNT(*) AS total FROM reservations'
  );

  // Count pending reservations
  const [pendingReservations] = await pool.query(
    "SELECT COUNT(*) AS total FROM reservations WHERE status = 'pending'"
  );

  // Count cleaning requests
  const [cleaningRequests] = await pool.query(
    'SELECT COUNT(*) AS total FROM cleaning_reports'
  );

  // Count maintenance reports
  const [maintenanceReports] = await pool.query(
    'SELECT COUNT(*) AS total FROM maintenance_reports'
  );

  // Return dashboard summary
  return {
    totalReservations: totalReservations[0].total,
    pendingReservations: pendingReservations[0].total,
    cleaningRequests: cleaningRequests[0].total,
    maintenanceReports: maintenanceReports[0].total
  };
};

// Get all reservation records with customer and payment information
export const getAllReservations = async () => {
  const [reservations] = await pool.query(`
    SELECT
      r.reservation_id,
      r.customer_id,
      c.name AS customer_name,
      c.email AS customer_email,
      c.contact_number,
      r.check_in,
      r.check_out,
      r.guests,
      r.special_requests,
      r.status,
      r.created_at,

      rp.payment_id,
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

    INNER JOIN customers c
      ON r.customer_id = c.customer_id

    LEFT JOIN reservation_payments rp
      ON r.reservation_id = rp.reservation_id

    ORDER BY r.created_at DESC
  `);

  return reservations;
};

// Update the status of a reservation
export const updateReservationStatus = async (reservationId, status) => {
  // Check if the reservation exists
  const [rows] = await pool.query(
    'SELECT reservation_id FROM reservations WHERE reservation_id = ?',
    [reservationId]
  );

  if (rows.length === 0) {
    return false;
  }

  // Update the reservation status
  await pool.query(
    'UPDATE reservations SET status = ? WHERE reservation_id = ?',
    [status, reservationId]
  );

  return true;
};

// Automatically create cleaning requests for reservations
// that have reached their checkout date
export const createAutomaticCleaningRequests = async () => {
  await pool.query(`
    INSERT INTO cleaning_reports (
      reservation_id,
      staff_id,
      description,
      status
    )
    SELECT
      r.reservation_id,
      NULL,
      'Automatic cleaning request after checkout',
      'pending'
    FROM reservations r
    WHERE r.check_out <= CURDATE()
      AND r.status IN ('confirmed', 'completed')
      AND NOT EXISTS (
        SELECT 1
        FROM cleaning_reports cr
        WHERE cr.reservation_id = r.reservation_id
      )
  `);
};

// Get all cleaning requests with room condition
export const getAllCleaningRequests = async () => {
  const [cleaningRequests] = await pool.query(`
    SELECT
      cr.cleaning_id,
      cr.reservation_id,
      c.name AS customer_name,
      c.email AS customer_email,
      r.check_in,
      r.check_out,
      r.guests,
      s.staff_id,
      s.name AS staff_name,
      cr.description,
      cr.room_condition,
      cr.status,
      cr.completed_at,
      cr.created_at
    FROM cleaning_reports cr
    INNER JOIN reservations r
      ON cr.reservation_id = r.reservation_id
    INNER JOIN customers c
      ON r.customer_id = c.customer_id
    LEFT JOIN staff s
      ON cr.staff_id = s.staff_id
    ORDER BY cr.created_at DESC
  `);

  return cleaningRequests;
};

// Assign a staff member to a cleaning request
export const assignStaffToCleaningRequest = async (cleaningId, staffId) => {

  // Check if the cleaning request exists
  const [cleaningRows] = await pool.query(
    'SELECT cleaning_id FROM cleaning_reports WHERE cleaning_id = ?',
    [cleaningId]
  );

  if (cleaningRows.length === 0) {
    return false;
  }

  // Check if the staff member exists
  const [staffRows] = await pool.query(
    'SELECT staff_id FROM staff WHERE staff_id = ?',
    [staffId]
  );

  if (staffRows.length === 0) {
    throw new Error('Staff member not found.');
  }

  // Save the assigned staff member
  await pool.query(
    'UPDATE cleaning_reports SET staff_id = ? WHERE cleaning_id = ?',
    [staffId, cleaningId]
  );

  return true;
};


// Update the cleaning task description
export const updateCleaningDescription = async (
  cleaningId,
  description
) => {

  // Check if the cleaning request exists
  const [cleaningRows] = await pool.query(
    'SELECT cleaning_id FROM cleaning_reports WHERE cleaning_id = ?',
    [cleaningId]
  );

  if (cleaningRows.length === 0) {
    return false;
  }

  // Save the updated cleaning description
  await pool.query(
    'UPDATE cleaning_reports SET description = ? WHERE cleaning_id = ?',
    [description, cleaningId]
  );

  return true;
};

// Get all maintenance reports submitted by staff
export const getAllMaintenanceReports = async () => {

  const [reports] = await pool.query(`
    SELECT
      mr.maintenance_id,
      mr.reservation_id,
      mr.staff_id,
      s.name AS staff_name,
      mr.issue_title,
      mr.description,
      mr.priority,
      mr.status,
      mr.admin_notes,
      mr.created_at,
      mr.resolved_at
    FROM maintenance_reports mr
    INNER JOIN staff s
      ON mr.staff_id = s.staff_id
    ORDER BY mr.created_at DESC
  `);

  return reports;
};

// Update maintenance report status and administrator notes
export const updateMaintenanceReport = async (
  maintenanceId,
  status,
  adminNotes
) => {
  const [result] = await pool.query(
    `UPDATE maintenance_reports
     SET
       status = ?,
       admin_notes = ?,
       resolved_at = CASE
         WHEN ? = 'resolved' THEN NOW()
         ELSE NULL
       END
     WHERE maintenance_id = ?`,
    [status, adminNotes, status, maintenanceId]
  );

  return result.affectedRows > 0;
};

// Verify or reject customer payment proof
export const updateReservationPaymentStatus = async (
  reservationId,
  paymentStatus,
  adminNote
) => {
  const [result] = await pool.query(
    `UPDATE reservation_payments
     SET
       payment_status = ?,
       admin_note = ?,
       verified_at = CASE
         WHEN ? = 'paid' THEN NOW()
         ELSE NULL
       END
     WHERE reservation_id = ?
       AND payment_status = 'pending_verification'
       AND payment_proof IS NOT NULL`,
    [paymentStatus, adminNote, paymentStatus, reservationId]
  );

  return result.affectedRows > 0;
};