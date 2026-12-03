import React, { useEffect, useState } from "react";
import "./CustomerProfile.css";

function CustomerProfile({ customer, onBack }) {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    contact_number: ""
  });

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // Customer reservation records
  const [reservations, setReservations] = useState([]);
  const [reservationLoading, setReservationLoading] = useState(true);
  const [reservationError, setReservationError] = useState("");
  const [reservationMessage, setReservationMessage] = useState("");
  const [editingReservation, setEditingReservation] = useState(null);
  const [reservationSaving, setReservationSaving] = useState(false);

  // Payment proof states
  const [uploadingProof, setUploadingProof] = useState(false);
  const [proofMessage, setProofMessage] = useState("");

  // Retrieve customer profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await fetch(
          "http://localhost:3000/api/customers/profile",
          {
            headers: {
              Authorization: `Bearer ${customer.token}`
            }
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message);
        }

        setProfile(result.customer);

      } catch (error) {
        setMessage(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [customer.token]);

  // Retrieve customer's reservation records
  useEffect(() => {
    const fetchReservations = async () => {
      try {
        setReservationLoading(true);
        setReservationError("");

        const response = await fetch(
          "http://localhost:3000/api/reservations",
          {
            headers: {
              Authorization: `Bearer ${customer.token}`
            }
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || "Failed to retrieve reservations."
          );
        }

        setReservations(result.data || []);

      } catch (error) {
        setReservationError(error.message);
      } finally {
        setReservationLoading(false);
      }
    };

    fetchReservations();
  }, [customer.token]);

  // Format reservation dates
  const formatReservationDate = (date) => {
    const dateString = String(date).slice(0, 10);
    const [year, month, day] = dateString.split("-");

    return new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    ).toLocaleDateString("en-PH", {
      year: "numeric",
      month: "long",
      day: "numeric"
    });
  };

  // Open reservation update form
  const handleEditReservation = (reservation) => {
    setReservationMessage("");
    setReservationError("");

    setEditingReservation({
      ...reservation,
      check_in: String(reservation.check_in).slice(0, 10),
      check_out: String(reservation.check_out).slice(0, 10),
      special_requests: reservation.special_requests || ""
    });
  };

  // Update reservation
  const handleUpdateReservation = async (event) => {
    event.preventDefault();

    try {
      setReservationSaving(true);
      setReservationMessage("");
      setReservationError("");

      const response = await fetch(
        `http://localhost:3000/api/reservations/${editingReservation.reservation_id}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${customer.token}`
          },
          body: JSON.stringify({
            check_in: editingReservation.check_in,
            check_out: editingReservation.check_out,
            guests: Number(editingReservation.guests),
            special_requests: editingReservation.special_requests
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to update reservation.");
      }

      setReservationMessage("Reservation updated successfully!");
      setEditingReservation(null);

      const updatedResponse = await fetch(
        "http://localhost:3000/api/reservations",
        {
          headers: {
            Authorization: `Bearer ${customer.token}`
          }
        }
      );

      const updatedResult = await updatedResponse.json();

      if (updatedResponse.ok && updatedResult.success) {
        setReservations(updatedResult.data || []);
      }

    } catch (error) {
      setReservationError(error.message);
    } finally {
      setReservationSaving(false);
    }
  };

  // Cancel reservation
  const handleCancelReservation = async (reservationId) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this reservation?"
    );

    if (!confirmed) return;

    try {
      setReservationMessage("");
      setReservationError("");

      const response = await fetch(
        `http://localhost:3000/api/reservations/${reservationId}/cancel`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${customer.token}`
          }
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Failed to cancel reservation.");
      }

      setReservationMessage("Reservation cancelled successfully!");

      const updatedResponse = await fetch(
        "http://localhost:3000/api/reservations",
        {
          headers: {
            Authorization: `Bearer ${customer.token}`
          }
        }
      );

      const updatedResult = await updatedResponse.json();

      if (updatedResponse.ok && updatedResult.success) {
        setReservations(updatedResult.data || []);
      }

    } catch (error) {
      setReservationError(error.message);
    }
  };

  // Upload customer payment proof
  const handleUploadProof = async (reservationId, file) => {
    if (!file) return;

    // Allow image files only
    if (!file.type.startsWith("image/")) {
      setProofMessage("Please select an image file.");
      return;
    }

    try {
      setUploadingProof(true);
      setProofMessage("");

      const formData = new FormData();
      formData.append("paymentProof", file);

      const response = await fetch(
        `http://localhost:3000/api/payment-proofs/${reservationId}/proof`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${customer.token}`
          },
          body: formData
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || "Failed to upload payment proof."
        );
      }

      // Refresh reservation records after uploading
      const updatedResponse = await fetch(
        "http://localhost:3000/api/reservations",
        {
          headers: {
            Authorization: `Bearer ${customer.token}`
          }
        }
      );

      const updatedResult = await updatedResponse.json();

      if (!updatedResponse.ok || !updatedResult.success) {
        throw new Error("Uploaded, but failed to refresh reservation records.");
      }

      setReservations(updatedResult.data || []);
      setProofMessage("Payment proof uploaded successfully!");

    } catch (error) {
      setProofMessage(error.message);
    } finally {
      setUploadingProof(false);
    }
  };

  // Update customer profile
  const handleUpdateProfile = async () => {
    try {
      setSaving(true);
      setMessage("");

      const response = await fetch(
        "http://localhost:3000/api/customers/profile",
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${customer.token}`
          },
          body: JSON.stringify({
            name: profile.name,
            contact_number: profile.contact_number
          })
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message);
      }

      setProfile(result.customer);
      setMessage("Profile updated successfully!");

    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p>Loading profile...</p>;
  }

  return (
    <main className="customer-profile">
      <h1>My Profile</h1>

      {message && (
        <p
          style={{
            color: message === "Profile updated successfully!" ? "green" : "red",
            marginTop: "15px",
            marginBottom: "15px",
            fontWeight: "bold"
          }}
        >
          {message}
        </p>
      )}

      <div>
        <label>Name:</label>
        <input
          type="text"
          value={profile.name}
          onChange={(e) =>
            setProfile({
              ...profile,
              name: e.target.value
            })
          }
        />
      </div>

      <div>
        <label>Email:</label>
        <input
          type="email"
          value={profile.email}
          readOnly
        />
      </div>

      <div>
        <label>Contact Number:</label>
        <input
          type="text"
          value={profile.contact_number}
          onChange={(e) =>
            setProfile({
              ...profile,
              contact_number: e.target.value
            })
          }
        />
      </div>

      <button onClick={handleUpdateProfile} disabled={saving}>
        {saving ? "Saving..." : "Save Changes"}
      </button>

      {/* Customer Reservation Records */}
      <section className="customer-reservations">
        <h2>My Reservations</h2>
        <p>View and manage your reservation records.</p>

        {reservationMessage && (
          <p className="reservation-success">
            {reservationMessage}
          </p>
        )}

        {reservationError && (
          <p className="reservation-error">
            {reservationError}
          </p>
        )}

        {proofMessage && (
          <p className="reservation-success">
            {proofMessage}
          </p>
        )}

        {reservationLoading && (
          <p>Loading reservations...</p>
        )}

        {!reservationLoading && reservations.length === 0 && (
          <p>You have no reservation records yet.</p>
        )}

        {!reservationLoading && reservations.length > 0 && (
          <div className="customer-reservation-table-container">
            <table className="customer-reservation-table">
              <thead>
                <tr>
                  <th>Reservation ID</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Guests</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {reservations.map((reservation) => (
                  <tr key={reservation.reservation_id}>
                    <td>{reservation.reservation_id}</td>
                    <td>{formatReservationDate(reservation.check_in)}</td>
                    <td>{formatReservationDate(reservation.check_out)}</td>
                    <td>{reservation.guests}</td>

                    <td>
                      <span className={`reservation-status ${reservation.status?.toLowerCase()}`}>
                        {reservation.status}
                      </span>
                    </td>

                    <td>
                      {reservation.status === "pending" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEditReservation(reservation)}
                          >
                            Update
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              handleCancelReservation(reservation.reservation_id)
                            }
                          >
                            Cancel
                          </button>
                        </>
                      ) : reservation.status === "confirmed" ? (
                        <div>
                          <label>
                            Upload Payment Proof
                            <input
                              type="file"
                              accept="image/*"
                              disabled={uploadingProof}
                              onChange={(e) => {
                                const file = e.target.files[0];

                                if (file) {
                                  handleUploadProof(
                                    reservation.reservation_id,
                                    file
                                  );
                                }

                                e.target.value = "";
                              }}
                            />
                          </label>
                        </div>
                      ) : (
                        <span>Not available</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Reservation Update Form */}
        {editingReservation && (
          <form
            className="reservation-update-form"
            onSubmit={handleUpdateReservation}
          >
            <h3>
              Update Reservation #{editingReservation.reservation_id}
            </h3>

            <label>Check-in Date</label>
            <input
              type="date"
              value={editingReservation.check_in}
              min={new Date().toLocaleDateString("en-CA")}
              onChange={(e) =>
                setEditingReservation({
                  ...editingReservation,
                  check_in: e.target.value
                })
              }
              required
            />

            <label>Check-out Date</label>
            <input
              type="date"
              value={editingReservation.check_out}
              min={editingReservation.check_in}
              onChange={(e) =>
                setEditingReservation({
                  ...editingReservation,
                  check_out: e.target.value
                })
              }
              required
            />

            <label>Number of Guests</label>
            <input
              type="number"
              min="1"
              value={editingReservation.guests}
              onChange={(e) =>
                setEditingReservation({
                  ...editingReservation,
                  guests: e.target.value
                })
              }
              required
            />

            <label>Special Requests</label>
            <textarea
              value={editingReservation.special_requests}
              onChange={(e) =>
                setEditingReservation({
                  ...editingReservation,
                  special_requests: e.target.value
                })
              }
            />

            <button type="submit" disabled={reservationSaving}>
              {reservationSaving ? "Saving..." : "Save Reservation"}
            </button>

            <button
              type="button"
              onClick={() => setEditingReservation(null)}
              disabled={reservationSaving}
            >
              Cancel Editing
            </button>
          </form>
        )}
      </section>

      <button onClick={onBack}>
        Back to Dashboard
      </button>
    </main>
  );
}

export default CustomerProfile;
