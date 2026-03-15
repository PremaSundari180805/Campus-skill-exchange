import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Profile from "../components/Profile";
import api from "../services/api";
import { getStoredUser } from "../utils/auth";
import "../styles/dashboard.css";

function ProfilePage() {
  const navigate = useNavigate();
  const storedUser = getStoredUser();
  const [currentUser, setCurrentUser] = useState(storedUser);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!storedUser?.id) {
      navigate("/login");
      return;
    }

    fetchUser(storedUser.id);
  }, [storedUser?.id]);

  async function fetchUser(userId) {
    try {
      const response = await api.get(`/users/${userId}`);
      setCurrentUser(response.data.user);
      localStorage.setItem("user", JSON.stringify(response.data.user));
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load profile.");
    }
  }

  function handleUserUpdate(updatedUser) {
    setCurrentUser(updatedUser);
    localStorage.setItem("user", JSON.stringify(updatedUser));
    fetchUser(updatedUser.id);
  }

  if (!currentUser) {
    return null;
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-label">Profile</p>
          <h1>{currentUser.name}</h1>
        </div>
        <button type="button" className="secondary-action" onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </button>
      </header>

      {error ? <p className="card-message error">{error}</p> : null}

      <section className="section section-single">
        <Profile user={currentUser} onUserUpdate={handleUserUpdate} />
      </section>
    </div>
  );
}

export default ProfilePage;
