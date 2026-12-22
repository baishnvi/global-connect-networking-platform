import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import UserCard from "../components/UserCard";
import api, { getErrorMessage } from "../lib/axios";

const Saved = () => {
  const [bookmarks, setBookmarks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/api/users/bookmarks");
      setBookmarks(data.bookmarks || []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load saved profiles."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  const handleRemove = async (id) => {
    try {
      const { data } = await api.post(`/api/users/bookmarks/${id}`);
      if (!data.bookmarked) setBookmarks((prev) => prev.filter((u) => u._id !== id));
      setNotice(data.message);
      window.setTimeout(() => setNotice(""), 2500);
    } catch (err) {
      setError(getErrorMessage(err, "Could not update bookmark."));
    }
  };

  return (
    <div className="px-4 lg:px-10 xl:px-24 py-6 max-w-6xl mx-auto w-full">
      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 bg-blue-900 text-white px-4 py-2 rounded-lg shadow-lg">{notice}</div>
      )}
      <h1 className="text-2xl font-semibold mb-1">Saved profiles</h1>
      <p className="text-sm text-gray-600 mb-5">Profiles you bookmarked for later.</p>

      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse h-36" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex justify-between">
          <span>{error}</span>
          <button type="button" onClick={loadBookmarks} className="underline font-semibold">Retry</button>
        </div>
      )}

      {!loading && !error && bookmarks.length === 0 && (
        <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
          <div className="text-lg font-semibold mb-1">No saved profiles yet</div>
          <p className="text-sm text-gray-600 mb-4">Bookmark people from search or their profile to keep them here.</p>
          <Link to="/search" className="btn-primary">Find people</Link>
        </div>
      )}

      {!loading && !error && bookmarks.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {bookmarks.map((u) => (
            <UserCard
              key={u._id}
              user={u}
              actions={
                <>
                  <Link to={`/profile/${u._id}`} className="btn-secondary py-1 px-3">View profile</Link>
                  <button type="button" onClick={() => handleRemove(u._id)} className="btn-secondary py-1 px-3">Remove</button>
                </>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default Saved;
