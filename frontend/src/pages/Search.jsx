import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import UserCard from "../components/UserCard";
import api, { getErrorMessage } from "../lib/axios";

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [search, setSearch] = useState(initialQuery);
  const [skill, setSkill] = useState(searchParams.get("skill") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [allSkills, setAllSkills] = useState([]);
  const requestId = useRef(0);
  const initialLoadDone = useRef(false);

  const runSearch = useCallback(async (params) => {
    const id = ++requestId.current;
    setLoading(true);
    setError("");
    try {
      const query = {};
      if (params.search.trim()) query.search = params.search.trim();
      if (params.skill.trim()) query.skill = params.skill.trim();
      if (params.location.trim()) query.location = params.location.trim();

      const { data } = await api.get("/api/users", { params: query });
      if (id !== requestId.current) return;
      const list = data.users || [];
      setUsers(list);
      setAllSkills((prev) => {
        const set = new Set(prev);
        list.forEach((u) => (u.skills || []).forEach((s) => set.add(s)));
        return [...set].slice(0, 40);
      });
    } catch (err) {
      if (id === requestId.current) setError(getErrorMessage(err, "Search failed. Please try again."));
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  // Initial load
  useEffect(() => {
    runSearch({ search: initialQuery, skill: searchParams.get("skill") || "", location: searchParams.get("location") || "" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the URL in sync and debounce typing.
  useEffect(() => {
    // Skip the initial render: the effect above already ran the first search.
    // Running it twice caused a second response that could overwrite state
    // updated by a quick connect/bookmark click.
    if (!initialLoadDone.current) {
      initialLoadDone.current = true;
      return undefined;
    }
    const timer = window.setTimeout(() => {
      const next = {};
      if (search.trim()) next.q = search.trim();
      if (skill.trim()) next.skill = skill.trim();
      if (location.trim()) next.location = location.trim();
      setSearchParams(next, { replace: true });
      runSearch({ search, skill, location });
    }, 350);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, skill, location]);

  const flash = (msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const updateUserState = (userId, patch) => {
    setUsers((prev) => prev.map((u) => (u._id === userId ? { ...u, relationship: { ...u.relationship, ...patch } } : u)));
  };

  const handleConnect = async (target) => {
    const rel = target.relationship || {};
    try {
      if (rel.connected) {
        if (!window.confirm(`Remove ${target.name} from connections?`)) return;
        await api.delete(`/api/users/connections/${target._id}`);
        updateUserState(target._id, { connected: false });
        flash("Connection removed.");
      } else if (rel.requestReceived) {
        await api.post(`/api/users/accept/${target._id}`);
        updateUserState(target._id, { connected: true, requestReceived: false });
        flash("Connection accepted.");
      } else if (!rel.requestSent) {
        const { data } = await api.post(`/api/users/connect/${target._id}`);
        updateUserState(target._id, data.status === "connected" ? { connected: true } : { requestSent: true });
        flash(data.message);
      }
    } catch (err) {
      flash(getErrorMessage(err, "Could not update connection."));
    }
  };

  const handleBookmark = async (target) => {
    try {
      const { data } = await api.post(`/api/users/bookmarks/${target._id}`);
      updateUserState(target._id, { bookmarked: data.bookmarked });
      flash(data.message);
    } catch (err) {
      flash(getErrorMessage(err, "Could not update bookmark."));
    }
  };

  const connectLabel = (rel = {}) => {
    if (rel.connected) return "Connected ✓";
    if (rel.requestReceived) return "Accept request";
    if (rel.requestSent) return "Request pending";
    return "Connect";
  };

  const hasFilters = search.trim() || skill.trim() || location.trim();
  const resultsLabel = useMemo(() => `${users.length} ${users.length === 1 ? "person" : "people"} found`, [users.length]);

  return (
    <div className="px-4 lg:px-10 xl:px-24 py-6 max-w-6xl mx-auto w-full">
      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 bg-blue-900 text-white px-4 py-2 rounded-lg shadow-lg">
          {notice}
        </div>
      )}

      <h1 className="text-2xl font-semibold mb-1">Find people</h1>
      <p className="text-sm text-gray-600 mb-4">Search by name, skill, company or location to grow your network.</p>

      <div className="bg-white border border-gray-200 rounded-xl p-4 mb-5 grid grid-cols-1 md:grid-cols-3 gap-3">
        <input
          className="input"
          placeholder="Search name, skill, company..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          aria-label="Search people"
        />
        <input
          className="input"
          placeholder="Filter by skill (e.g. react)"
          value={skill}
          onChange={(e) => setSkill(e.target.value)}
          list="skills-list"
          aria-label="Filter by skill"
        />
        <datalist id="skills-list">
          {allSkills.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <input
          className="input"
          placeholder="Filter by location"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          aria-label="Filter by location"
        />
      </div>

      {allSkills.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          {allSkills.slice(0, 15).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSkill(skill.toLowerCase() === s.toLowerCase() ? "" : s)}
              className={`text-xs px-3 py-1 rounded-full border ${
                skill.toLowerCase() === s.toLowerCase()
                  ? "bg-blue-800 text-white border-blue-800"
                  : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <div className="flex justify-between items-center mb-3 text-sm text-gray-600">
        <span>{loading ? "Searching..." : resultsLabel}</span>
        {hasFilters && (
          <button type="button" onClick={() => { setSearch(""); setSkill(""); setLocation(""); }} className="text-blue-800 hover:underline">
            Clear filters
          </button>
        )}
      </div>

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse space-y-3">
              <div className="flex gap-3">
                <div className="w-14 h-14 rounded-full bg-gray-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-2/3" />
                  <div className="h-3 bg-gray-200 rounded w-1/2" />
                </div>
              </div>
              <div className="h-3 bg-gray-200 rounded w-full" />
            </div>
          ))}
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => runSearch({ search, skill, location })} className="underline font-semibold">Retry</button>
        </div>
      )}

      {!loading && !error && users.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
          <div className="text-lg font-semibold mb-1">No people found</div>
          <p className="text-sm text-gray-600">
            {hasFilters ? "Try a different name, skill or location." : "Invite colleagues to join Global Connect so you can connect with them."}
          </p>
        </div>
      )}

      {!loading && !error && users.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((u) => {
            const rel = u.relationship || {};
            return (
              <UserCard
                key={u._id}
                user={u}
                actions={
                  <>
                    <Link to={`/profile/${u._id}`} className="btn-secondary py-1 px-3">View</Link>
                    <button
                      type="button"
                      onClick={() => handleConnect(u)}
                      disabled={rel.requestSent && !rel.requestReceived}
                      className={`${rel.connected ? "btn-secondary" : "btn-primary"} py-1 px-3 disabled:opacity-60`}
                    >
                      {connectLabel(rel)}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleBookmark(u)}
                      className="btn-secondary py-1 px-3"
                      aria-label={rel.bookmarked ? "Remove bookmark" : "Save profile"}
                    >
                      {rel.bookmarked ? "★ Saved" : "☆ Save"}
                    </button>
                  </>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Search;
