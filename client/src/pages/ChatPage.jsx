import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Chat from "../components/Chat";
import api from "../services/api";
import { getStoredUser } from "../utils/auth";
import "../styles/dashboard.css";

function buildMeetingsFromRequests(requestData) {
  const allRequests = [
    ...(requestData?.incoming || []),
    ...(requestData?.outgoing || []),
  ];

  return allRequests
    .filter((request) => request.meeting_link)
    .map((request) => ({
      id: request.id,
      user_a: request.sender_id,
      user_b: request.receiver_id,
      skill: request.skill,
      meeting_link: request.meeting_link,
      user_a_name: request.sender_name || "Student",
      user_b_name: request.receiver_name || "Student",
    }));
}

function ChatPage() {
  const navigate = useNavigate();
  const storedUser = getStoredUser();
  const [currentUser, setCurrentUser] = useState(storedUser);
  const [profiles, setProfiles] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [meetings, setMeetings] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!storedUser?.id) {
      navigate("/login");
      return;
    }

    markAllMessagesRead(storedUser.id);
    fetchChatData(storedUser.id);
  }, [storedUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) {
      return;
    }

    const intervalId = window.setInterval(() => {
      fetchChatData(currentUser.id);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [currentUser?.id]);

  async function fetchChatData(userId) {
    try {
      const results = await Promise.allSettled([
        api.get(`/users/${userId}`),
        api.get("/skills/all"),
        api.get(`/requests/${userId}`),
        api.get(`/meetings/${userId}`),
      ]);

      const [userResult, profilesResult, requestsResult, meetingsResult] = results;

      if (userResult.status === "fulfilled") {
        setCurrentUser(userResult.value.data.user);
        localStorage.setItem("user", JSON.stringify(userResult.value.data.user));
      }

      if (profilesResult.status === "fulfilled") {
        setProfiles(profilesResult.value.data.profiles || []);
      }

      if (requestsResult.status === "fulfilled") {
        setRequests(requestsResult.value.data || { incoming: [], outgoing: [] });
      }

      if (meetingsResult.status === "fulfilled") {
        const fetchedMeetings = meetingsResult.value.data.meetings || [];
        setMeetings(
          fetchedMeetings.length
            ? fetchedMeetings
            : buildMeetingsFromRequests(
                requestsResult.status === "fulfilled"
                  ? requestsResult.value.data
                  : { incoming: [], outgoing: [] }
              )
        );
      } else if (requestsResult.status === "fulfilled") {
        setMeetings(buildMeetingsFromRequests(requestsResult.value.data));
      }

      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load chat.");
    }
  }

  async function markAllMessagesRead(userId) {
    try {
      await api.post("/chat/read-all", { user_id: userId });
    } catch (requestError) {
      // Keep chat page usable even if badge clearing fails.
    }
  }

  if (!currentUser) {
    return null;
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-label">Chat</p>
          <h1>One-to-One Chat</h1>
        </div>
        <button type="button" className="secondary-action" onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </button>
      </header>

      {error ? <p className="card-message error">{error}</p> : null}

      <section className="section section-single">
        <Chat
          currentUser={currentUser}
          requests={requests}
          meetings={meetings}
          profiles={profiles}
        />
      </section>
    </div>
  );
}

export default ChatPage;
