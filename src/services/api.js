// api.js - Production-Ready API Service (Fixed for Browser)

// ==============================================
// CONFIGURATION
// ==============================================

// Get environment from build-time variables or detect from hostname
const getEnvironment = () => {
  // Check if we're in development mode (React sets this at build time)
  const isDevelopment = window.location.hostname === 'localhost' || 
                        window.location.hostname === '127.0.0.1';
  
  const hostname = window.location.hostname;
  
  if (isDevelopment) return 'development';
  if (hostname.includes('staging')) return 'staging';
  return 'production';
};

const API_CONFIG = {
  development: {
    baseURL: 'https://localhost:7215',
    timeout: 30000,
  },
  staging: {
    baseURL: 'https://staging-api.yourcompany.com',
    timeout: 30000,
  },
  production: {
    baseURL: 'https://api.yourcompany.com',
    timeout: 30000,
  }
};

const currentEnv = getEnvironment();
const config = API_CONFIG[currentEnv];

const API_BASE_URL = config.baseURL;
const API_TIMEOUT = config.timeout;

console.log('[API Config] Environment:', currentEnv);
console.log('[API Config] Base URL:', API_BASE_URL);

// ==============================================
// HELPER FUNCTIONS
// ==============================================

/**
 * Make API call with timeout
 */
const requestWithTimeout = async (url, options, timeout = API_TIMEOUT) => {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    if (error.name === 'AbortError') {
      throw new Error('Request timeout - Please try again');
    }
    throw error;
  }
};

/**
 * Handle API response
 */
const handleResponse = async (response) => {
  if (!response.ok) {
    let errorMessage = 'An error occurred';
    
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorData.error || errorMessage;
    } catch (e) {
      errorMessage = response.statusText || errorMessage;
    }

    const error = new Error(errorMessage);
    error.status = response.status;
    throw error;
  }

  try {
    return await response.json();
  } catch (e) {
    return await response.text();
  }
};

/**
 * Enhanced API call with error handling and timeout
 */
const apiCall = async (endpoint, options = {}) => {
  const config = {
    headers: {
      'Content-Type': 'application/json',
      // Add authorization token if available
      ...(localStorage.getItem('token') && {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
      }),
      ...options.headers
    },
    ...options
  };

  try {
    const url = `${API_BASE_URL}${endpoint}`;
    console.log(`[API] ${options.method || 'GET'} ${url}`);
    
    const response = await requestWithTimeout(url, config);
    return await handleResponse(response);
  } catch (error) {
    console.error(`[API Error] ${endpoint}:`, error);
    throw error;
  }
};

// ==============================================
// DASHBOARD APIs
// ==============================================

export const dashboardAPI = {
  /**
   * Get unified dashboard data
   */
  getUnified: () => {
    return apiCall('/api/dashboard/unified');
  },

  /**
   * Get dashboard data by circle
   */
  getData: (circle) => {
    const endpoint = circle === 'All' 
      ? '/api/dashboard/data' 
      : `/api/dashboard/data?circle=${circle}`;
    return apiCall(endpoint);
  },

  /**
   * Get circle breakdown
   */
  getCircleBreakdown: () => {
    return apiCall('/api/dashboard/circle-breakdown');
  }
};

// ==============================================
// AD REPORT APIs
// ==============================================

export const adReportAPI = {
  /**
   * Get rejected devices with filters
   */
  getRejectedDevices: (params) => {
    const queryString = new URLSearchParams(params).toString();
    return apiCall(`/api/ad-report/rejected?${queryString}`);
  },
  
  /**
   * Export AD report data
   */
  exportData: async (params) => {
    const queryString = new URLSearchParams(params).toString();
    const url = `${API_BASE_URL}/api/ad-report/export?${queryString}`;
    
    try {
      const response = await requestWithTimeout(url, {
        headers: {
          ...(localStorage.getItem('token') && {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          })
        }
      });
      
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      return response.blob();
    } catch (error) {
      console.error('[API Error] Export failed:', error);
      throw error;
    }
  }
};

// ==============================================
// CIRCLES APIs
// ==============================================

export const circlesAPI = {
  /**
   * Get all circles
   */
  getAll: () => {
    return apiCall('/api/circles');
  },

  /**
   * Get circle by ID
   */
  getById: (id) => {
    return apiCall(`/api/circles/${id}`);
  },

  /**
   * Create new circle
   */
  create: (data) => {
    return apiCall('/api/circles', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  /**
   * Update circle
   */
  update: (id, data) => {
    return apiCall(`/api/circles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  /**
   * Delete circle
   */
  delete: (id) => {
    return apiCall(`/api/circles/${id}`, {
      method: 'DELETE'
    });
  }
};

// ==============================================
// USERS APIs (System Users)
// ==============================================

export const usersAPI = {
  /**
   * Get all users
   */
  getAll: () => {
    return apiCall('/api/SystemUsers');
  },

  /**
   * Get user by ID
   */
  getById: (id) => {
    return apiCall(`/api/SystemUsers/${id}`);
  },

  /**
   * Create new user
   */
  create: (data) => {
    return apiCall('/api/SystemUsers', {
      method: 'POST',
      body: JSON.stringify(data)
    });
  },

  /**
   * Update user
   */
  update: (id, data) => {
    return apiCall(`/api/SystemUsers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data)
    });
  },

  /**
   * Delete user
   */
  delete: (id) => {
    return apiCall(`/api/SystemUsers/${id}`, {
      method: 'DELETE'
    });
  },

  /**
   * Check username availability
   */
  checkUsername: (username) => {
    return apiCall(`/api/SystemUsers/check/${username}`);
  }
};

// ==============================================
// DOMAINS APIs
// ==============================================

export const domainsAPI = {
  /**
   * Get all domains
   */
  getAll: () => {
    return apiCall('/api/domains');
  },

  /**
   * Get domain by ID
   */
  getById: (id) => {
    return apiCall(`/api/domains/${id}`);
  }
};

// ==============================================
// NAS APIs
// ==============================================

export const nasAPI = {
  /**
   * Get all NAS devices
   */
  getAll: () => {
    return apiCall('/api/nas');
  },

  /**
   * Get NAS metrics
   */
  getMetrics: () => {
    return apiCall('/api/nas/metrics');
  }
};

// ==============================================
// AUTHENTICATION APIs (if needed)
// ==============================================

export const authAPI = {
  /**
   * Login user
   */
  login: (credentials) => {
    return apiCall('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
  },


  /**
   * Refresh token
   */
  refreshToken: () => {
    return apiCall('/api/auth/refresh', {
      method: 'POST'
    });
  },

  /**
   * Get current user
   */
  getCurrentUser: () => {
    return apiCall('/api/auth/me');
  }
};

// ==============================================
// UTILITY FUNCTIONS
// ==============================================

/**
 * Get current API base URL
 */
export const getBaseURL = () => API_BASE_URL;

/**
 * Get current environment
 */
export const getCurrentEnvironment = () => currentEnv;

/**
 * Set authentication token
 */
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
};

/**
 * Get authentication token
 */
export const getAuthToken = () => {
  return localStorage.getItem('token');
};

/**
 * Clear authentication
 */
export const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
};

// ==============================================
// EXPORTS
// ==============================================

export default {
  dashboardAPI,
  adReportAPI,
  circlesAPI,
  usersAPI,
  domainsAPI,
  nasAPI,
  authAPI,
  getBaseURL,
  getCurrentEnvironment,
  setAuthToken,
  getAuthToken,
  clearAuth
};