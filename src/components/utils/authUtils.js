// API Configuration
const API_BASE_URL = 'http://localhost:5076/api';

// Authentication API endpoints
export const AUTH_ENDPOINTS = {
  LOGIN: `${API_BASE_URL}/Auth/login`,
  LOGOUT: `${API_BASE_URL}/Auth/logout`,
};

// Local Storage Keys
export const STORAGE_KEYS = {
  TOKEN: 'authToken',
  USERNAME: 'username',
  ROLE: 'role',
  CIRCLE_CODE: 'circleCode',
  TENANT_ID: 'tenantId',
};

// Authentication Helper Functions
export const authHelpers = {
  /**
   * Store authentication data in localStorage
   * @param {Object} data - Authentication data from API
   */
  setAuth: (data) => {
    try {
      if (data.token) localStorage.setItem(STORAGE_KEYS.TOKEN, data.token);
      if (data.username) localStorage.setItem(STORAGE_KEYS.USERNAME, data.username);
      if (data.role) localStorage.setItem(STORAGE_KEYS.ROLE, data.role);
      if (data.circleCode) localStorage.setItem(STORAGE_KEYS.CIRCLE_CODE, data.circleCode);
      if (data.tenantId) localStorage.setItem(STORAGE_KEYS.TENANT_ID, data.tenantId);
    } catch (error) {
      console.error('Error storing auth data:', error);
    }
  },

  /**
   * Get authentication token
   * @returns {string|null} JWT token
   */
  getToken: () => {
    try {
      return localStorage.getItem(STORAGE_KEYS.TOKEN);
    } catch (error) {
      console.error('Error getting token:', error);
      return null;
    }
  },

  /**
   * Get user data from localStorage
   * @returns {Object} User data
   */
  getUser: () => {
    try {
      return {
        username: localStorage.getItem(STORAGE_KEYS.USERNAME),
        role: localStorage.getItem(STORAGE_KEYS.ROLE),
        circleCode: localStorage.getItem(STORAGE_KEYS.CIRCLE_CODE),
        tenantId: localStorage.getItem(STORAGE_KEYS.TENANT_ID),
      };
    } catch (error) {
      console.error('Error getting user data:', error);
      return {
        username: null,
        role: null,
        circleCode: null,
        tenantId: null,
      };
    }
  },

  /**
   * Check if user is authenticated
   * @returns {boolean} Authentication status
   */
  isAuthenticated: () => {
    try {
      const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
      return !!token;
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  },

  /**
   * Clear all authentication data
   */
  clearAuth: () => {
    try {
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });
    } catch (error) {
      console.error('Error clearing auth data:', error);
    }
  },

  /**
   * Get authorization headers for API requests
   * @returns {Object} Headers with Bearer token
   */
  getAuthHeaders: () => {
    const token = authHelpers.getToken();
    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  },
};

// API Helper Functions
export const authAPI = {
  /**
   * Login user
   * @param {string} username - User's username
   * @param {string} password - User's password
   * @returns {Promise<{success: boolean, data?: object, error?: string}>} API response
   */
  login: async (username, password) => {
    try {
      const response = await fetch(AUTH_ENDPOINTS.LOGIN, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle different error status codes
        let errorMessage = 'Login failed';
        
        switch (response.status) {
          case 400:
            errorMessage = data.message || 'Username and password are required';
            break;
          case 401:
            errorMessage = 'Invalid username or password';
            break;
          case 403:
            errorMessage = data.message || 'Access forbidden';
            break;
          case 500:
            errorMessage = 'Server error. Please try again later';
            break;
          default:
            errorMessage = data.message || 'An error occurred';
        }
        
        return { success: false, error: errorMessage };
      }

      return { success: true, data };
    } catch (error) {
      console.error('Login API error:', error);
      
      // Network error handling
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        return { success: false, error: 'Unable to connect to server. Please check your connection.' };
      }
      
      return { success: false, error: 'An unexpected error occurred. Please try again.' };
    }
  },

  /**
   * Logout user
   * @returns {Promise<{success: boolean}>} API response
   */
  logout: async () => {
    try {
      const token = authHelpers.getToken();
      
      if (token) {
        await fetch(AUTH_ENDPOINTS.LOGOUT, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
        });
      }

      // Clear local storage regardless of response
      authHelpers.clearAuth();
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      // Clear local storage even if API call fails
      authHelpers.clearAuth();
      return { success: true };
    }
  },
};

/**
 * Protected API Request Helper
 * Automatically adds auth headers and handles 401 errors
 * @param {string} url - API endpoint URL
 * @param {Object} options - Fetch options
 * @returns {Promise<Response>} Fetch response
 */
export const protectedFetch = async (url, options = {}) => {
  const headers = {
    ...authHelpers.getAuthHeaders(),
    ...options.headers,
  };

  try {
    const response = await fetch(url, {
      ...options,
      headers,
    });

    // Handle 401 Unauthorized - token expired or invalid
    if (response.status === 401) {
      authHelpers.clearAuth();
      window.location.href = '/login';
      throw new Error('Session expired. Please login again.');
    }

    return response;
  } catch (error) {
    console.error('Protected fetch error:', error);
    throw error;
  }
};

// Standalone utility functions for convenience
/**
 * Check if user is authenticated (standalone function)
 * @returns {boolean} - Returns true if user is authenticated
 */
export const isAuthenticated = () => {
  const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
  return !!token;
};

/**
 * Get current user info from localStorage (standalone function)
 * @returns {object|null} - Returns user object or null
 */
export const getCurrentUser = () => {
  const username = localStorage.getItem(STORAGE_KEYS.USERNAME);
  const role = localStorage.getItem(STORAGE_KEYS.ROLE);
  const circleCode = localStorage.getItem(STORAGE_KEYS.CIRCLE_CODE);
  const tenantId = localStorage.getItem(STORAGE_KEYS.TENANT_ID);
  
  if (!username) return null;
  
  return {
    username,
    role,
    circleCode,
    tenantId
  };
};

export const getCurrentUserRole = () => {
  try {
    const token = localStorage.getItem('authToken');
    if (!token) return null;

    const payload = token.split('.')[1];
    const decoded = JSON.parse(atob(payload));

    return (
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      decoded.role ||
      null
    );
  } catch {
    return null;
  }
};

export const isAdmin = () => {
  const role = getCurrentUserRole();
  return role?.toLowerCase() === 'admin';
};

export const isCorporate = () => {
  const role = getCurrentUserRole();
  return role?.toLowerCase() === 'corporate';
};
// Default export
export default {
  authAPI,
  authHelpers,
  protectedFetch,
  AUTH_ENDPOINTS,
  STORAGE_KEYS,
};