import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import SearchSkill from "../components/SearchSkill";
import Requests from "../components/Requests";
import Meetings from "../components/Meetings";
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

function Dashboard() {
  const navigate = useNavigate();
  const parsedUser = getStoredUser();
  const [currentUser, setCurrentUser] = useState(parsedUser);
  const [profiles, setProfiles] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [meetings, setMeetings] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [searchText, setSearchText] = useState("");

  const isSearching = Boolean(searchText.trim());

  useEffect(() => {
    if (!parsedUser?.id) {
      navigate("/login");
      return;
    }

    fetchDashboardData(parsedUser.id);
  }, [parsedUser?.id]);

  useEffect(() => {
    if (!currentUser?.id) {
      return;
    }

    const intervalId = window.setInterval(() => {
      fetchDashboardData(currentUser.id);
    }, 5000);

    return () => window.clearInterval(intervalId);
  }, [currentUser?.id]);

  async function fetchDashboardData(userId) {
    try {
      setLoading(true);
      setPageError("");
      const results = await Promise.allSettled([
        api.get(`/users/${userId}`),
        api.get("/skills/all"),
        api.get(`/requests/${userId}`),
        api.get(`/meetings/${userId}`),
        api.get(`/chat/unread/${userId}`),
      ]);

      const [userResult, profilesResult, requestsResult, meetingsResult, unreadResult] = results;

      if (userResult.status === "fulfilled") {
        const updatedUser = userResult.value.data.user;
        setCurrentUser(updatedUser);
        localStorage.setItem("user", JSON.stringify(updatedUser));
      } else {
        throw userResult.reason;
      }

      const requestData =
        requestsResult.status === "fulfilled"
          ? requestsResult.value.data || { incoming: [], outgoing: [] }
          : { incoming: [], outgoing: [] };

      setProfiles(
        profilesResult.status === "fulfilled"
          ? profilesResult.value.data.profiles || []
          : []
      );
      setRequests(requestData);

      if (meetingsResult.status === "fulfilled") {
        const fetchedMeetings = meetingsResult.value.data.meetings || [];
        setMeetings(
          fetchedMeetings.length ? fetchedMeetings : buildMeetingsFromRequests(requestData)
        );
      } else {
        setMeetings(buildMeetingsFromRequests(requestData));
      }

      if (unreadResult.status === "fulfilled") {
        setUnreadCount(Number(unreadResult.value.data.unreadCount || 0));
      } else {
        setUnreadCount(0);
      }

      const failedSections = [];
      if (profilesResult.status === "rejected") failedSections.push("profiles");
      if (requestsResult.status === "rejected") failedSections.push("requests");

      if (failedSections.length) {
        setPageError(`Unable to fetch ${failedSections.join(", ")}.`);
      }

      return {
        requests: requestData,
        meetings:
          meetingsResult.status === "fulfilled"
            ? meetingsResult.value.data.meetings || []
            : [],
      };
    } catch (error) {
      console.error("Dashboard load failed:", error);
      setPageError(
        error.response?.data?.message ||
          "Unable to load dashboard data. Please login again."
      );
      return {
        requests: { incoming: [], outgoing: [] },
        meetings: [],
      };
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem("user");
    navigate("/login");
  }

  if (!currentUser) {
    return (
      <div className="dashboard-page">
        <p className="card-message error">Session not found. Please login again.</p>
        <button type="button" onClick={() => navigate("/login")}>
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-label">Dashboard</p>
          <h1>Welcome, {currentUser.name}</h1>
          <p className="dashboard-subtitle">
            Search students, manage requests, and see recent meetings.
          </p>
        </div>

        <div className="header-actions">
          <button type="button" className="secondary-action chat-button" onClick={() => navigate("/chat")}>
            Chat
            {unreadCount > 0 ? <span className="chat-dot" /> : null}
          </button>
          <button type="button" className="secondary-action" onClick={() => navigate("/profile")}>
            Profile
          </button>
          <button type="button" className="secondary-action" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <section className="section section-top-search">
        <div className="top-search-bar">
          <div>
            <h3>Search Skills</h3>
            <p className="muted-text">Search in the top bar to list matching students.</p>
          </div>
          <input
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="Search skill or student name..."
            className="dashboard-search-input"
          />
        </div>
      </section>

      {loading ? <p className="status-text">Loading your dashboard...</p> : null}
      {pageError ? <p className="card-message error">{pageError}</p> : null}

      {isSearching ? (
        <section className="section section-single">
          <SearchSkill
            currentUser={currentUser}
            profiles={profiles}
            onRefresh={() => fetchDashboardData(currentUser.id)}
            searchText={searchText}
            onSearchTextChange={setSearchText}
            showHeader={false}
          />
        </section>
      ) : (
        <div className="dashboard dashboard-two">
          <section className="section">
            <Requests
              currentUser={currentUser}
              requests={requests}
              onRefresh={() => fetchDashboardData(currentUser.id)}
            />
          </section>

          <section className="section">
            <Meetings
              currentUser={currentUser}
              meetings={meetings}
              onRefresh={() => fetchDashboardData(currentUser.id)}
            />
          </section>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
