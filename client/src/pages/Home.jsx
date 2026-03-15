import { Link, Navigate } from "react-router-dom";
import { getStoredUser } from "../utils/auth";

function Home() {
  const storedUser = getStoredUser();

  if (storedUser) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="hero-page">
      <div className="hero-panel">
        <p className="hero-badge">Campus Skill Exchange Platform</p>
        <h1>Students teach each other skills and learn together.</h1>
        <p className="hero-copy">
          Discover classmates who can teach coding, design, public speaking,
          editing, and more. Send a request, fix the schedule in chat, and join
          the shared meeting link when the session is approved.
        </p>

        <div className="hero-actions">
          <Link to="/login" className="button-link">
            Login
          </Link>
          <Link to="/register" className="button-link secondary">
            Register
          </Link>
        </div>
      </div>
    </div>
  );
}

export default Home;
