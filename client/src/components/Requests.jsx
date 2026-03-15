import { useState } from "react";
import api from "../services/api";
import "../styles/card.css";

function Requests({ currentUser, requests, onRefresh }) {
  const [activeRequestId, setActiveRequestId] = useState(null);
  const [meetingLink, setMeetingLink] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function approveRequest(requestId) {
    if (!meetingLink.trim()) {
      setError("Meeting link is required before approval.");
      setMessage("");
      return;
    }

    try {
      await api.post("/requests/approve", {
        id: requestId,
        meeting_link: meetingLink,
      });
      setMessage("Request approved and meeting created.");
      setError("");
      setMeetingLink("");
      setActiveRequestId(null);
      await onRefresh();
    } catch (requestError) {
      const refreshedData = await onRefresh();
      const refreshedRequests = [
        ...(refreshedData?.requests?.incoming || []),
        ...(refreshedData?.requests?.outgoing || []),
      ];
      const refreshedRequest = refreshedRequests.find(
        (request) => Number(request.id) === Number(requestId)
      );

      if (refreshedRequest?.meeting_link) {
        setMessage("Request approved and meeting created.");
        setError("");
        setMeetingLink("");
        setActiveRequestId(null);
        return;
      }

      setError(requestError.response?.data?.message || "Unable to approve request.");
      setMessage("");
    }
  }

  async function rejectRequest(requestId) {
    try {
      await api.post("/requests/reject", { id: requestId });
      setMessage("Request rejected.");
      setError("");
      await onRefresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to reject request.");
      setMessage("");
    }
  }

  return (
    <div>
      <h3>Requests</h3>

      <div className="request-columns">
        <div>
          <h4>Incoming</h4>
          {requests.incoming.length ? (
            requests.incoming.map((request) => (
              <div className="profile-card" key={`incoming-${request.id}`}>
                  <p>
                    <b>{request.sender_name}</b> wants to learn {request.skill}
                  </p>
                  <p>Status: {request.status}</p>

                  {request.status === "pending" ? (
                    <div className="card-actions">
                      <button type="button" onClick={() => setActiveRequestId(request.id)}>
                        Approve
                      </button>
                      <button type="button" className="danger-action" onClick={() => rejectRequest(request.id)}>
                        Reject
                      </button>
                    </div>
                  ) : null}

                  {request.meeting_link ? (
                    <a href={request.meeting_link} target="_blank" rel="noreferrer">
                      Join Meeting
                    </a>
                  ) : null}
                </div>
            ))
          ) : (
            <p className="muted-text">No incoming requests.</p>
          )}
        </div>

        <div>
          <h4>Sent</h4>
          {requests.outgoing.length ? (
            requests.outgoing.map((request) => (
              <div className="profile-card" key={`outgoing-${request.id}`}>
                <p>
                  <b>{currentUser.name}</b> requested {request.receiver_name} for {request.skill}
                </p>
                <p>Status: {request.status}</p>
                {request.meeting_link ? (
                  <a href={request.meeting_link} target="_blank" rel="noreferrer">
                    Join Meeting
                  </a>
                ) : null}
              </div>
            ))
          ) : (
            <p className="muted-text">No outgoing requests.</p>
          )}
        </div>
      </div>

      {activeRequestId ? (
        <div className="modal-overlay">
          <div className="modal-card">
            <h4>Enter Meeting Link</h4>
            <input
              value={meetingLink}
              onChange={(event) => setMeetingLink(event.target.value)}
              placeholder="https://meet.google.com/abc-defg"
            />
            <div className="card-actions">
              <button type="button" onClick={() => approveRequest(activeRequestId)}>
                Submit
              </button>
              <button
                type="button"
                className="secondary-action"
                onClick={() => {
                  setActiveRequestId(null);
                  setMeetingLink("");
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {message ? <p className="card-message success">{message}</p> : null}
      {error ? <p className="card-message error">{error}</p> : null}
    </div>
  );
}

export default Requests;
