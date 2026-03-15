import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api from "../services/api";
import { getStoredUser } from "../utils/auth";
import "../styles/form.css";

const initialState = {
  name: "",
  dept: "",
  year: "",
  email: "",
  password: "",
};

function Register() {
  const [formData, setFormData] = useState(initialState);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const storedUser = getStoredUser();

  if (storedUser) {
    return <Navigate to="/dashboard" replace />;
  }

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  function validateForm() {
    const { name, dept, year, email, password } = formData;

    if (!name.trim() || !dept.trim() || !year.trim() || !email.trim() || !password.trim()) {
      return "Please fill in all fields.";
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(email.trim())) {
      return "Please enter a valid email address.";
    }

    if (Number.isNaN(Number(year)) || Number(year) < 1 || Number(year) > 8) {
      return "Year must be a valid number.";
    }

    if (password.length < 6) {
      return "Password must be at least 6 characters long.";
    }

    return "";
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const validationMessage = validateForm();

    if (validationMessage) {
      setError(validationMessage);
      setSuccessMessage("");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const response = await api.post("/users/register", {
        ...formData,
        year: Number(formData.year),
      });
      setSuccessMessage(response.data.message);
      setFormData(initialState);
      setTimeout(() => {
        navigate("/login");
      }, 900);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Registration failed.");
      setSuccessMessage("");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="form-container" onSubmit={handleSubmit}>
        <h2>Register</h2>
        <p className="form-subtitle">Create your student account to exchange skills.</p>

        <label htmlFor="register-name">Name</label>
        <input
          id="register-name"
          name="name"
          placeholder="Enter your name"
          value={formData.name}
          onChange={handleChange}
        />

        <label htmlFor="register-dept">Department</label>
        <input
          id="register-dept"
          name="dept"
          placeholder="Enter your department"
          value={formData.dept}
          onChange={handleChange}
        />

        <label htmlFor="register-year">Year</label>
        <input
          id="register-year"
          name="year"
          type="number"
          min="1"
          max="8"
          placeholder="Enter your year"
          value={formData.year}
          onChange={handleChange}
        />

        <label htmlFor="register-email">Email</label>
        <input
          id="register-email"
          name="email"
          type="email"
          placeholder="Enter your email"
          value={formData.email}
          onChange={handleChange}
        />

        <label htmlFor="register-password">Password</label>
        <input
          id="register-password"
          name="password"
          type="password"
          placeholder="Enter your password"
          value={formData.password}
          onChange={handleChange}
        />

        {error ? <p className="form-message error">{error}</p> : null}
        {successMessage ? <p className="form-message success">{successMessage}</p> : null}

        <button type="submit" disabled={loading}>
          {loading ? "Registering..." : "Register"}
        </button>

        <p className="form-footer">
          Already have an account? <Link to="/login">Go to login</Link>
        </p>
      </form>
    </div>
  );
}

export default Register;
