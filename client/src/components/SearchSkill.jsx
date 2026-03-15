import { useEffect, useState } from "react";
import api from "../services/api";
import "../styles/card.css";

function SearchSkill({
  currentUser,
  profiles,
  onRefresh,
  searchText: controlledSearchText,
  onSearchTextChange,
  showHeader = true,
}) {
  const [localSearchText, setLocalSearchText] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState(null);
  const [requestSkill, setRequestSkill] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchResults, setSearchResults] = useState([]);

  const searchText =
    controlledSearchText !== undefined ? controlledSearchText : localSearchText;

  function handleSearchChange(value) {
    if (onSearchTextChange) {
      onSearchTextChange(value);
    } else {
      setLocalSearchText(value);
    }
  }

  useEffect(() => {
    if (!searchText.trim()) {
      setSearchResults([]);
    }
  }, [profiles, searchText]);

  useEffect(() => {
    async function fetchProfiles() {
      if (!searchText.trim()) {
        setSearchResults([]);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const response = await api.get("/skills/all", {
          params: { search: searchText.trim() },
        });
        setSearchResults(response.data.profiles);
        setError("");
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Unable to search skills.");
      } finally {
        setLoading(false);
      }
    }

    fetchProfiles();
  }, [searchText]);

  async function sendRequest(profile) {
    if (!requestSkill.trim()) {
      setError("Enter the skill you want to learn.");
      setMessage("");
      return;
    }

    try {
      await api.post("/requests/send", {
        sender_id: currentUser.id,
        receiver_id: profile.id,
        skill: requestSkill,
      });
      setMessage(`Request sent to ${profile.name}.`);
      setError("");
      setRequestSkill("");
      setSelectedProfileId(null);
      await onRefresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to send request.");
      setMessage("");
    }
  }

  return (
    <div>
      {showHeader ? (
        <div className="section-heading">
          <div>
            <h3>Search Skills</h3>
            <p className="muted-text">Search by student name, department, or skill.</p>
          </div>
          <input
            value={searchText}
            onChange={(event) => handleSearchChange(event.target.value)}
            placeholder="Search Java, React, Photoshop..."
            className="search-input"
          />
        </div>
      ) : null}

      {loading ? <p className="muted-text">Searching students...</p> : null}

      <div className="scroll-list">
        {!searchText.trim() ? (
          <p className="muted-text">Type a skill or student name to see results.</p>
        ) : searchResults.length ? (
          searchResults.map((profile) => {
            const showRequestBox = selectedProfileId === profile.id;
            const isCurrentUser = Number(profile.id) === Number(currentUser.id);
            const matchedSkill = profile.skills.find((skill) =>
              skill.toLowerCase().includes(searchText.trim().toLowerCase())
            );

            return (
              <div className="profile-card" key={profile.id}>
                <p>
                  <b>{profile.name}</b>
                </p>
                <p>
                  {profile.dept} - Year {profile.year}
                </p>
                <p>{profile.email}</p>
                <p className="muted-text">
                  {matchedSkill ? `Rating for ${matchedSkill}: ` : "Rating: "}
                  {profile.rating ? `${profile.rating}/5` : "No ratings yet"}
                </p>

                <div className="skill-list-inline">
                  {profile.skills.length ? (
                    profile.skills.map((skill) => (
                      <span className="skill-tag" key={`${profile.id}-${skill}`}>
                        {skill}
                      </span>
                    ))
                  ) : (
                    <span className="muted-text">No skills listed</span>
                  )}
                </div>

                {isCurrentUser ? (
                  <p className="muted-text">This is your profile.</p>
                ) : (
                  <div className="card-actions">
                    <button type="button" onClick={() => setSelectedProfileId(showRequestBox ? null : profile.id)}>
                      {showRequestBox ? "Hide Profile" : "View Profile"}
                    </button>
                  </div>
                )}

                {showRequestBox && !isCurrentUser ? (
                  <div className="request-box">
                    <p>
                      <b>Request Skill</b>
                    </p>
                    <input
                      value={requestSkill}
                      onChange={(event) => setRequestSkill(event.target.value)}
                      placeholder="Skill to learn"
                    />
                    <button type="button" onClick={() => sendRequest(profile)}>
                      Send Request
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })
        ) : !loading ? (
          <p className="muted-text">No matching students found.</p>
        ) : null}
      </div>

      {message ? <p className="card-message success">{message}</p> : null}
      {error ? <p className="card-message error">{error}</p> : null}
    </div>
  );
}

export default SearchSkill;
