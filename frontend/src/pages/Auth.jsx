import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { checkOrgCode } from '../api/api';
import { ROLE_OPTIONS, USER_ROLES } from '../constants/roles';

const Auth = () => {
  const navigate = useNavigate();
  const { login, register } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  
  // Login State
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState(USER_ROLES.RESIDENT);
  
  // New User State
  const [orgCode, setOrgCode] = useState('');
  const [orgCodeError, setOrgCodeError] = useState('');
  const [isCheckingOrg, setIsCheckingOrg] = useState(false);
  const [staffForm, setStaffForm] = useState({
    userId: '',
    name: '',
    email: '',
    password: '',
    orgCode: '',
  });

  const handleRoleChange = (event) => {
    setSelectedRole(event.target.value);
    setOrgCodeError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await login({ identifier, password, role: selectedRole });
      navigate('/dashboard');
    } catch (err) {
      console.error(err);
      alert(err.response?.data?.message || 'Login failed');
    }
  };

  const handleNewUser = async (e) => {
    e.preventDefault();
    setOrgCodeError('');
    if (!orgCode) {
      setOrgCodeError('Organization Code is required');
      return;
    }
    
    setIsCheckingOrg(true);
    try {
      const res = await checkOrgCode(orgCode);
      if (res.data?.data?.valid) {
        navigate('/register', { state: { orgCode, role: USER_ROLES.RESIDENT } });
      } else {
        setOrgCodeError('Invalid Organization Code. Please try again.');
      }
    } catch (error) {
      console.error(error);
      setOrgCodeError('Error validating organization code');
    } finally {
      setIsCheckingOrg(false);
    }
  };

  const handleStaffRegistration = async (event) => {
    event.preventDefault();

    const formData = new FormData();
    formData.append('userId', staffForm.userId);
    formData.append('name', staffForm.name);
    formData.append('email', staffForm.email);
    formData.append('password', staffForm.password);
    formData.append('orgCode', staffForm.orgCode);
    formData.append('role', selectedRole);

    try {
      await register(formData);
      navigate('/dashboard');
    } catch (error) {
      console.error(error);
      alert(error.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <div className="page-wrapper" style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="card p-4" style={{ width: '100%', maxWidth: '500px' }}>
        <div className="text-center mb-4">
          <h1 style={{ color: 'var(--primary-accent)', fontSize: '2.2rem', marginBottom: '0.5rem', fontWeight: 'bold' }}>
            Community Connect
          </h1>
          <p className="text-muted" style={{ fontSize: '1.1rem', marginBottom: '1.5rem' }}>
            An AI-driven residential platform for complaints, vehicle identification, and community coordination
          </p>
          <h2 style={{ fontSize: '1.4rem', fontWeight: '500', color: '#fff' }}>
            {isLogin ? 'Welcome Back' : 'Join Your Community'}
          </h2>
        </div>

        <div className="mb-4">
          <label className="text-sm text-muted">Role</label>
          <select className="input-field" value={selectedRole} onChange={handleRoleChange}>
            {ROLE_OPTIONS.map((role) => (
              <option key={role.value} value={role.value}>
                {role.label}
              </option>
            ))}
          </select>
        </div>
        
        <div className="flex justify-center gap-2 mb-4">
          <button 
            className={`btn ${isLogin ? '' : 'secondary'}`} 
            onClick={() => setIsLogin(true)}
            style={{ width: 'auto', padding: '0.5rem 1.5rem' }}
            type="button"
          >
            Login
          </button>
          <button 
            className={`btn ${!isLogin ? '' : 'secondary'}`} 
            onClick={() => setIsLogin(false)}
            style={{ width: 'auto', padding: '0.5rem 1.5rem' }}
            type="button"
          >
            New User
          </button>
        </div>

        {isLogin ? (
          <form onSubmit={handleLogin} className="flex-col gap-2">
            <div>
              <input 
                className="input-field" 
                type="text" 
                placeholder="Email or User ID" 
                style={{ padding: '0.8rem' }}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>
            <div>
              <input 
                className="input-field" 
                type="password" 
                placeholder="Password"
                style={{ padding: '0.8rem' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button className="btn mt-2" type="submit" style={{ padding: '0.8rem' }}>Login</button>
          </form>
        ) : (
          <form onSubmit={selectedRole === USER_ROLES.RESIDENT ? handleNewUser : handleStaffRegistration} className="flex-col gap-2">
            <div>
              <p className="text-sm text-muted mb-2 text-center">
                {selectedRole === USER_ROLES.RESIDENT
                  ? "Enter your community's residential access code to continue resident registration."
                  : 'Create a staff account with your residential access code.'}
              </p>
              {selectedRole === USER_ROLES.RESIDENT ? (
                <>
                  <input 
                    className="input-field" 
                    type="text" 
                    placeholder="Residential Access Code"
                    style={{ padding: '0.8rem', borderColor: orgCodeError ? '#f87171' : undefined }}
                    value={orgCode}
                    onChange={(e) => {
                      setOrgCode(e.target.value);
                      setOrgCodeError('');
                    }}
                    required
                  />
                  {orgCodeError && <p className="text-sm mt-1 text-center" style={{ color: '#f87171', margin: '0' }}>{orgCodeError}</p>}
                </>
              ) : (
                <>
                  <input
                    className="input-field"
                    type="text"
                    placeholder="User ID"
                    value={staffForm.userId}
                    onChange={(e) => setStaffForm((current) => ({ ...current, userId: e.target.value }))}
                    required
                  />
                  <input
                    className="input-field"
                    type="text"
                    placeholder="Full Name"
                    value={staffForm.name}
                    onChange={(e) => setStaffForm((current) => ({ ...current, name: e.target.value }))}
                    required
                  />
                  <input
                    className="input-field"
                    type="email"
                    placeholder="Email"
                    value={staffForm.email}
                    onChange={(e) => setStaffForm((current) => ({ ...current, email: e.target.value }))}
                    required
                  />
                  <input
                    className="input-field"
                    type="password"
                    placeholder="Password"
                    value={staffForm.password}
                    onChange={(e) => setStaffForm((current) => ({ ...current, password: e.target.value }))}
                    required
                  />
                  <input
                    className="input-field"
                    type="text"
                    placeholder="Residential Access Code"
                    style={{ borderColor: orgCodeError ? '#f87171' : undefined }}
                    value={staffForm.orgCode}
                    onChange={(e) => {
                      setStaffForm((current) => ({ ...current, orgCode: e.target.value }));
                      setOrgCodeError('');
                    }}
                    required
                  />
                  {orgCodeError && <p className="text-sm mt-1 text-center" style={{ color: '#f87171', margin: '0' }}>{orgCodeError}</p>}
                </>
              )}
            </div>
            {selectedRole === USER_ROLES.RESIDENT ? (
              <>
                <button className="btn mt-2" type="submit" disabled={isCheckingOrg} style={{ padding: '0.8rem' }}>
                  {isCheckingOrg ? 'Validating...' : 'Continue Registration'}
                </button>
                <div className="mt-4 text-center">
                  <p className="text-sm text-muted mb-1">
                    Don't have an organization code?
                  </p>
                  <Link to="/register-org" style={{ color: 'var(--primary-accent)' }}>
                    Register your organization
                  </Link>
                </div>
              </>
            ) : (
              <button className="btn mt-2" type="submit" style={{ padding: '0.8rem' }}>
                Create Staff Account
              </button>
            )}
          </form>
        )}
      </div>
    </div>
  );
};

export default Auth;
