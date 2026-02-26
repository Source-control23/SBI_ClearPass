import React, { useState, useEffect } from 'react';
import './CreateUserModal.css';
import Snackbar from '../common/Snackbar';
import { useSnackbar } from '../hooks/useSnackbar';

const CreateUserModal = ({ onClose, onUserCreated, editUser = null }) => {
  const { snackbar, showSnackbar, closeSnackbar } = useSnackbar();

  const isEditMode = !!editUser;

  // ── Form state ────────────────────────────────────────────────────────────
  const [formData, setFormData] = useState({
    username:   '',
    name:       '',
    email:      '',
    password:   '',
    role:       '',
    circleCode: '',
    tenantId:   'SBI-TENANT-1',
    isActive:   true,
  });

  const [userType,      setUserType]      = useState('');
  const [enableIP,      setEnableIP]      = useState(false);
  const [authorizedIP,  setAuthorizedIP]  = useState('');

  // ── Pre-fill on edit ──────────────────────────────────────────────────────
  useEffect(() => {
    if (editUser) {
      // Support both PascalCase (direct from API) and camelCase (transformed)
      const role = (editUser.Role ?? editUser.role ?? '').toLowerCase();
      const circleCode = editUser.CircleCode ?? editUser.circleCode ?? editUser.circle ?? '';
      const authorizedIPVal = editUser.AuthorizedIP ?? editUser.authorizedIP ?? '';
      setFormData({
        username:   editUser.Username  ?? editUser.username  ?? '',
        name:       editUser.Name      ?? editUser.name      ?? '',
        email:      editUser.Email     ?? editUser.email     ?? '',
        password:   '',
        role,
        circleCode: circleCode === 'N/A' ? '' : circleCode,
        tenantId:   'SBI-TENANT-1',
        isActive:   editUser.IsActive  ?? editUser.isActive  ?? true,
      });
      setUserType(role);
      const hasIP = authorizedIPVal && authorizedIPVal !== 'N/A';
      setEnableIP(!!hasIP);
      setAuthorizedIP(hasIP ? authorizedIPVal : '');
    } else {
      setFormData({
        username: '', name: '', email: '', password: '',
        role: '', circleCode: '', tenantId: 'SBI-TENANT-1', isActive: true,
      });
      setUserType('');
      setEnableIP(false);
      setAuthorizedIP('');
    }
  }, [editUser]);

  // ── Circles dropdown ──────────────────────────────────────────────────────
  const [circles,        setCircles]        = useState([]);
  const [loadingCircles, setLoadingCircles] = useState(false);

  // ── UI state ──────────────────────────────────────────────────────────────
  const [loading,          setLoading]          = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => { fetchCircles(); }, []);

  const fetchCircles = async () => {
    setLoadingCircles(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('https://localhost:7215/api/Circles', {
        method: 'GET',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) throw new Error(`Failed: ${response.status}`);

      const data = await response.json();
      const list = Array.isArray(data) ? data : (data.data ?? []);

      // Normalise to { code, name }
      setCircles(list.map(c => ({
        code: c.circleCode ?? c.code,
        name: c.circleName ?? c.name,
      })));
    } catch {
      // Fallback circles
      setCircles([
        { code: 'MUM',    name: 'Mumbai'     },
        { code: 'DEL',    name: 'Delhi'      },
        { code: 'CHD',    name: 'Chandigarh' },
        { code: 'BLR',    name: 'Bangalore'  },
        { code: 'HYD',    name: 'Hyderabad'  },
        { code: 'KOL',    name: 'Kolkata'    },
        { code: 'CHN',    name: 'Chennai'    },
        { code: 'PAT',    name: 'Patna'      },
        { code: 'GLOBAL', name: 'Global'     },
      ]);
    } finally {
      setLoadingCircles(false);
    }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
    if (validationErrors[field]) {
      setValidationErrors(prev => ({ ...prev, [field]: '' }));
    }
  };

  const handleUserTypeChange = (type) => {
    setUserType(type);
    setFormData(prev => ({ ...prev, role: type }));
    if (validationErrors.role) setValidationErrors(prev => ({ ...prev, role: '' }));
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validateForm = () => {
    const errors = {};
    if (!formData.username?.trim())  errors.username = 'Username is required';
    if (!formData.name?.trim())      errors.name     = 'Name is required';
    if (!formData.email?.trim()) {
      errors.email = 'Email is required';
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = 'Email is invalid';
    }
    if (!isEditMode && (!formData.password || formData.password.length < 6)) {
      errors.password = 'Password must be at least 6 characters';
    }
    if (!formData.role)  errors.role = 'User type is required';
    if (formData.role === 'circle' && !formData.circleCode) {
      errors.circleCode = 'Circle is required for Circle user type';
    }
    if (enableIP && !authorizedIP?.trim()) {
      errors.authorizedIP = 'Authorized IP is required when IP restriction is enabled';
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // ── Submit ────────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    if (!validateForm()) {
      showSnackbar('Please fill all required fields', 'warning');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        showSnackbar('No authentication token found. Please login again.', 'error');
        return;
      }

      if (isEditMode) {
        // ── PUT /api/SystemUsers/{id} ──────────────────────────────────────
        const userId = editUser.Id ?? editUser.id;
        const payload = {
          id:           userId,
          username:     formData.username,
          name:         formData.name,
          email:        formData.email,
          role:         formData.role,
          circleCode:   formData.role === 'circle' ? formData.circleCode : '',
          authorizedIP: enableIP && authorizedIP ? authorizedIP : null,
          tenantId:     formData.tenantId,
          isActive:     formData.isActive,
          ...(formData.password ? { password: formData.password } : {}),
        };

        const response = await fetch(
          `https://localhost:7215/api/SystemUsers/${userId}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type':  'application/json',
              'Authorization': `Bearer ${token}`,
            },
            body: JSON.stringify(payload),
          }
        );

        if (!response.ok) {
          const text   = await response.text();
          let result   = {};
          try { result = JSON.parse(text); } catch {}
          if (response.status === 401) {
            showSnackbar('Session expired. Please login again.', 'error');
            localStorage.clear();
            window.location.href = '/login';
            return;
          }
          if (response.status === 403) throw new Error('No permission to edit users.');
          if (response.status === 404) throw new Error('User not found.');
          throw new Error(result.message || `Failed to update user (${response.status})`);
        }

        showSnackbar('User updated successfully!', 'success');

      } else {
        // ── POST /api/SystemUsers ─────────────────────────────────────────
        const payload = {
          username:    formData.username,
          name:        formData.name,
          email:       formData.email,
          password:    formData.password,
          role:        formData.role,
          circleCode:  formData.role === 'circle' ? formData.circleCode : '',
          tenantId:    formData.tenantId,
          isActive:    formData.isActive,
          ...(enableIP && authorizedIP ? { authorizedIP } : {}),
        };

        const response = await fetch('https://localhost:7215/api/SystemUsers', {
          method: 'POST',
          headers: {
            'Content-Type':  'application/json',
            'Accept':        'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });

        const responseText = await response.text();
        let result = {};
        try { result = responseText ? JSON.parse(responseText) : {}; } catch { result = { message: responseText }; }

        if (!response.ok) {
          if (response.status === 401) {
            showSnackbar('Session expired. Please login again.', 'error');
            localStorage.clear();
            window.location.href = '/login';
            return;
          }
          if (response.status === 400) throw new Error(result.message || result.title || 'Invalid data provided.');
          if (response.status === 409) throw new Error('User already exists with this username or email.');
          throw new Error(result.message || `Failed to create user (${response.status})`);
        }

        showSnackbar('User created successfully!', 'success');
      }

      // ✅ Notify parent to refresh list, then close after snackbar
      if (onUserCreated) onUserCreated();
      setTimeout(() => {
        closeSnackbar();
        onClose();
      }, 1500);

    } catch (err) {
      console.error('Error saving user:', err);
      showSnackbar(err.message || 'Something went wrong. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="modal-backdrop" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>

          <h3>{isEditMode ? 'Edit User' : 'Create User'}</h3>

          <div className="form-grid">
            {/* Name */}
            <div className="form-field">
              <input
                placeholder="Name *"
                value={formData.name}
                onChange={(e) => handleInputChange('name', e.target.value)}
                className={validationErrors.name ? 'error' : ''}
                disabled={loading}
              />
              {validationErrors.name && <span className="error-text">{validationErrors.name}</span>}
            </div>

            {/* Username */}
            <div className="form-field">
              <input
                placeholder="Username *"
                value={formData.username}
                onChange={(e) => handleInputChange('username', e.target.value)}
                className={validationErrors.username ? 'error' : ''}
                disabled={loading}
              />
              {validationErrors.username && <span className="error-text">{validationErrors.username}</span>}
            </div>

            {/* Email */}
            <div className="form-field">
              <input
                placeholder="Email *"
                type="email"
                value={formData.email}
                onChange={(e) => handleInputChange('email', e.target.value)}
                className={validationErrors.email ? 'error' : ''}
                disabled={loading}
              />
              {validationErrors.email && <span className="error-text">{validationErrors.email}</span>}
            </div>

            {/* Password */}
            <div className="form-field">
              <input
                placeholder={isEditMode ? 'New Password (leave blank to keep current)' : 'Password *'}
                type="password"
                value={formData.password}
                onChange={(e) => handleInputChange('password', e.target.value)}
                className={validationErrors.password ? 'error' : ''}
                disabled={loading}
              />
              {validationErrors.password && <span className="error-text">{validationErrors.password}</span>}
            </div>

            {/* User Type */}
            <div className="form-field">
              <select
                value={formData.role}
                onChange={(e) => handleUserTypeChange(e.target.value)}
                className={validationErrors.role ? 'error' : ''}
                disabled={loading}
              >
                <option value="">User Type *</option>
                <option value="admin">Admin</option>
                <option value="circle">Circle</option>
                <option value="corporate">Corporate</option>
              </select>
              {validationErrors.role && <span className="error-text">{validationErrors.role}</span>}
            </div>

            {/* Circle — only for circle role */}
            {(userType === 'circle' || formData.role === 'circle') && (
              <div className="form-field">
                <select
                  value={formData.circleCode}
                  onChange={(e) => handleInputChange('circleCode', e.target.value)}
                  className={validationErrors.circleCode ? 'error' : ''}
                  disabled={loading || loadingCircles}
                >
                  <option value="">{loadingCircles ? 'Loading circles...' : 'Select Circle *'}</option>
                  {circles.map(circle => (
                    <option key={circle.code} value={circle.code}>
                      {circle.name} ({circle.code})
                    </option>
                  ))}
                </select>
                {validationErrors.circleCode && <span className="error-text">{validationErrors.circleCode}</span>}
              </div>
            )}
          </div>

          {/* IP Restriction */}
          <label className="checkbox" style={{ display: 'flex', alignItems: 'center', marginTop: '15px', gap: '8px', cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={enableIP}
              onChange={(e) => setEnableIP(e.target.checked)}
              disabled={loading}
            />
            Enable IP Restriction
          </label>

          {enableIP && (
            <div className="form-field" style={{ marginTop: '10px' }}>
              <input
                className={`ip-input ${validationErrors.authorizedIP ? 'error' : ''}`}
                placeholder="Authorized IP (e.g., 192.168.1.1)"
                value={authorizedIP}
                onChange={(e) => {
                  setAuthorizedIP(e.target.value);
                  if (validationErrors.authorizedIP)
                    setValidationErrors(prev => ({ ...prev, authorizedIP: '' }));
                }}
                disabled={loading}
              />
              {validationErrors.authorizedIP && (
                <span className="error-text">{validationErrors.authorizedIP}</span>
              )}
            </div>
          )}

          <div className="modal-actions">
            <button className="cancel" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button className="submit" onClick={handleSubmit} disabled={loading}>
              {loading
                ? (isEditMode ? 'Saving...'    : 'Creating...')
                : (isEditMode ? 'Save Changes' : 'Submit')
              }
            </button>
          </div>
        </div>
      </div>

      <Snackbar
        message={snackbar.message}
        type={snackbar.type}
        isOpen={snackbar.isOpen}
        onClose={closeSnackbar}
      />
    </>
  );
};

export default CreateUserModal;