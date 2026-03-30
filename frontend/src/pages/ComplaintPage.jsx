import React, { useEffect, useMemo, useState } from 'react';
import {
  confirmVehicleComplaint,
  createComplaint,
  getComplaints,
  previewVehicleComplaint,
} from '../api/api';

const sortComplaints = (complaints) =>
  [...complaints].sort((first, second) => {
    const statusOrder = { pending: 0, completed: 1 };
    const priorityOrder = { High: 0, Low: 1 };
    const statusDiff = statusOrder[first.status] - statusOrder[second.status];
    if (statusDiff !== 0) {
      return statusDiff;
    }

    const priorityDiff = priorityOrder[first.priority] - priorityOrder[second.priority];
    if (priorityDiff !== 0) {
      return priorityDiff;
    }

    return new Date(second.createdAt) - new Date(first.createdAt);
  });

const ComplaintPage = () => {
  const [activeTab, setActiveTab] = useState('general');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState(null);
  const [loading, setLoading] = useState(false);
  const [complaints, setComplaints] = useState([]);
  const [fetching, setFetching] = useState(true);

  const [vehicleDescription, setVehicleDescription] = useState('');
  const [vehicleImage, setVehicleImage] = useState(null);
  const [vehicleLoading, setVehicleLoading] = useState(false);
  const [vehicleConfirming, setVehicleConfirming] = useState(false);
  const [vehiclePreview, setVehiclePreview] = useState(null);

  const fetchComplaints = async () => {
    setFetching(true);
    try {
      const res = await getComplaints();
      setComplaints(res.data.data.complaints || []);
    } catch (error) {
      console.error(error);
      setComplaints([]);
    } finally {
      setFetching(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, []);

  const sortedComplaints = useMemo(() => sortComplaints(complaints), [complaints]);

  const resetVehicleForm = (formElement) => {
    setVehicleDescription('');
    setVehicleImage(null);
    setVehiclePreview(null);
    if (formElement) {
      formElement.reset();
    }
  };

  const handleGeneralSubmit = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;

    if (!description.trim()) {
      alert('Please add a description.');
      return;
    }

    const formData = new FormData();
    formData.append('description', description.trim());
    if (image) {
      formData.append('image', image);
    }

    setLoading(true);
    try {
      const res = await createComplaint(formData);
      setComplaints((currentComplaints) => sortComplaints([res.data.data, ...currentComplaints]));
      setDescription('');
      setImage(null);
      formElement.reset();
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to submit complaint');
    } finally {
      setLoading(false);
    }
  };

  const handleVehiclePreview = async (event) => {
    event.preventDefault();

    if (!vehicleDescription.trim()) {
      alert('Please add a detailed complaint description.');
      return;
    }

    if (!vehicleImage) {
      alert('Please upload a vehicle image with a visible number plate.');
      return;
    }

    const formData = new FormData();
    formData.append('description', vehicleDescription.trim());
    formData.append('image', vehicleImage);

    setVehicleLoading(true);
    try {
      const res = await previewVehicleComplaint(formData);
      setVehiclePreview(res.data.data);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to analyze vehicle image');
    } finally {
      setVehicleLoading(false);
    }
  };

  const handleVehicleConfirm = async (event) => {
    event.preventDefault();

    if (!vehiclePreview?.preview_token) {
      alert('Please analyze the vehicle image first.');
      return;
    }

    setVehicleConfirming(true);
    try {
      const res = await confirmVehicleComplaint(vehiclePreview.preview_token);
      setComplaints((currentComplaints) => sortComplaints([res.data.data, ...currentComplaints]));
      resetVehicleForm(event.currentTarget.form);
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Failed to submit vehicle complaint');
    } finally {
      setVehicleConfirming(false);
    }
  };

  return (
    <div className="dashboard-wrapper">
      <div className="header mb-4">
        <h1>Raise a Complaint</h1>
        <p>Choose a complaint type and submit it to the right team.</p>
      </div>

      <div className="tabs">
        <div className={`tab ${activeTab === 'general' ? 'active' : ''}`} onClick={() => setActiveTab('general')}>
          General Complaints
        </div>
        <div className={`tab ${activeTab === 'vehicle' ? 'active' : ''}`} onClick={() => setActiveTab('vehicle')}>
          Vehicle Complaints
        </div>
      </div>

      {activeTab === 'general' ? (
        <form className="card complaint-form mb-4" onSubmit={handleGeneralSubmit}>
          <label className="text-sm text-muted">Complaint Description</label>
          <textarea
            className="input-field"
            rows="5"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe the issue in a few clear sentences."
          />

          <label className="text-sm text-muted">Upload Image</label>
          <input
            className="input-field"
            type="file"
            accept="image/*"
            onChange={(event) => setImage(event.target.files?.[0] || null)}
          />
          <p className="text-sm text-muted" style={{ marginTop: '-0.5rem' }}>
            Optional. Add an image if it helps explain the issue.
          </p>

          <button className="btn" type="submit" disabled={loading}>
            {loading ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </form>
      ) : (
        <div className="card complaint-form mb-4">
          <form onSubmit={handleVehiclePreview}>
            <label className="text-sm text-muted">Vehicle Complaint Description</label>
            <textarea
              className="input-field"
              rows="5"
              value={vehicleDescription}
              onChange={(event) => setVehicleDescription(event.target.value)}
              placeholder="Describe what happened and why you are filing this complaint."
            />

            <label className="text-sm text-muted">Upload Vehicle Image</label>
            <input
              className="input-field"
              type="file"
              accept="image/*"
              onChange={(event) => {
                setVehicleImage(event.target.files?.[0] || null);
                setVehiclePreview(null);
              }}
            />
            <p className="text-sm text-muted" style={{ marginTop: '-0.5rem' }}>
              Required. Make sure the number plate is clearly visible.
            </p>

            <button className="btn" type="submit" disabled={vehicleLoading}>
              {vehicleLoading ? 'Analyzing Vehicle...' : 'Detect Vehicle & Preview Owner'}
            </button>
          </form>

          {vehiclePreview ? (
            <div className="vehicle-preview-card">
              <div className="header mb-2">
                <h2 style={{ fontSize: '1.2rem' }}>Preview</h2>
                <p>Review the extracted vehicle and owner details before submission.</p>
              </div>

              {vehiclePreview.image_url ? (
                <img className="complaint-image" src={vehiclePreview.image_url} alt="Vehicle complaint preview" />
              ) : null}

              <div className="complaint-details">
                <p><strong>Plate Number:</strong> {vehiclePreview.plate_number}</p>
                <p><strong>Priority:</strong> {vehiclePreview.priority}</p>
                <p><strong>Owner:</strong> {vehiclePreview.owner_name}</p>
                <p><strong>Flat:</strong> {vehiclePreview.flat}</p>
                <p><strong>Block:</strong> {vehiclePreview.block}</p>
              </div>

              {vehiclePreview.warning ? (
                <div className="vehicle-warning">{vehiclePreview.warning}. You can still submit this complaint.</div>
              ) : null}

              <div className="flex gap-2 complaint-action-row">
                <button className="btn secondary" type="button" onClick={() => setVehiclePreview(null)}>
                  Re-analyze
                </button>
                <button className="btn" type="button" disabled={vehicleConfirming} onClick={handleVehicleConfirm}>
                  {vehicleConfirming ? 'Submitting...' : 'Confirm & Submit Complaint'}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <div className="header mb-2">
        <h2 style={{ fontSize: '1.25rem' }}>Your Complaints</h2>
      </div>

      {fetching ? (
        <div className="card text-center p-4">Loading complaints...</div>
      ) : sortedComplaints.length === 0 ? (
        <div className="card text-center p-4 text-muted">No complaints submitted yet.</div>
      ) : (
        <div className="complaint-grid">
          {sortedComplaints.map((complaint) => (
            <article key={complaint._id} className="card complaint-card">
              <div className="complaint-card-header">
                <div>
                  <h3>{complaint.description.slice(0, 60)}{complaint.description.length > 60 ? '...' : ''}</h3>
                  <p className="text-sm text-muted">
                    {complaint.complaint_type === 'vehicle' ? 'vehicle complaint' : complaint.category}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                  <span className={`priority-badge ${complaint.priority === 'High' ? 'high' : 'low'}`}>{complaint.priority}</span>
                  <span className={`status-badge ${complaint.status}`}>{complaint.status}</span>
                </div>
              </div>
              {complaint.image_url ? (
                <img className="complaint-image" src={complaint.image_url} alt={complaint.description} />
              ) : null}
              {complaint.complaint_type === 'vehicle' ? (
                <div className="complaint-details">
                  <p><strong>Plate:</strong> {complaint.plate_number || 'N/A'}</p>
                  <p><strong>Owner:</strong> {complaint.owner_details?.name || 'Unknown'}</p>
                  <p><strong>Flat:</strong> {complaint.owner_details?.flat || 'N/A'}</p>
                  <p><strong>Block:</strong> {complaint.owner_details?.block || 'N/A'}</p>
                </div>
              ) : null}
              <p className="complaint-description">{complaint.description}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};

export default ComplaintPage;
