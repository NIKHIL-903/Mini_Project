import React from 'react';
import { useAuth } from '../context/AuthContext';
import ResidentDashboard from './ResidentDashboard';
import ComplaintDashboard from './ComplaintDashboard';
import { USER_ROLES } from '../constants/roles';

const Dashboard = () => {
  const { user } = useAuth();

  if (user?.role === USER_ROLES.RESIDENT) {
    return <ResidentDashboard />;
  }

  return <ComplaintDashboard />;
};

export default Dashboard;
