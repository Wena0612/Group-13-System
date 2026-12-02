import React, { useEffect, useState } from 'react';
import './AssignedCleaningTask.css';

import CleaningTaskStatus from './CleaningTaskStatus';
import CleaningReportForm from './CleaningReportForm';

function AssignedCleaningTasks({ staff, selectedTaskId }) {

    const [tasks, setTasks] = useState([]);
    const [expandedReportTaskId, setExpandedReportTaskId] = useState(null);

    const staffId = staff?.staff_id;

    useEffect(() => {
        if (!selectedTaskId || tasks.length === 0) return;

        const selectedTask = document.getElementById(
            `cleaning-task-${selectedTaskId}`
        );

        if (selectedTask) {
            selectedTask.scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });
        }
    }, [selectedTaskId, tasks]);

    // Get assigned cleaning tasks
    useEffect(() => {

        if (!staffId) return;

        fetch(`http://localhost:3000/api/staff/cleaning-tasks/${staffId}`)
            .then(response => response.json())
            .then(result => {
                if (result.success) {
                    setTasks(result.data || []);
                }
            })
            .catch(error => {
                console.log('Error fetching cleaning tasks:', error);
            });

    }, [staffId]);

    return (
        <div className="assigned-tasks-page">

            {/* Assigned Cleaning Tasks */}
            <div className="staff-task-section">

                <h2>Assigned Cleaning Tasks</h2>

                <p>View your assigned cleaning tasks below.</p>

                {/* Summary Cards */}
                <div className="dashboard-cards">

                    <div className="dashboard-card">
                        <h3>Total Tasks</h3>
                        <h2>{tasks.length}</h2>
                    </div>

                    <div className="dashboard-card">
                        <h3>Pending Tasks</h3>
                        <h2>
                            {tasks.filter(task =>
                                task.status?.toLowerCase() === 'pending'
                            ).length}
                        </h2>
                    </div>

                </div>

                {/* Cleaning Task Table */}
                <h2>Cleaning Task List</h2>

                <p>Tasks assigned to you by the Admin.</p>

                <div className="staff-table-wrapper">

                    <table className="staff-task-table">

                        <thead>
                            <tr>
                                <th>Task ID</th>
                                <th>Customer</th>
                                <th>Reservation ID</th>
                                <th>Request Date</th>
                                <th>Task Details</th>
                                <th>Current Status</th>
                                <th>Update Status</th>
                                <th>Room Condition</th>
                            </tr>
                        </thead>

                        <tbody>
                            {tasks.length > 0 ? (
                                tasks.map(task => (
                                    <React.Fragment key={task.cleaning_id}>

                                        <tr
                                            id={`cleaning-task-${task.cleaning_id}`}
                                        >

                                            <td>{task.cleaning_id}</td>
                                            <td>{task.customer_name}</td>
                                            <td>{task.reservation_id}</td>

                                            <td>
                                                {task.request_date
                                                    ? new Date(task.request_date).toLocaleDateString('en-GB', {
                                                        timeZone: 'Asia/Manila'
                                                    })
                                                    : 'N/A'
                                                }
                                            </td>

                                            <td>{task.description}</td>

                                            <CleaningTaskStatus
                                                task={task}
                                                staffId={staffId}
                                                onCancel={() => setExpandedReportTaskId(null)}
                                            />

                                            <td>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setExpandedReportTaskId(
                                                            expandedReportTaskId === task.cleaning_id
                                                                ? null
                                                                : task.cleaning_id
                                                        )
                                                    }
                                                >
                                                    {expandedReportTaskId === task.cleaning_id
                                                        ? 'Close Report'
                                                        : 'Room Condition Report'
                                                    }
                                                </button>
                                            </td>

                                        </tr>

                                        {/* Cleaning Report Form */}
                                        {expandedReportTaskId === task.cleaning_id && (
                                            <tr>
                                                <td colSpan="8">
                                                    <CleaningReportForm
                                                        task={task}
                                                        staffId={staffId}
                                                    />
                                                </td>
                                            </tr>
                                        )}

                                    </React.Fragment>
                                ))
                            ) : (
                                <tr>
                                    <td
                                        colSpan="8"
                                        className="staff-no-tasks"
                                    >
                                        No assigned cleaning tasks.
                                    </td>
                                </tr>
                            )}
                        </tbody>

                    </table>

                </div>

            </div>

        </div>
    );
}

export default AssignedCleaningTasks;
