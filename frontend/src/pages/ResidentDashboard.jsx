import React, { useState, useEffect } from 'react';
import UserCard from '../components/UserCard';
import DomainSelector from '../components/DomainSelector';
import { getDiscoverUsers } from '../api/api';

const ResidentDashboard = () => {
  const [activeTab, setActiveTab] = useState('peers');
  const [selectedDomain, setSelectedDomain] = useState('');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      if (!selectedDomain) {
        setUsers([]);
        return;
      }

      setLoading(true);
      try {
        const type = activeTab === 'peers' ? 'peer' : 'mentor';
        const res = await getDiscoverUsers(selectedDomain, type, 1, 10);
        setUsers(res.data.data.users);
      } catch (err) {
        console.error(err);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();
  }, [selectedDomain, activeTab]);

  return (
    <div className="dashboard-wrapper">
      <div className="header mb-4">
        <h1>Resident Dashboard</h1>
        <p>Connect with neighbours and discover mentors in your community.</p>
      </div>

      <div className="tabs">
        <div
          className={`tab ${activeTab === 'peers' ? 'active' : ''}`}
          onClick={() => setActiveTab('peers')}
        >
          Find Peers
        </div>
        <div
          className={`tab ${activeTab === 'learners' ? 'active' : ''}`}
          onClick={() => setActiveTab('learners')}
        >
          Find Mentors
        </div>
      </div>

      <div className="card mb-4 dashboard-filter-card" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <div style={{ flex: 1 }}>
          <DomainSelector
            multiple={false}
            selectedDomains={selectedDomain ? [selectedDomain] : []}
            onChange={(domain) => setSelectedDomain(domain)}
          />
        </div>
        <p className="text-sm text-muted mb-1" style={{ flex: 1 }}>
          Select a domain to see {activeTab === 'peers' ? 'people with similar interests' : 'available mentors'}.
        </p>
      </div>

      {loading ? (
        <div className="text-center p-4">Loading...</div>
      ) : users.length > 0 ? (
        <div className="grid">
          {users.map((user) => (
            <UserCard key={user._id || user.id} user={user} />
          ))}
        </div>
      ) : (
        <div className="text-center p-4 card text-muted">
          {selectedDomain
            ? `No ${activeTab === 'peers' ? 'peers' : 'mentors'} found for ${selectedDomain}.`
            : 'Select a domain to get started.'}
        </div>
      )}
    </div>
  );
};

export default ResidentDashboard;
