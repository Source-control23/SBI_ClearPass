import React, { useState, useEffect } from 'react';
import './CreateUserModal.css';
import Snackbar from '../common/Snackbar';
import { useSnackbar } from '../hooks/useSnackbar';

const EMPTY_FORM = {
  circleCode: '',
  circleName: '',
  region: '',
  state: '',
  isActive: true,
};

const CreateCircleModal = ({ isOpen, onClose, onCircleCreated, editCircle = null }) => {
  const { snackbar, showSnackbar, closeSnackbar } = useSnackbar();

  const isEditMode = !!editCircle; // ← true when editing

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // ── Pre-fill form when editCircle is provided ──────────────────────────────
  useEffect(() => {
    if (!isOpen) return;
    if (editCircle) {
      setFormData({
        circleCode: editCircle.circleCode ?? '',
        circleName: editCircle.circleName ?? '',
        region:     editCircle.region     ?? '',
        state:      editCircle.state      ?? '',
        isActive:   editCircle.isActive   ?? true,
      });
    } else {
      setFormData(EMPTY_FORM);
    }
    setErrors({});
  }, [isOpen, editCircle]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
  };

  const validateForm = () => {
    const newErrors = {};
    if (!formData.circleCode.trim()) newErrors.circleCode = 'Circle Code is required';
    if (!formData.circleName.trim()) newErrors.circleName = 'Circle Name is required';
    if (!formData.region.trim())     newErrors.region     = 'Region is required';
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

      // ── Edit mode → PUT, Create mode → POST ───────────────────────────────
      const url    = isEditMode
        ? `https://localhost:7215/api/Circles/${editCircle.circleCode}`
        : 'https://localhost:7215/api/Circles';
      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${token}`,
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
        if (response.status === 403) {
          showSnackbar('You do not have permission to perform this action.', 'error');
          return;
        }
        throw new Error(errorData.message || `Failed to ${isEditMode ? 'update' : 'create'} circle`);
      }

      const result = await response.json().catch(() => ({}));

      setFormData(EMPTY_FORM);
      setErrors({});

      showSnackbar(`Circle ${isEditMode ? 'updated' : 'created'} successfully!`, 'success');
      if (onCircleCreated) onCircleCreated(result);

      setTimeout(() => {
        closeSnackbar();
        onClose();
      }, 1500);

    } catch (error) {
      console.error('Error saving circle:', error);
      if (error.message.includes('Failed to fetch')) {
        showSnackbar('Cannot connect to server. Please try again.', 'error');
      } else {
        showSnackbar(error.message || 'Failed to save circle', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="modal-backdrop" onClick={handleClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>

          {/* Title changes per mode */}
          <h3>{isEditMode ? 'Edit Circle' : 'Create Circle'}</h3>

          <form onSubmit={handleSubmit}>
            <div className="form-grid">
              <input
                type="text"
                name="circleCode"
                value={formData.circleCode}
                onChange={handleChange}
                placeholder="Circle Code *"
                className={errors.circleCode ? 'error' : ''}
                disabled={loading || isEditMode} // ← not editable in edit mode
              />
              <input
                type="text"
                name="circleName"
                value={formData.circleName}
                onChange={handleChange}
                placeholder="Circle Name *"
                className={errors.circleName ? 'error' : ''}
                disabled={loading}
              />
              <input
                type="text"
                name="region"
                value={formData.region}
                onChange={handleChange}
                placeholder="Region *"
                className={errors.region ? 'error' : ''}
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
              <button type="button" className="cancel" onClick={handleClose} disabled={loading}>
                Cancel
              </button>
              <button type="submit" className="submit" disabled={loading}>
                {loading
                  ? (isEditMode ? 'Saving...'    : 'Creating...')
                  : (isEditMode ? 'Save Changes' : 'Create Circle')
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

export default CreateCircleModal;