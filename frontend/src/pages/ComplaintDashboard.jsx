import React, { useEffect, useMemo, useState } from 'react';
import { getComplaints, updateComplaintStatus } from '../api/api';
import { roleLabelMap } from '../constants/roles';
import { useAuth } from '../context/AuthContext';

const sortComplaints = (complaints) =>
  [...complaints].sort((first, second) => {
    const priorityOrder = { High: 0, Low: 1 };
    const priorityDiff = priorityOrder[first.priority] - priorityOrder[second.priority];
    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    return new Date(second.createdAt) - new Date(first.createdAt);
  });

const ComplaintDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('pending');
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState('');

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await getComplaints();
      setComplaints(res.data.data.complaints || []);
    } catch (error) {
      console.error(error);
      setComplaints([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const filteredComplaints = useMemo(() => {
    return sortComplaints(complaints.filter((complaint) => complaint.status === activeTab));
  }, [activeTab, complaints]);

  const handleComplete = async (complaintId) => {
    setUpdatingId(complaintId);
    try {
      await updateComplaintStatus(complaintId, 'completed');
      setComplaints((currentComplaints) =>
        currentComplaints.map((complaint) =>
          complaint._id === complaintId ? { ...complaint, status: 'completed' } : complaint
        )
      );
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to update complaint');
    } finally {
      setUpdatingId('');
    }
  };

  return (
    <div className="dashboard-wrapper">
      <div className="header mb-4">
        <h1>Complaint Dashboard</h1>
        <p>
          {user ? `${roleLabelMap[user.role] || user.role} queue` : 'Assigned complaints'}
        </p>
      </div>

      <div className="tabs">
        <div className={`tab ${activeTab === 'pending' ? 'active' : ''}`} onClick={() => setActiveTab('pending')}>
          Pending
        </div>
        <div className={`tab ${activeTab === 'completed' ? 'active' : ''}`} onClick={() => setActiveTab('completed')}>
          Completed
        </div>
      </div>

      {loading ? (
        <div className="card text-center p-4">Loading complaints...</div>
      ) : filteredComplaints.length === 0 ? (
        <div className="card text-center p-4 text-muted">No {activeTab} complaints for your role.</div>
      ) : (
        <div className="complaint-grid">
          {filteredComplaints.map((complaint) => (
            <article key={complaint._id} className="card complaint-card">
              <div className="complaint-card-header">
                <div>
                  <h3>{complaint.description.slice(0, 60)}{complaint.description.length > 60 ? '...' : ''}</h3>
                  <p className="text-sm text-muted">{complaint.category}</p>
                </div>
                <span className={`priority-badge ${complaint.priority === 'High' ? 'high' : 'low'}`}>
                  {complaint.priority}
                </span>
              </div>

              {complaint.image_url ? (
                <img className="complaint-image" src={complaint.image_url} alt={complaint.description} />
              ) : null}

              <div className="complaint-details">
                <p><strong>Sender:</strong> {complaint.resident_details.name}</p>
                <p><strong>Sender Flat:</strong> {complaint.resident_details.flat}</p>
                <p><strong>Sender Block:</strong> {complaint.resident_details.block}</p>
                <p><strong>Sender Floor:</strong> {complaint.resident_details.floor}</p>
              </div>

              {complaint.complaint_type === 'vehicle' ? (
                <div className="complaint-details complaint-highlight">
                  <p><strong>Plate Number:</strong> {complaint.plate_number || 'N/A'}</p>
                  <p><strong>Owner:</strong> {complaint.owner_details?.name || 'Unknown'}</p>
                  <p><strong>Owner Flat:</strong> {complaint.owner_details?.flat || 'N/A'}</p>
                  <p><strong>Owner Block:</strong> {complaint.owner_details?.block || 'N/A'}</p>
                </div>
              ) : null}

              <p className="complaint-description">{complaint.description}</p>

              {activeTab === 'pending' ? (
                <button
                  className="btn mt-2"
                  type="button"
                  onClick={() => handleComplete(complaint._id)}
                  disabled={updatingId === complaint._id}
                >
                  {updatingId === complaint._id ? 'Updating...' : 'Mark as Completed'}
                </button>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default ComplaintDashboard;
