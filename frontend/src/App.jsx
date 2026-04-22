import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Auth from './pages/Auth';
import RegisterOrg from './pages/RegisterOrg';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import Requests from './pages/Requests';
import Message from './pages/Message';
import UpdateProfile from './pages/UpdateProfile';
import ComplaintPage from './pages/ComplaintPage';
import ChatbotPage from './pages/ChatbotPage';
import ChatbotSetupPage from './pages/ChatbotSetupPage';
import { USER_ROLES } from './constants/roles';

const AppContent = () => {
  const location = useLocation();
  const hideNavbarPaths = ['/', '/auth', '/register-org', '/register'];
  const showNavbar = !hideNavbarPaths.includes(location.pathname);

  return (
    <>
      {showNavbar && <Navbar />}
      <div className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/auth" />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/register-org" element={<RegisterOrg />} />
          <Route path="/register" element={<Register />} />
          
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/chatbot" element={<ChatbotPage />} />
            <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.ADMIN]} />}>
              <Route path="/chatbot/setup" element={<ChatbotSetupPage />} />
            </Route>
            <Route element={<ProtectedRoute allowedRoles={[USER_ROLES.RESIDENT]} />}>
              <Route path="/complaints/new" element={<ComplaintPage />} />
              <Route path="/profile/:id" element={<Profile />} />
              <Route path="/update-profile" element={<UpdateProfile />} />
              <Route path="/requests" element={<Requests />} />
              <Route path="/message/:id" element={<Message />} />
            </Route>
          </Route>
        </Routes>
      </div>
    </>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;
