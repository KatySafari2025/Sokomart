import { useNavigate } from "react-router-dom";
import { invalidateContributorName } from "./contributorProfile";

// Clears the stored JWT pair so the session really ends, then returns to login.
const useContributorLogout = () => {
  const navigate = useNavigate();

  return () => {
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    invalidateContributorName();
    navigate("/", { replace: true });
  };
};

export default useContributorLogout;
