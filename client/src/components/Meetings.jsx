import { useState } from "react";
import api from "../services/api";
import "../styles/card.css";

function Meetings({ currentUser, meetings, onRefresh }) {
  const [activeMeetingId, setActiveMeetingId] = useState(null);
  const [rating, setRating] = useState("5");
  const [review, setReview] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function finishClass(meeting) {
    try {
      await api.post("/requests/finish", {
        id: meeting.id,
        learner_id: currentUser.id,
        rating: Number(rating),
        review,
      });
      setMessage("Class finished and review submitted.");
      setError("");
      setActiveMeetingId(null);
      setRating("5");
      setReview("");
      await onRefresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to finish class.");
      setMessage("");
    }
  }

  return (
    <div>
      <h3>Recent Meetings</h3>

      {meetings.length ? (
        meetings.map((meeting) => {
          const isLearner = Number(meeting.user_a) === Number(currentUser.id);
          const partnerName = isLearner ? meeting.user_b_name : meeting.user_a_name;

          return (
            <div className="profile-card" key={meeting.id}>
              <p>
                <b>Meeting with {partnerName}</b>
              </p>
              <p>Skill: {meeting.skill}</p>
              <p className="meeting-link">{meeting.meeting_link}</p>

              <div className="card-actions">
                <a href={meeting.meeting_link} target="_blank" rel="noreferrer">
                  <button type="button">Join Meeting</button>
                </a>
                {isLearner ? (
                  <button type="button" onClick={() => setActiveMeetingId(meeting.id)}>
                    Finish Class
                  </button>
                ) : null}
              </div>

              {activeMeetingId === meeting.id ? (
                <div className="request-box">
                  <p>
                    <b>Rate your teacher</b>
                  </p>
                  <select
                    value={rating}
                    onChange={(event) => setRating(event.target.value)}
                    className="rating-select"
                  >
                    <option value="5">5 - Excellent</option>
                    <option value="4">4 - Good</option>
                    <option value="3">3 - Average</option>
                    <option value="2">2 - Needs improvement</option>
                    <option value="1">1 - Poor</option>
                  </select>
                  <textarea
                    value={review}
                    onChange={(event) => setReview(event.target.value)}
                    placeholder="Write a short review"
                    rows="3"
                  />
                  <div className="card-actions">
                    <button type="button" onClick={() => finishClass(meeting)}>
                      Submit Review
                    </button>
                    <button
                      type="button"
                      className="secondary-action"
                      onClick={() => {
                        setActiveMeetingId(null);
                        setRating("5");
                        setReview("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          );
        })
      ) : (
        <p className="muted-text">No meetings scheduled yet.</p>
      )}

      {message ? <p className="card-message success">{message}</p> : null}
      {error ? <p className="card-message error">{error}</p> : null}
    </div>
  );
}

export default Meetings;
