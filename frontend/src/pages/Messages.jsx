import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SendIcon from "@mui/icons-material/Send";
import api, { getErrorMessage, resolveMediaUrl } from "../lib/axios";
import { useAuth } from "../context/auth";
import { timeAgo } from "../lib/format";

const Avatar = ({ user, size = "w-11 h-11" }) => {
  const name = user?.name || "U";
  if (user?.profilePic) {
    return <img src={resolveMediaUrl(user.profilePic)} alt={name} className={`${size} rounded-full object-cover shrink-0 border border-gray-200`} />;
  }
  return (
    <div className={`${size} rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold shrink-0`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
};

const Messages = () => {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeId = searchParams.get("userId") || "";

  const [users, setUsers] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [listFilter, setListFilter] = useState("");
  const bottomRef = useRef(null);

  const loadSidebar = useCallback(async () => {
    try {
      const [usersRes, convRes] = await Promise.all([
        api.get("/api/messages/user-profile"),
        api.get("/api/messages/conversations"),
      ]);
      setUsers(usersRes.data || []);
      setConversations(convRes.data || []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load contacts."));
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    loadSidebar();
  }, [loadSidebar]);

  const activeUser = users.find((u) => u._id === activeId) || null;

  const loadMessages = useCallback(async (userId, { silent = false } = {}) => {
    if (!userId) {
      setMessages([]);
      return;
    }
    if (!silent) setLoadingMessages(true);
    try {
      const { data } = await api.get(`/api/messages/${userId}`);
      setMessages(Array.isArray(data) ? data : []);
    } catch (err) {
      if (!silent) setError(getErrorMessage(err, "Could not load messages."));
    } finally {
      if (!silent) setLoadingMessages(false);
    }
  }, []);

  useEffect(() => {
    setError("");
    loadMessages(activeId);
    if (!activeId) return undefined;
    // Light polling keeps the conversation fresh without extra dependencies.
    const timer = window.setInterval(() => loadMessages(activeId, { silent: true }), 5000);
    return () => window.clearInterval(timer);
  }, [activeId, loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const selectUser = (id) => {
    setSearchParams({ userId: id });
    setError("");
  };

  const handleSend = async (event) => {
    event.preventDefault();
    const body = text.trim();
    if (!body || !activeId || sending) return;
    setSending(true);
    setError("");
    try {
      const { data } = await api.post("/api/messages", { receiver: activeId, message: body });
      setMessages((prev) => [...prev, data]);
      setText("");
      loadSidebar();
    } catch (err) {
      setError(getErrorMessage(err, "Message could not be sent."));
    } finally {
      setSending(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = listFilter.trim().toLowerCase();
    if (!q) return true;
    return (u.name || "").toLowerCase().includes(q) || (u.company || "").toLowerCase().includes(q);
  });

  const lastMessageFor = (userId) => conversations.find((c) => String(c.user?._id) === String(userId))?.lastMessage;

  return (
    <div className="px-4 lg:px-10 xl:px-24 py-6 w-full bg-gray-100">
      <div className="bg-white border border-gray-300 rounded-md overflow-hidden">
        <div className="border-b border-gray-300 px-5 py-3 font-semibold text-lg">Messaging</div>

        <div className="flex flex-col md:flex-row min-h-[560px]">
          {/* Contacts */}
          <div className="w-full md:w-[35%] border-b md:border-b-0 md:border-r border-gray-300 flex flex-col">
            <div className="p-3 border-b border-gray-200">
              <input
                className="input"
                placeholder="Search contacts"
                value={listFilter}
                onChange={(e) => setListFilter(e.target.value)}
                aria-label="Search contacts"
              />
            </div>
            <div className="flex-1 overflow-y-auto max-h-[300px] md:max-h-[520px]">
              {loadingUsers && <div className="p-4 text-sm text-gray-500">Loading contacts...</div>}
              {!loadingUsers && filteredUsers.length === 0 && (
                <div className="p-4 text-sm text-gray-500">
                  No contacts found. <Link to="/search" className="text-blue-800 hover:underline">Find people</Link>
                </div>
              )}
              {filteredUsers.map((u) => {
                const last = lastMessageFor(u._id);
                const active = u._id === activeId;
                return (
                  <button
                    key={u._id}
                    type="button"
                    onClick={() => selectUser(u._id)}
                    className={`w-full text-left flex items-center gap-3 p-3 border-b border-gray-100 hover:bg-gray-100 ${active ? "bg-blue-50" : ""}`}
                  >
                    <Avatar user={u} />
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{u.name}</div>
                      <div className="text-xs text-gray-500 truncate">
                        {last?.message || u.company || "Start a conversation"}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chat */}
          <div className="w-full md:w-[65%] flex flex-col">
            {!activeId ? (
              <div className="flex-1 flex items-center justify-center text-gray-500 p-8 text-center">
                Select a contact to start messaging.
              </div>
            ) : (
              <>
                <div className="border-b border-gray-200 px-4 py-3 flex items-center gap-3">
                  <Avatar user={activeUser || { name: "User" }} size="w-9 h-9" />
                  <div className="min-w-0">
                    <Link to={`/profile/${activeId}`} className="font-semibold hover:underline block truncate">
                      {activeUser?.name || "User"}
                    </Link>
                    <div className="text-xs text-gray-500 truncate">{activeUser?.company || activeUser?.location || ""}</div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[380px] min-h-[260px] bg-gray-50">
                  {loadingMessages && <div className="text-sm text-gray-500 text-center">Loading messages...</div>}
                  {!loadingMessages && messages.length === 0 && (
                    <div className="text-sm text-gray-500 text-center">No messages yet. Say hello!</div>
                  )}
                  {!loadingMessages &&
                    messages.map((msg) => {
                      const mine = String(msg.sender) === String(currentUser?._id);
                      return (
                        <div key={msg._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                          <div
                            className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${
                              mine ? "bg-blue-800 text-white rounded-br-sm" : "bg-white border border-gray-200 text-gray-800 rounded-bl-sm"
                            }`}
                          >
                            {msg.image && (
                              <img src={resolveMediaUrl(msg.image)} alt="attachment" className="rounded-lg max-h-48 mb-1" />
                            )}
                            {msg.message && <div className="break-words whitespace-pre-line">{msg.message}</div>}
                            <div className={`text-[10px] mt-1 ${mine ? "text-blue-200" : "text-gray-400"}`}>{timeAgo(msg.createdAt)}</div>
                          </div>
                        </div>
                      );
                    })}
                  <div ref={bottomRef} />
                </div>

                {error && (
                  <div role="alert" className="mx-3 mt-2 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2">
                    {error}
                  </div>
                )}

                <form onSubmit={handleSend} className="p-3 border-t border-gray-200 flex gap-2 items-end">
                  <textarea
                    rows={2}
                    className="flex-1 bg-gray-100 outline-none rounded-xl text-sm p-3 resize-none focus:ring-2 focus:ring-blue-700"
                    placeholder="Write a message..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                    maxLength={2000}
                  />
                  <button
                    type="submit"
                    disabled={sending || !text.trim()}
                    className="bg-blue-950 hover:bg-blue-900 disabled:bg-blue-300 text-white px-4 py-3 rounded-xl flex items-center gap-1"
                  >
                    <SendIcon fontSize="small" /> <span className="hidden sm:inline">{sending ? "Sending" : "Send"}</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Messages;
