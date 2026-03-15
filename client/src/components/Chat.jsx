import { useEffect, useMemo, useRef, useState } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import "../styles/card.css";

const socket = io("http://localhost:5000", {
  autoConnect: false,
});

function Chat({ currentUser, requests, meetings, profiles }) {
  const [selectedUser, setSelectedUser] = useState(null);
  const [conversationMap, setConversationMap] = useState({});
  const [messageText, setMessageText] = useState("");
  const [searchText, setSearchText] = useState("");
  const [error, setError] = useState("");
  const chatBoxRef = useRef(null);

  const profileMap = useMemo(() => {
    const map = new Map();

    profiles.forEach((profile) => {
      map.set(Number(profile.id), profile);
    });

    map.set(Number(currentUser.id), currentUser);
    return map;
  }, [currentUser, profiles]);

  const contacts = useMemo(() => {
    const map = new Map();

    requests.incoming.forEach((request) => {
      const profile = profileMap.get(Number(request.sender_id));
      map.set(Number(request.sender_id), {
        id: Number(request.sender_id),
        name: request.sender_name,
        email: profile?.email || "Email not available",
        dept: profile?.dept || "Department not available",
        year: profile?.year || "Year not available",
        source: "Requested you",
      });
    });

    requests.outgoing.forEach((request) => {
      const profile = profileMap.get(Number(request.receiver_id));
      map.set(Number(request.receiver_id), {
        id: Number(request.receiver_id),
        name: request.receiver_name,
        email: profile?.email || "Email not available",
        dept: profile?.dept || "Department not available",
        year: profile?.year || "Year not available",
        source: "You requested",
      });
    });

    meetings.forEach((meeting) => {
      const isUserA = Number(meeting.user_a) === Number(currentUser.id);
      const otherUserId = Number(isUserA ? meeting.user_b : meeting.user_a);
      const otherUserName = isUserA ? meeting.user_b_name : meeting.user_a_name;
      const profile = profileMap.get(otherUserId);

      map.set(otherUserId, {
        id: otherUserId,
        name: otherUserName,
        email: profile?.email || "Email not available",
        dept: profile?.dept || "Department not available",
        year: profile?.year || "Year not available",
        source: "Approved / meeting",
      });
    });

    return Array.from(map.values());
  }, [currentUser.id, meetings, profileMap, requests.incoming, requests.outgoing]);

  const filteredContacts = useMemo(() => {
    const keyword = searchText.trim().toLowerCase();

    if (!keyword) {
      return contacts;
    }

    return contacts.filter((contact) => {
      return (
        contact.name.toLowerCase().includes(keyword) ||
        contact.email.toLowerCase().includes(keyword) ||
        String(contact.dept).toLowerCase().includes(keyword) ||
        String(contact.year).toLowerCase().includes(keyword)
      );
    });
  }, [contacts, searchText]);

  const messages = selectedUser ? conversationMap[selectedUser.id] || [] : [];

  useEffect(() => {
    if (!contacts.length) {
      setSelectedUser(null);
      return;
    }

    const selectedStillExists = contacts.some(
      (contact) => Number(contact.id) === Number(selectedUser?.id)
    );

    if (!selectedStillExists) {
      setSelectedUser(null);
    }
  }, [contacts, selectedUser]);

  useEffect(() => {
    socket.connect();

    function registerCurrentUser() {
      socket.emit("register_user", currentUser.id);
    }

    function handleIncomingMessage(message) {
      const otherUserId =
        Number(message.sender_id) === Number(currentUser.id)
          ? Number(message.receiver_id)
          : Number(message.sender_id);

      setConversationMap((current) => ({
        ...current,
        [otherUserId]: (current[otherUserId] || []).some(
          (item) => String(item.id) === String(message.id)
        )
          ? current[otherUserId] || []
          : [...(current[otherUserId] || []), message],
      }));
    }

    socket.on("connect", registerCurrentUser);
    socket.on("receive_message", handleIncomingMessage);

    if (socket.connected) {
      registerCurrentUser();
    }

    return () => {
      socket.off("connect", registerCurrentUser);
      socket.off("receive_message", handleIncomingMessage);
      socket.disconnect();
    };
  }, [currentUser.id]);

  useEffect(() => {
    if (!selectedUser?.id) {
      return;
    }

    fetchConversation(selectedUser.id);
    markConversationRead(selectedUser.id);
  }, [selectedUser?.id]);

  useEffect(() => {
    if (!chatBoxRef.current) {
      return;
    }

    chatBoxRef.current.scrollTop = chatBoxRef.current.scrollHeight;
  }, [messages, selectedUser]);

  async function fetchConversation(receiverId) {
    try {
      const response = await api.get(`/chat/${currentUser.id}/${receiverId}`);
      setConversationMap((current) => ({
        ...current,
        [receiverId]: response.data.messages || [],
      }));
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load messages.");
    }
  }

  async function markConversationRead(contactId) {
    try {
      await api.post("/chat/read", {
        user_id: currentUser.id,
        contact_id: contactId,
      });
    } catch (requestError) {
      // Keep chat usable even if unread tracking fails.
    }
  }

  function sendMessage() {
    if (!selectedUser) {
      setError("Choose one person to start one-to-one chat.");
      return;
    }

    if (!messageText.trim()) {
      setError("Type a message before sending.");
      return;
    }

    socket.emit("send_message", {
      sender_id: currentUser.id,
      receiver_id: selectedUser.id,
      message: messageText.trim(),
    });

    setMessageText("");
    setError("");
  }

  return (
    <div>
      <h3>Chat</h3>
      <p className="muted-text">
        One-to-one live chat is available only for requested or approved students.
      </p>

      {contacts.length ? (
        <div className="chat-layout">
          <div className="chat-users">
            <input
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              placeholder="Search person by name, email, dept..."
            />

            <div className="chat-contact-list">
              {filteredContacts.length ? (
                filteredContacts.map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    className={`chat-user ${selectedUser?.id === contact.id ? "active" : ""}`}
                    onClick={() => setSelectedUser(contact)}
                  >
                    <span className="chat-user-name">{contact.name}</span>
                    <span className="chat-user-meta">{contact.email}</span>
                    <span className="chat-user-meta">
                      {contact.dept} - Year {contact.year}
                    </span>
                    <span className="chat-user-tag">{contact.source}</span>
                  </button>
                ))
              ) : (
                <p className="muted-text">No matching chat person found.</p>
              )}
            </div>
          </div>

          <div>
            {selectedUser ? (
              <>
                <div className="selected-chat-header">
                  <p>
                    <b>{selectedUser.name}</b>
                  </p>
                  <p className="muted-text">{selectedUser.email}</p>
                  <p className="muted-text">
                    {selectedUser.dept} - Year {selectedUser.year}
                  </p>
                </div>

                <div className="chat-box" ref={chatBoxRef}>
                  {messages.length ? (
                    messages.map((item) => (
                      <div
                        key={item.id}
                        className={`message-bubble ${
                          Number(item.sender_id) === Number(currentUser.id) ? "sent" : "received"
                        }`}
                      >
                        {item.message}
                      </div>
                    ))
                  ) : (
                    <p className="muted-text">No messages yet.</p>
                  )}
                </div>

                <div className="chat-input-row">
                  <input
                    value={messageText}
                    onChange={(event) => setMessageText(event.target.value)}
                    placeholder="Type message"
                  />
                  <button type="button" onClick={sendMessage}>
                    Send
                  </button>
                </div>
              </>
            ) : (
              <div className="chat-empty-state">
                <h4>Select a person</h4>
                <p className="muted-text">
                  Choose one contact from the left side to open the conversation.
                </p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <p className="muted-text">
          Chat becomes available after you request someone, receive a request, or
          get a meeting approved.
        </p>
      )}

      {error ? <p className="card-message error">{error}</p> : null}
    </div>
  );
}

export default Chat;
