import React, { useState, useEffect, useCallback } from 'react';
import './UserList.css';
import CreateCircleModal from '../modals/CreateCircleModal';
import Snackbar from '../common/Snackbar';
import { useSnackbar } from '../hooks/useSnackbar';
import { IconButton, Tooltip } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { isAdmin } from '../utils/authUtils';

const CirclesList = () => {
  const { snackbar, showSnackbar, closeSnackbar } = useSnackbar();

  const [circles, setCircles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [editCircle, setEditCircle] = useState(null);
  const [deletingCode, setDeletingCode] = useState(null);

  // Pagination state
  const [pageNumber, setPageNumber] = useState(1);
  const pageSize = 10;
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const adminUser = isAdmin();

  // Fetch circles with pagination
  const fetchCircles = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');

      const response = await fetch(
        `https://localhost:7215/api/Circles?pageNumber=${pageNumber}&pageSize=${pageSize}`,
        {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.clear();
          window.location.href = '/login';
          return;
        }
        throw new Error(`Failed to fetch circles: ${response.status}`);
      }

      const result = await response.json();

      setCircles(result.data || []);
      setTotalRecords(result.totalRecords || 0);
      setTotalPages(result.totalPages || 1);
    } catch (err) {
      console.error('Error fetching circles:', err);
      showSnackbar('Failed to load circles.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pageNumber, showSnackbar]);

  useEffect(() => {
    fetchCircles();
  }, [fetchCircles]);

  const handleCircleSaved = () => {
  setOpen(false);
  setEditCircle(null);
  if (pageNumber === 1) {
    fetchCircles(); // already on page 1, just refetch
  } else {
    setPageNumber(1); // this triggers useEffect → fetchCircles automatically
  }
};

  const handleCreateClick = () => {
    setEditCircle(null);
    setOpen(true);
  };

  const handleEditClick = (circle) => {
    setEditCircle(circle);
    setOpen(true);
  };

  const handleModalClose = () => {
    setOpen(false);
    setEditCircle(null);
  };

  const handleDeleteClick = async (circleCode) => {
    if (!window.confirm('Are you sure you want to delete this circle?')) return;

    setDeletingCode(circleCode);
    try {
      const token = localStorage.getItem('authToken');

      const response = await fetch(
        `https://localhost:7215/api/Circles/${circleCode}`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            ...(token && { Authorization: `Bearer ${token}` }),
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          showSnackbar('Session expired. Please login again.', 'error');
          localStorage.clear();
          window.location.href = '/login';
          return;
        }
        throw new Error(`Delete failed: ${response.status}`);
      }

      const updatedCircles = circles.filter(c => c.circleCode !== circleCode);
      setCircles(updatedCircles);
      setTotalRecords(prev => prev - 1);
      showSnackbar('Circle deleted successfully!', 'success');

      if (updatedCircles.length === 0 && pageNumber > 1) {
        setPageNumber(prev => prev - 1);
      }
    } catch (err) {
      console.error('Error deleting circle:', err);
      showSnackbar('Failed to delete circle.', 'error');
    } finally {
      setDeletingCode(null);
    }
  };

  return (
    <div className="user-list-container">
      <div className="user-list-header">
        <h2 className="user-count">Circles (Total: {totalRecords})</h2>
        {adminUser && (
          <button className="create-btn" onClick={handleCreateClick}>
            CREATE
          </button>
        )}
      </div>

      <div className="table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Code</th>
              <th>Region</th>
              <th>State</th>
              <th>Status</th>
              {adminUser && <th>Action</th>}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={adminUser ? 6 : 5} className="no-data">
                  Loading circles...
                </td>
              </tr>
            ) : circles.length > 0 ? (
              circles.map(circle => (
                <tr key={circle.circleCode}>
                  <td>{circle.circleName}</td>
                  <td>{circle.circleCode}</td>
                  <td>{circle.region}</td>
                  <td>{circle.state}</td>
                  <td>{circle.isActive ? 'Active' : 'Inactive'}</td>

                  {adminUser && (
                    <td>
                      <span className="action-icons">
                        <Tooltip title="Edit Circle">
                          <IconButton
                            className="mui-edit-btn"
                            size="small"
                            onClick={() => handleEditClick(circle)}
                          >
                            <EditOutlinedIcon />
                          </IconButton>
                        </Tooltip>

                        <Tooltip title="Delete Circle">
                          <IconButton
                            className="mui-delete-btn"
                            size="small"
                            onClick={() => handleDeleteClick(circle.circleCode)}
                            disabled={deletingCode === circle.circleCode}
                          >
                            {deletingCode === circle.circleCode ? '...' : <DeleteOutlineIcon />}
                          </IconButton>
                        </Tooltip>
                      </span>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={adminUser ? 6 : 5} className="no-data">
                  No circles found
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination */}
        {totalPages > 1 && (
          <>
            <div className="pagination">
              <button
                className="pagination-btn"
                disabled={pageNumber === 1}
                onClick={() => setPageNumber(prev => prev - 1)}
              >
                Prev
              </button>

              {[...Array(totalPages)].map((_, index) => {
                const page = index + 1;
                return (
                  <button
                    key={page}
                    className={`pagination-btn ${pageNumber === page ? 'active' : ''}`}
                    onClick={() => setPageNumber(page)}
                  >
                    {page}
                  </button>
                );
              })}

              <button
                className="pagination-btn"
                disabled={pageNumber === totalPages}
                onClick={() => setPageNumber(prev => prev + 1)}
              >
                Next
              </button>
            </div>

            <div className="pagination-info">
              Page {pageNumber} of {totalPages} | Total Records: {totalRecords}
            </div>
          </>
        )}
      </div>

      <CreateCircleModal
        isOpen={open}
        onClose={handleModalClose}
        onCircleCreated={handleCircleSaved}
        editCircle={editCircle}
      />

      <Snackbar
        message={snackbar.message}
        type={snackbar.type}
        isOpen={snackbar.isOpen}
        onClose={closeSnackbar}
      />
    </div>
  );
};

export default CirclesList;