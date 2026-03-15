import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/card.css";

function Profile({ user, onUserUpdate }) {
  const [formData, setFormData] = useState({
    name: user.name,
    dept: user.dept,
    year: user.year,
    email: user.email,
  });
  const [newSkill, setNewSkill] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setFormData({
      name: user.name,
      dept: user.dept,
      year: user.year,
      email: user.email,
    });
  }, [user]);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  async function updateProfile(event) {
    event.preventDefault();

    if (
      !formData.name.trim() ||
      !formData.dept.trim() ||
      !String(formData.year).trim() ||
      !formData.email.trim()
    ) {
      setError("All profile fields are required.");
      setMessage("");
      return;
    }

    try {
      const response = await api.put(`/users/${user.id}`, {
        ...formData,
        year: Number(formData.year),
      });
      setMessage(response.data.message);
      setError("");
      onUserUpdate(response.data.user);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update profile.");
      setMessage("");
    }
  }

  async function addSkill() {
    if (!newSkill.trim()) {
      setError("Enter a skill name before adding.");
      setMessage("");
      return;
    }

    try {
      await api.post("/skills/add", {
        user_id: user.id,
        skill: newSkill,
      });
      setNewSkill("");
      setMessage("Skill added successfully.");
      setError("");
      onUserUpdate(user);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to add skill.");
      setMessage("");
    }
  }

  async function deleteSkill(skillName) {
    try {
      const skillResponse = await api.get(`/skills/user/${user.id}`);
      const matchingSkill = skillResponse.data.skills.find(
        (item) => item.skill.toLowerCase() === skillName.toLowerCase()
      );

      if (!matchingSkill) {
        setError("Skill not found.");
        return;
      }

      await api.delete(`/skills/${matchingSkill.id}`);
      setMessage("Skill deleted successfully.");
      setError("");
      onUserUpdate(user);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete skill.");
      setMessage("");
    }
  }

  return (
    <div>
      <h3>Profile</h3>

      <form className="stack-form" onSubmit={updateProfile}>
        <label htmlFor="profile-name">Name</label>
        <input
          id="profile-name"
          name="name"
          value={formData.name}
          onChange={handleChange}
        />

        <label htmlFor="profile-dept">Department</label>
        <input
          id="profile-dept"
          name="dept"
          value={formData.dept}
          onChange={handleChange}
        />

        <label htmlFor="profile-year">Year</label>
        <input
          id="profile-year"
          name="year"
          type="number"
          min="1"
          max="8"
          value={formData.year}
          onChange={handleChange}
        />

        <label htmlFor="profile-email">Email</label>
        <input
          id="profile-email"
          name="email"
          type="email"
          value={formData.email}
          onChange={handleChange}
        />

        <button type="submit">Update Profile</button>
      </form>

      <div className="skill-editor">
        <h4>Skill Set</h4>
        <div className="skill-input-row">
          <input
            value={newSkill}
            onChange={(event) => setNewSkill(event.target.value)}
            placeholder="Add a skill"
          />
          <button type="button" onClick={addSkill}>
            Add Skill
          </button>
        </div>

        <div className="skill-list">
          {user.skills?.length ? (
            user.skills.map((skill) => (
              <div className="skill-chip-row" key={skill}>
                <span className="skill-tag">{skill}</span>
                <button type="button" className="danger-action" onClick={() => deleteSkill(skill)}>
                  Delete
                </button>
              </div>
            ))
          ) : (
            <p className="muted-text">No skills added yet.</p>
          )}
        </div>
      </div>

      {message ? <p className="card-message success">{message}</p> : null}
      {error ? <p className="card-message error">{error}</p> : null}
    </div>
  );
}

export default Profile;
