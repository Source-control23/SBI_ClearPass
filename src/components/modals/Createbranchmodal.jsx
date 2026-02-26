import React, { useState, useEffect } from 'react';
import './CreateUserModal.css';
import Snackbar from '../common/Snackbar';
import { useSnackbar } from '../hooks/useSnackbar';

const EMPTY_FORM = {
  branchCode: '',
  branchName: '',
  circleCode: '',
  address: '',
  city: '',
  state: '',
  isActive: true,
};

const CreateBranchModal = ({ isOpen, onClose, onBranchCreated, editBranch }) => {
  const { snackbar, showSnackbar, closeSnackbar } = useSnackbar();

  const isEditMode = Boolean(editBranch);

  // ✅ ALL hooks declared unconditionally at the top
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [circles, setCircles] = useState([]);
  const [circlesLoading, setCirclesLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // ✅ Pre-fill form when editing
  useEffect(() => {
    if (!isOpen) return;
    if (isEditMode) {
      setFormData({
        branchCode: editBranch.branchCode ?? '',
        branchName: editBranch.branchName ?? '',
        circleCode: editBranch.circleCode ?? '',
        address:    editBranch.address    ?? '',
        city:       editBranch.city       ?? '',
        state:      editBranch.state      ?? '',
        isActive:   editBranch.isActive   ?? true,
      });
    } else {
      setFormData(EMPTY_FORM);
    }
    setErrors({});
  }, [isOpen, editBranch]);

  // ✅ Fetch circles when modal opens
  useEffect(() => {
    if (!isOpen) return;
    fetchCircles();
  }, [isOpen]);

  // ✅ Guard AFTER all hooks
  if (!isOpen) return null;

  const fetchCircles = async () => {
    setCirclesLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('https://localhost:7215/api/Circles', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { Authorization: `Bearer ${token}` }),
        },
      });

      if (!response.ok) throw new Error(`Failed to fetch circles: ${response.status}`);

      const data = await response.json();
      setCircles(Array.isArray(data) ? data : data.data ?? []);
    } catch (err) {
      console.error('Error fetching circles:', err);
      showSnackbar('Failed to load circles. Please try again.', 'error');
    } finally {
      setCirclesLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.branchCode.trim()) newErrors.branchCode = 'Branch Code is required';
    if (!formData.branchName.trim()) newErrors.branchName = 'Branch Name is required';
    if (!formData.circleCode.trim()) newErrors.circleCode = 'Circle is required';
    if (!formData.address.trim())    newErrors.address    = 'Address is required';
    if (!formData.city.trim())       newErrors.city       = 'City is required';
    if (!formData.state.trim())      newErrors.state      = 'State is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleClose = () => {
    setFormData(EMPTY_FORM);
    setErrors({});
    closeSnackbar();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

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

      // ── Edit: PUT /api/Branches/{branchCode}
      // ── Create: POST /api/Branches
      const url    = isEditMode
        ? `https://localhost:7215/api/Branches/${editBranch.branchCode}`
        : 'https://localhost:7215/api/Branches';
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        if (response.status === 401) {
          showSnackbar('Session expired. Please login again.', 'error');
          localStorage.clear();
          window.location.href = '/login';
          return;
        }
        throw new Error(
          errorData.message || `Failed to ${isEditMode ? 'update' : 'create'} branch`
        );
      }

      // PUT may return 204 No Content — handle gracefully
      const result = response.status !== 204
        ? await response.json().catch(() => ({}))
        : {};

      setFormData(EMPTY_FORM);
      setErrors({});

      showSnackbar(
        isEditMode ? 'Branch updated successfully!' : 'Branch created successfully!',
        'success'
      );

      if (onBranchCreated) onBranchCreated(result);

      setTimeout(() => {
        closeSnackbar();
        onClose();
      }, 1500);

    } catch (error) {
      console.error('Error saving branch:', error);
      if (error.message.includes('Failed to fetch')) {
        showSnackbar('Cannot connect to server. Please try again.', 'error');
      } else if (error.message.includes('401')) {
        showSnackbar('Session expired. Please login again.', 'error');
        localStorage.clear();
        window.location.href = '/login';
      } else {
        showSnackbar(
          error.message || `Failed to ${isEditMode ? 'update' : 'create'} branch`,
          'error'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="modal-backdrop" onClick={handleClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>

          <h3>{isEditMode ? 'Edit Branch' : 'Create Branch'}</h3>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <input
                type="text"
                name="branchCode"
                value={formData.branchCode}
                onChange={handleChange}
                placeholder="Branch Code *"
                className={errors.branchCode ? 'error' : ''}
                // Branch code is the PK — don't allow changing it in edit mode
                disabled={loading || isEditMode}
              />
              <input
                type="text"
                name="branchName"
                value={formData.branchName}
                onChange={handleChange}
                placeholder="Branch Name *"
                className={errors.branchName ? 'error' : ''}
                disabled={loading}
              />

              <select
                name="circleCode"
                value={formData.circleCode}
                onChange={handleChange}
                className={errors.circleCode ? 'error' : ''}
                disabled={loading || circlesLoading}
                style={{ gridColumn: '1 / -1' }}
              >
                <option value="">
                  {circlesLoading ? 'Loading circles...' : 'Select Circle *'}
                </option>
                {circles.map((circle) => (
                  <option key={circle.circleCode} value={circle.circleCode}>
                    {circle.circleName} ({circle.circleCode})
                  </option>
                ))}
              </select>

              <input
                type="text"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Address *"
                className={errors.address ? 'error' : ''}
                disabled={loading}
                style={{ gridColumn: '1 / -1' }}
              />

              <input
                type="text"
                name="city"
                value={formData.city}
                onChange={handleChange}
                placeholder="City *"
                className={errors.city ? 'error' : ''}
                disabled={loading}
              />
              <input
                type="text"
                name="state"
                value={formData.state}
                onChange={handleChange}
                placeholder="State *"
                className={errors.state ? 'error' : ''}
                disabled={loading}
              />


            </div>

            {Object.values(errors).some(Boolean) && (
              <div style={{ color: '#EF4444', fontSize: '0.8rem', marginBottom: '1rem' }}>
                {Object.values(errors).filter(Boolean).join(' · ')}
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="cancel"
                onClick={handleClose}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="submit"
                disabled={loading || circlesLoading}
              >
                {loading
                  ? isEditMode ? 'Updating...' : 'Creating...'
                  : isEditMode ? 'Update Branch' : 'Create Branch'
                }
              </button>
            </div>
          </form>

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

export default CreateBranchModal;