// Navigation bar
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { USER_ROLES } from '../constants/roles';

const Navbar = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useAuth();
  const isResident = user?.role === USER_ROLES.RESIDENT;
  const isAdmin = user?.role === USER_ROLES.ADMIN;

  const isActive = (path) => {
    return location.pathname === path ? 'active' : '';
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/dashboard">Community Connect</Link>
      </div>
      <div className="nav-links">
        <Link to="/dashboard" className={isActive('/dashboard')}>Dashboard</Link>
        {isResident ? (
          <>
            <Link to="/complaints/new" className={isActive('/complaints/new')}>Complaints</Link>
            <Link to="/profile/me" className={isActive('/profile/me')}>Profile</Link>
            <Link to="/requests" className={isActive('/requests')}>Requests</Link>
            <Link to="/chatbot" className={isActive('/chatbot')}>Chatbot</Link>
          </>
        ) : null}
        {isAdmin ? (
          <>
            <Link to="/chatbot" className={isActive('/chatbot')}>Chatbot</Link>
            <Link to="/chatbot/setup" className={isActive('/chatbot/setup')}>Setup Chatbot</Link>
          </>
        ) : null}
      </div>
      <div className="nav-actions">
        <button 
          onClick={async () => {
            await logout();
            navigate('/auth');
          }}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: 'var(--text-color)',
            fontSize: '1rem',
            opacity: 0.8,
            transition: 'opacity 0.2s, color 0.2s',
            padding: 0
          }}
          onMouseEnter={(e) => {
            e.target.style.opacity = '1';
            e.target.style.color = 'var(--primary-accent)';
          }}
          onMouseLeave={(e) => {
            e.target.style.opacity = '0.8';
            e.target.style.color = 'var(--text-color)';
          }}
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
