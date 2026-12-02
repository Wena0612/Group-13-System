import React, { useState, useEffect } from 'react';
import AssignedCleaningTasks from './AssignedCleaningTask.jsx';
import MaintenanceReportForm from './MaintenanceReportForm.jsx';
import './StaffDashboard.css';
import StaffCleaningNotification from './StaffCleaningNotification.jsx';

function StaffDashboard({ staff }) {

    const [activeSection, setActiveSection] = useState('dashboard');
    const [selectedTaskId, setSelectedTaskId] = useState(null);

    // Cleaning Notification Count
    const [notificationCount, setNotificationCount] = useState(0);

const staffId = staff?.staff_id;
console.log('Staff ID:', staffId);

useEffect(() => {
    if (!staffId) return;

    const fetchNotificationCount = async () => {
        try {
            const response = await fetch(
                `http://localhost:3000/api/staff/cleaning-notifications/count/${staffId}`
            );

            const result = await response.json();

            if (result.success) {
                setNotificationCount(
                    Number(result.notificationCount) || 0
                );
            }
        } catch (error) {
            console.log('Error fetching notification count:', error);
        }
    };

    fetchNotificationCount();

    const interval = setInterval(fetchNotificationCount, 10000);

    return () => clearInterval(interval);

}, [staffId]);

    const goBack = () => {
        setActiveSection('dashboard');
    };
    const handleNotificationClick = async (cleaningId) => {
    try {
        await fetch(
            `http://localhost:3000/api/staff/cleaning-notifications/${cleaningId}/${staffId}/read`,
            {
                method: 'PUT'
            }
        );

        setNotificationCount(prev => Math.max(0, prev - 1));

    } catch (error) {
        console.log('Error marking notification as read:', error);
    }

    setSelectedTaskId(cleaningId);
    setActiveSection('tasks');
};

    const openCleaningTasks = async () => {
    try {
        const response = await fetch(
            `http://localhost:3000/api/staff/cleaning-notifications/${staffId}`
        );

        const result = await response.json();

        if (result.success) {
            for (const notification of result.notifications) {
                await fetch(
                    `http://localhost:3000/api/staff/cleaning-notifications/${notification.cleaning_id}/${staffId}/read`,
                    {
                        method: 'PUT'
                    }
                );
            }

            setNotificationCount(0);
        }
    } catch (error) {
        console.log('Error marking notifications as read:', error);
    }

    setActiveSection('tasks');
};

    return (
        <div className="staff-dashboard">

            {activeSection === 'dashboard' && (
                <>
                    <div className="staff-dashboard-header">
                        <h1>Bella Beach Resort</h1>
                        <h2>Welcome back, Staff!</h2>
                        <p>Staff Portal</p>
                    </div>
                    <StaffCleaningNotification
                    staff={staff}
                    onSelectNotification={handleNotificationClick}
                    />
                    
                    <div className="staff-dashboard-cards">

                        {/* Assigned Cleaning Tasks */}
                        <div
                            className="staff-dashboard-card"
                            onClick={openCleaningTasks}
                        >
                            {notificationCount > 0 && (
                                <span className="notification-badge">
                                    {notificationCount}
                                </span>
                            )}

                            <div className="staff-card-icon">🧹</div>
                            <h3>Assigned Cleaning Tasks</h3>
                            <span className="staff-card-arrow">→</span>
                        </div>

                        {/* Maintenance Reports */}
                        <div
                            className="staff-dashboard-card"
                            onClick={() => setActiveSection('maintenance')}
                        >
                            <div className="staff-card-icon">🔧</div>
                            <h3>Maintenance Reports</h3>
                            <span className="staff-card-arrow">→</span>
                        </div>

                    </div>
                </>
            )}

            {activeSection !== 'dashboard' && (
                <div className="staff-section-content">

                    <button
                        className="staff-back-button"
                        onClick={goBack}
                    >
                        ← Back
                    </button>

                    {activeSection === 'tasks' && (
                    <AssignedCleaningTasks
                    staff={staff}
                    selectedTaskId={selectedTaskId} />
                    )}
                    

                    {activeSection === 'maintenance' && (
                        <MaintenanceReportForm
                            staffId={staff?.staff_id}
                        />
                    )}

                </div>
            )}

        </div>
    );
}

export default StaffDashboard;
