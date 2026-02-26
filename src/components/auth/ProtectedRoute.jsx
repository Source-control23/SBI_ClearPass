import { Navigate } from 'react-router-dom';
import { authHelpers } from '../utils/authUtils';


const ProtectedRoute = ({ children }) => {
  // Check if user is authenticated
  const isAuthenticated = authHelpers.isAuthenticated();
  
  if (!isAuthenticated) {
    // Redirect to login if not authenticated
    return <Navigate to="/logIn" replace />;
  }
  
  return children;
};

export default ProtectedRoute;