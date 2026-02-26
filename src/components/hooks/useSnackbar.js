import { useState, useCallback } from 'react';

/**
 * Custom hook for managing Snackbar state
 * @returns {Object} Snackbar state and control functions
 */
export const useSnackbar = () => {
  const [snackbar, setSnackbar] = useState({
    isOpen: false,
    message: '',
    type: 'info' // 'success' | 'error' | 'warning' | 'info'
  });

  const showSnackbar = useCallback((message, type = 'info') => {
    setSnackbar({
      isOpen: true,
      message,
      type
    });
  }, []);

  const closeSnackbar = useCallback(() => {
    setSnackbar(prev => ({
      ...prev,
      isOpen: false
    }));
  }, []);

  return {
    snackbar,
    showSnackbar,
    closeSnackbar
  };
};