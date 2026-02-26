import React, { useState, useEffect, useCallback } from 'react';
import './UserList.css';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import { IconButton, Tooltip } from '@mui/material';
import CreateUserModal from '../modals/CreateUserModal';
import Snackbar from '../common/Snackbar';
import { useSnackbar } from '../hooks/useSnackbar';
import { isAdmin, isCorporate } from '../utils/authUtils';

const UserList = () => {
  const { snackbar, showSnackbar, closeSnackbar } = useSnackbar();

  const [users,   setUsers]   = useState([]);
  const [loading, setLoading] = useState(false);

  // ── Role flags ────────────────────────────────────────────────────────────
  const adminUser  = isAdmin();
  const canCreate  = adminUser || isCorporate();
  const canEdit    = adminUser || isCorporate();
  const canDelete  = adminUser;
  const showAction = canCreate || canEdit || canDelete;

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalOpen, setModalOpen] = useState(false);
  const [editUser,  setEditUser]  = useState(null);   // null = create, object = edit

  // ── Delete tracking ───────────────────────────────────────────────────────
  const [deletingId, setDeletingId] = useState(null);

  // ── Server-side Pagination ────────────────────────────────────────────────
  const [pageNumber,    setPageNumber]    = useState(1);
  const pageSize                          = 10;
  const [totalRecords,  setTotalRecords]  = useState(0);
  const [totalPages,    setTotalPages]    = useState(1);

  // ── Fetch ─────────────────────────────────────────────────────────────────
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        showSnackbar('No authentication token found. Please login again.', 'error');
        return;
      }

      const response = await fetch(
        `https://localhost:7215/api/SystemUsers?pageNumber=${pageNumber}&pageSize=${pageSize}`,
        {
          method: 'GET',
          headers: {
            'Content-Type':  'application/json',
            'Accept':        'application/json',
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          localStorage.clear();
          window.location.href = '/login';
          return;
        }
        throw new Error(`Failed to fetch users: ${response.status}`);
      }

      const result = await response.json();

      // ✅ Handle both paginated response (PascalCase from .NET) and plain array
      if (Array.isArray(result)) {
        setUsers(result);
        setTotalRecords(result.length);
        setTotalPages(1);
      } else {
        // .NET returns PascalCase: Data, TotalRecords, TotalPages
        setUsers(result.Data ?? result.data ?? []);
        setTotalRecords(result.TotalRecords ?? result.totalRecords ?? 0);
        setTotalPages(result.TotalPages   ?? result.totalPages   ?? 1);
      }

    } catch (err) {
      console.error('Error fetching users:', err);
      showSnackbar('Failed to load users. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  }, [pageNumber]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  // ── Delete ────────────────────────────────────────────────────────────────
  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;

    setDeletingId(id);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`https://localhost:7215/api/SystemUsers/${id}`, {
        method: 'DELETE',
        headers: {
          'Content-Type':  'application/json',
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        if (response.status === 401) {
          showSnackbar('Session expired. Please login again.', 'error');
          localStorage.clear();
          window.location.href = '/login';
          return;
        }
        if (response.status === 403) throw new Error('No permission to delete users.');
        if (response.status === 404) throw new Error('User not found.');
        throw new Error(`Failed to delete user: ${response.status}`);
      }

      showSnackbar('User deleted successfully!', 'success');

      // If last item on page → go back one page, else re-fetch
      const remaining = users.filter(u => (u.Id ?? u.id) !== id);
      if (remaining.length === 0 && pageNumber > 1) {
        setPageNumber(prev => prev - 1);
      } else {
        fetchUsers();
      }
    } catch (err) {
      console.error('Error deleting user:', err);
      showSnackbar(err.message || 'Failed to delete user.', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  // ── Modal handlers ────────────────────────────────────────────────────────
  const handleCreateClick = () => {
    setEditUser(null);
    setModalOpen(true);
  };

  const handleEditClick = (user) => {
    setEditUser(user);
    setModalOpen(true);
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setEditUser(null);
  };

  const handleUserSaved = () => {
    setModalOpen(false);
    setEditUser(null);
    if (pageNumber === 1) {
      fetchUsers();
    } else {
      setPageNumber(1); // triggers useEffect → auto fetches
    }
  };

  // ── Helpers ───────────────────────────────────────────────────────────────
  const getRoleBadgeClass = (role) => {
    const roleMap = {
      'admin':     'role-admin',
      'Admin':     'role-admin',
      'corporate': 'role-user',
      'Corporate': 'role-user',
      'circle':    'role-circle',
      'Circle':    'role-circle',
    };
    return `role-badge ${roleMap[role] || 'role-user'}`;
  };

  // ── Pagination ────────────────────────────────────────────────────────────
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
        <h2 className="user-count">Users (Total: {totalRecords})</h2>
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
              <th>NAME</th>
              <th>USERNAME</th>
              <th>EMAIL</th>
              <th>ROLE</th>
              <th>IP ADDRESS</th>
              <th>LAST LOGIN</th>
              <th>CIRCLE</th>
              {showAction && <th>ACTION</th>}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={showAction ? 8 : 7} className="no-data">
                  Loading users...
                </td>
              </tr>
            ) : users.length > 0 ? (
              users.map(user => (
                <tr key={user.Id ?? user.id}>
                  <td>{user.Name      ?? user.name}</td>
                  <td>{user.Username  ?? user.username}</td>
                  <td>{user.Email     ?? user.email}</td>
                  <td>
                    <span className={getRoleBadgeClass(user.Role ?? user.role)}>
                      {user.Role ?? user.role}
                    </span>
                  </td>
                  <td>{user.AuthorizedIP ?? user.authorizedIP ?? 'N/A'}</td>
                  <td>{user.LastLogin    ?? user.lastLogin    ?? 'N/A'}</td>
                  <td>{user.CircleCode   ?? user.circleCode   ?? 'N/A'}</td>

                  {showAction && (
                    <td>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        {canEdit && (
                          <Tooltip title="Edit User" arrow>
                            <IconButton
                              className="mui-edit-btn"
                              onClick={() => handleEditClick(user)}
                              size="small"
                            >
                              <EditOutlinedIcon />
                            </IconButton>
                          </Tooltip>
                        )}

                        {canDelete && (
                          <Tooltip title="Delete User" arrow>
                            <IconButton
                              className="mui-delete-btn"
                              onClick={() => handleDeleteUser(user.Id ?? user.id)}
                              size="small"
                              disabled={deletingId === (user.Id ?? user.id)}
                            >
                              {deletingId === (user.Id ?? user.id)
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
                <td colSpan={showAction ? 8 : 7} className="no-data">
                  No users found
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
              Showing {indexOfFirst} to {indexOfLast} of {totalRecords} users
            </div>
          </>
        )}
      </div>

      {/* ── Single modal for Create and Edit ── */}
      {modalOpen && (
        <CreateUserModal
          onClose={handleModalClose}
          onUserCreated={handleUserSaved}
          editUser={editUser}
        />
      )}

      <Snackbar
        message={snackbar.message}
        type={snackbar.type}
        isOpen={snackbar.isOpen}
        onClose={closeSnackbar}
      />
    </div>
  );
};

export default UserList;