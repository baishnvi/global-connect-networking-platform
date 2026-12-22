import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Card from "../components/Card";
import ProfileCard from "../components/ProfileCard";
import VideoCallIcon from "@mui/icons-material/VideoCall";
import InsertPhotoIcon from "@mui/icons-material/InsertPhoto";
import ArticleIcon from "@mui/icons-material/Article";
import Advertisement from "../components/Advertisement";
import Post from "../components/Post";
import Modal from "../components/Modal";
import AddModal from "../components/AddModal";
import api, { getErrorMessage } from "../lib/axios";
import { useAuth } from "../context/auth";

const Feeds = () => {
  const { user, updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [addPostModal, setAddPostModal] = useState(false);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [meRes, feedRes] = await Promise.all([
        api.get("/api/users/me"),
        api.get("/api/posts/feed"),
      ]);
      setProfile(meRes.data);
      updateUser(meRes.data);
      setPosts(Array.isArray(feedRes.data) ? feedRes.data : []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your feed."));
    } finally {
      setLoading(false);
    }
  }, [updateUser]);

  useEffect(() => {
    loadFeed();
  }, [loadFeed]);

  const handleCreated = (newPost) => {
    setPosts((prev) => [newPost, ...prev]);
  };

  const handleLike = async (postId) => {
    try {
      const { data } = await api.put(`/api/posts/${postId}/like`);
      setPosts((prev) => prev.map((p) => (p._id === postId ? data : p)));
    } catch (err) {
      alert(getErrorMessage(err, "Could not update like."));
    }
  };

  const handleComment = async (postId, text) => {
    const { data } = await api.post(`/api/posts/${postId}/comment`, { text });
    setPosts((prev) => prev.map((p) => (p._id === postId ? data : p)));
  };

  const handleDelete = async (postId) => {
    if (!window.confirm("Delete this post?")) return;
    try {
      await api.delete(`/api/posts/${postId}`);
      setPosts((prev) => prev.filter((p) => p._id !== postId));
    } catch (err) {
      alert(getErrorMessage(err, "Could not delete post."));
    }
  };

  return (
    <div className="px-4 lg:px-10 xl:px-24 py-6 flex gap-5 w-full bg-gray-100">
      {/* Left Side */}
      <aside className="w-[24%] max-w-[260px] hidden lg:block py-2 shrink-0">
        <div className="h-fit">
          <ProfileCard profile={profile} />
        </div>
        <div className="w-full my-5">
          <Card padding={1}>
            <div className="w-full flex justify-between text-sm">
              <div>Connections</div>
              <div className="text-blue-900">{profile?.connections?.length || 0}</div>
            </div>
            <div className="w-full flex justify-between text-sm mt-1">
              <div>Bookmarks</div>
              <div className="text-blue-900">{profile?.bookmarks?.length || 0}</div>
            </div>
          </Card>
        </div>
      </aside>

      {/* Center */}
      <section className="w-full lg:w-[52%] py-2 min-w-0">
        <Card padding={1}>
          <div className="flex gap-2 items-center">
            {profile?.profilePic ? (
              <img src={profile.profilePic} alt={profile.name} className="rounded-full w-12 h-12 object-cover border border-gray-200" />
            ) : (
              <div className="rounded-full w-12 h-12 bg-blue-100 text-blue-800 flex items-center justify-center font-bold text-lg">
                {(profile?.name || user?.name || "U").charAt(0).toUpperCase()}
              </div>
            )}
            <button
              type="button"
              onClick={() => setAddPostModal(true)}
              className="w-full text-left border border-gray-300 py-3 px-4 rounded-3xl cursor-pointer hover:bg-gray-100"
            >
              Start a post
            </button>
          </div>

          <div className="w-full flex mt-4">
            <button type="button" onClick={() => setAddPostModal(true)} className="flex gap-2 p-2 cursor-pointer justify-center rounded-lg w-1/3 hover:bg-gray-100 text-sm">
              <VideoCallIcon sx={{ color: "green" }} /> Video
            </button>
            <button type="button" onClick={() => setAddPostModal(true)} className="flex gap-2 p-2 cursor-pointer justify-center rounded-lg w-1/3 hover:bg-gray-100 text-sm">
              <InsertPhotoIcon sx={{ color: "blue" }} /> Photo
            </button>
            <button type="button" onClick={() => setAddPostModal(true)} className="flex gap-2 p-2 cursor-pointer justify-center rounded-lg w-1/3 hover:bg-gray-100 text-sm">
              <ArticleIcon sx={{ color: "orange" }} /> Article
            </button>
          </div>
        </Card>

        <div className="border-b border-gray-300 w-full my-5" />

        {loading && (
          <div className="flex flex-col gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="bg-white rounded-md border border-gray-200 p-4 animate-pulse space-y-3">
                <div className="h-4 bg-gray-200 rounded w-1/3" />
                <div className="h-3 bg-gray-200 rounded w-full" />
                <div className="h-3 bg-gray-200 rounded w-2/3" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex justify-between items-center gap-3">
            <span>{error}</span>
            <button type="button" onClick={loadFeed} className="underline font-semibold">Retry</button>
          </div>
        )}

        {!loading && !error && posts.length === 0 && (
          <Card padding={5}>
            <div className="text-center py-8">
              <div className="text-xl font-semibold mb-2">Your feed is empty</div>
              <p className="text-gray-600 mb-4">
                Posts from you and your connections will appear here. Find people to connect with to fill your feed.
              </p>
              <Link to="/search" className="inline-block bg-blue-800 hover:bg-blue-900 text-white px-5 py-2 rounded-full">
                Find people to connect
              </Link>
            </div>
          </Card>
        )}

        {!loading && !error && posts.length > 0 && (
          <div className="flex flex-col gap-5">
            {posts.map((post) => (
              <Post
                key={post._id}
                post={post}
                currentUserId={user?._id}
                onLike={handleLike}
                onComment={handleComment}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </section>

      {/* Right Side */}
      <aside className="w-[24%] max-w-[260px] py-2 hidden xl:block shrink-0">
        <Card padding={1}>
          <div className="text-lg font-semibold">Global News</div>
          <div className="text-gray-600 text-sm">Top Stories</div>
          <div className="my-2">
            <div className="text-sm">Buffett to remain Berkshire chair</div>
            <div className="text-xs text-gray-400">2h ago</div>
          </div>
          <div className="my-2">
            <div className="text-sm">Foreign investments surge again</div>
            <div className="text-xs text-gray-400">3h ago</div>
          </div>
        </Card>

        <div className="my-5 sticky top-19">
          <Advertisement />
        </div>
      </aside>

      {addPostModal && (
        <Modal closeModal={() => setAddPostModal(false)} title="Create a post">
          <AddModal onCreated={handleCreated} onClose={() => setAddPostModal(false)} />
        </Modal>
      )}
    </div>
  );
};

export default Feeds;
