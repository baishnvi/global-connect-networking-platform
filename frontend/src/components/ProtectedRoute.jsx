import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";

export const FullPageLoader = ({ label = "Loading..." }) => (
  <div className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3">
    <div className="w-10 h-10 border-4 border-blue-800 border-t-transparent rounded-full animate-spin" />
    <div className="text-gray-600">{label}</div>
  </div>
);

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <FullPageLoader label="Checking your session..." />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return children;
};

export default ProtectedRoute;
