import React, { useState, useEffect, useCallback } from 'react';
import './UserList.css';
import Snackbar from '../common/Snackbar';
import { useSnackbar } from '../hooks/useSnackbar';
import { IconButton, Tooltip } from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import CreateBranchModal from '../modals/Createbranchmodal';
import { isAdmin, isCorporate } from '../utils/authUtils';

const BranchesList = () => {
  const { snackbar, showSnackbar, closeSnackbar } = useSnackbar();

  const [branches, setBranches]     = useState([]);
  const [loading, setLoading]       = useState(false);
  const [open, setOpen]             = useState(false);
  const [editBranch, setEditBranch] = useState(null);
  const [deletingCode, setDeletingCode] = useState(null);

  // ── Role flags ────────────────────────────────────────────────────────────
  const adminUser  = isAdmin();
  const canCreate  = adminUser || isCorporate();
  const canEdit    = adminUser || isCorporate();
  const canDelete  = adminUser;
  const showAction = canCreate || canEdit || canDelete;

  // ── Pagination ────────────────────────────────────────────────────────────
  const [pageNumber, setPageNumber]     = useState(1);
  const pageSize                        = 10;
  const [totalRecords, setTotalRecords] = useState(0);
  const [totalPages, setTotalPages]     = useState(1);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchBranches = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(
        `https://localhost:7215/api/Branches?pageNumber=${pageNumber}&pageSize=${pageSize}`,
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
        throw new Error(`Failed to fetch branches: ${response.status}`);
      }

      const result = await response.json();
      setBranches(result.data ?? []);
      setTotalRecords(result.totalRecords ?? 0);
      setTotalPages(result.totalPages ?? 1);
    } catch (err) {
      console.error('Error fetching branches:', err);
      showSnackbar('Failed to load branches. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pageNumber, showSnackbar]);

  useEffect(() => {
    fetchBranches();
  }, [fetchBranches]);

  // ── Modal handlers ────────────────────────────────────────────────────────
 const handleBranchSaved = () => {
  setOpen(false);
  setEditBranch(null);
  if (pageNumber === 1) {
    fetchBranches();
  } else {
    setPageNumber(1); // triggers useEffect → auto fetches
  }
};

  const handleCreateClick = () => {
    setEditBranch(null);
    setOpen(true);
  };

  const handleEditClick = (branch) => {
    setEditBranch(branch);
    setOpen(true);
  };

  const handleModalClose = () => {
    setOpen(false);
    setEditBranch(null);
  };

  // ── Delete with window.confirm ────────────────────────────────────────────
  const handleDeleteClick = async (branchCode) => {
    if (!window.confirm('Are you sure you want to delete this branch?')) return;

    setDeletingCode(branchCode);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(
        `https://localhost:7215/api/Branches/${branchCode}`,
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

      showSnackbar('Branch deleted successfully!', 'success');

      // If last item on page > go back one page, else re-fetch current page
      const remaining = branches.filter(b => b.branchCode !== branchCode);
      if (remaining.length === 0 && pageNumber > 1) {
        setPageNumber(prev => prev - 1);
      } else {
        fetchBranches();
      }
    } catch (err) {
      console.error('Error deleting branch:', err);
      showSnackbar('Failed to delete branch. Please try again.', 'error');
    } finally {
      setDeletingCode(null);
    }
  };

  // ── Pagination helpers (same pattern as UserList) ─────────────────────────
  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else if (pageNumber <= 3) {
      pages.push(1, 2, 3, 4, '...', totalPages);
    } else if (pageNumber >= totalPages - 2) {
      pages.push(1, '...', totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
    } else {
      pages.push(1, '...', pageNumber - 1, pageNumber, pageNumber + 1, '...', totalPages);
    }
    return pages;
  };

  const indexOfFirst = (pageNumber - 1) * pageSize + 1;
  const indexOfLast  = Math.min(pageNumber * pageSize, totalRecords);

  return (
    <div className="user-list-container">
      <div className="user-list-header">
        <h2 className="user-count">Branches (Total: {totalRecords})</h2>
        {canCreate && (
          <button className="create-btn" onClick={handleCreateClick}>
            CREATE
          </button>
        )}
      </div>

      <div className="table-container">
        <table className="user-table">
          <thead>
            <tr>
              <th>Branch Name</th>
              <th>Branch Code</th>
              <th>Circle</th>
              <th>City</th>
              <th>State</th>
              <th>Status</th>
              {showAction && <th>Action</th>}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={showAction ? 7 : 6} className="no-data">
                  Loading branches...
                </td>
              </tr>
            ) : branches.length > 0 ? (
              branches.map(branch => (
                <tr key={branch.branchCode}>
                  <td>{branch.branchName}</td>
                  <td>{branch.branchCode}</td>
                  <td>{branch.circleCode}</td>
                  <td>{branch.city}</td>
                  <td>{branch.state}</td>
                  <td>{branch.isActive ? 'Active' : 'Inactive'}</td>

                  {showAction && (
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {canEdit && (
                          <Tooltip title="Edit Branch" arrow>
                            <IconButton
                              className="mui-edit-btn"
                              onClick={() => handleEditClick(branch)}
                              size="small"
                            >
                              <EditOutlinedIcon />
                            </IconButton>
                          </Tooltip>
                        )}

                        {canDelete && (
                          <Tooltip title="Delete Branch" arrow>
                            <IconButton
                              className="mui-delete-btn"
                              onClick={() => handleDeleteClick(branch.branchCode)}
                              size="small"
                              disabled={deletingCode === branch.branchCode}
                            >
                              {deletingCode === branch.branchCode
                                ? <span style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>...</span>
                                : <DeleteOutlineIcon />
                              }
                            </IconButton>
                          </Tooltip>
                        )}
                      </span>
                    </td>
                  )}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={showAction ? 7 : 6} className="no-data">
                  No branches found
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* ── Pagination ── */}
        {totalPages > 1 && (
          <>
            <div className="pagination">
              <button
                className="pagination-btn"
                onClick={() => setPageNumber(prev => prev - 1)}
                disabled={pageNumber === 1}
              >
                Previous
              </button>

              {getPageNumbers().map((number, index) =>
                number === '...' ? (
                  <span key={`ellipsis-${index}`} className="pagination-ellipsis">...</span>
                ) : (
                  <button
                    key={number}
                    className={`pagination-btn ${pageNumber === number ? 'active' : ''}`}
                    onClick={() => setPageNumber(number)}
                  >
                    {number}
                  </button>
                )
              )}

              <button
                className="pagination-btn"
                onClick={() => setPageNumber(prev => prev + 1)}
                disabled={pageNumber === totalPages}
              >
                Next
              </button>
            </div>

            <div className="pagination-info">
              Showing {indexOfFirst} to {indexOfLast} of {totalRecords} branches
            </div>
          </>
        )}
      </div>

      {/* ── Single modal for both Create and Edit ── */}
      <CreateBranchModal
        isOpen={open}
        onClose={handleModalClose}
        onBranchCreated={handleBranchSaved}
        editBranch={editBranch}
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

export default BranchesList;