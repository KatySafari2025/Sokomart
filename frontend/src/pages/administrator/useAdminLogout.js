import { useNavigate } from "react-router-dom";

// Ends the admin session and returns to the login screen.
const useAdminLogout = () => {
  const navigate = useNavigate();

  return () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    navigate("/", { replace: true });
  };
};

export default useAdminLogout;
