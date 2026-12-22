import { useState } from "react";
import Card from "./Card";
import ThumbUpIcon from "@mui/icons-material/ThumbUp";
import ThumbUpOutlinedIcon from "@mui/icons-material/ThumbUpOutlined";
import CommentIcon from "@mui/icons-material/Comment";
import DeleteIcon from "@mui/icons-material/Delete";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../lib/axios";
import { timeAgo } from "../lib/format";

const Avatar = ({ user, size = "w-12 h-12" }) => {
  const name = user?.name || "User";
  if (user?.profilePic) {
    return <img src={resolveMediaUrl(user.profilePic)} alt={name} className={`rounded-full ${size} object-cover border border-gray-200`} />;
  }
  return (
    <div className={`rounded-full ${size} bg-blue-100 text-blue-800 flex items-center justify-center font-bold shrink-0`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
};

const Post = ({ post, currentUserId, onLike, onComment, onDelete }) => {
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const likes = Array.isArray(post.likes) ? post.likes : [];
  const comments = Array.isArray(post.comments) ? post.comments : [];
  const liked = likes.some((like) => String(like.user?._id || like.user) === String(currentUserId));
  const author = post.user || {};
  const isOwner = String(author._id || author) === String(currentUserId);

  const handleComment = async (event) => {
    event.preventDefault();
    const text = commentText.trim();
    if (!text || submitting) return;
    setSubmitting(true);
    try {
      await onComment(post._id, text);
      setCommentText("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card padding={0}>
      <div className="flex gap-3 p-4 items-start">
        <Link to={author._id ? `/profile/${author._id}` : "/profile"}>
          <Avatar user={author} />
        </Link>
        <div className="min-w-0 flex-1">
          <Link to={author._id ? `/profile/${author._id}` : "/profile"} className="text-lg font-semibold hover:underline block truncate">
            {author.name || "Global Connect user"}
          </Link>
          <div className="text-xs text-gray-500">{timeAgo(post.createdAt)}</div>
        </div>
        {isOwner && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(post._id)}
            className="text-gray-400 hover:text-red-600 p-1"
            aria-label="Delete post"
            title="Delete post"
          >
            <DeleteIcon fontSize="small" />
          </button>
        )}
      </div>

      {post.content && <div className="text-base px-4 pb-3 whitespace-pre-line break-words">{post.content}</div>}

      {post.image && (
        <div className="w-full max-h-[420px] overflow-hidden bg-gray-50">
          <img className="w-full max-h-[420px] object-contain" src={resolveMediaUrl(post.image)} alt="Post attachment" />
        </div>
      )}

      <div className="my-2 px-4 py-2 flex justify-between items-center text-sm text-gray-600">
        <div className="flex gap-1 items-center">
          <ThumbUpIcon sx={{ color: "blue", fontSize: 14 }} /> {likes.length} {likes.length === 1 ? "Like" : "Likes"}
        </div>
        <button type="button" className="flex gap-1 items-center hover:underline" onClick={() => setShowComments((v) => !v)}>
          <CommentIcon sx={{ color: "green", fontSize: 14 }} /> {comments.length} {comments.length === 1 ? "Comment" : "Comments"}
        </button>
      </div>

      <div className="flex p-1 border-t border-gray-100">
        <button
          type="button"
          onClick={() => onLike(post._id)}
          className="w-1/2 justify-center flex gap-2 items-center p-2 cursor-pointer hover:bg-gray-100 rounded-md"
        >
          {liked ? <ThumbUpIcon sx={{ fontSize: 20, color: "blue" }} /> : <ThumbUpOutlinedIcon sx={{ fontSize: 20, color: "gray" }} />}
          <span>{liked ? "Liked" : "Like"}</span>
        </button>
        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          className="w-1/2 justify-center flex gap-2 items-center p-2 cursor-pointer hover:bg-gray-100 rounded-md"
        >
          <CommentIcon sx={{ fontSize: 20, color: "green" }} /> <span>Comment</span>
        </button>
      </div>

      {showComments && (
        <div className="p-4 w-full border-t border-gray-100">
          <form className="w-full flex gap-2 mb-3" onSubmit={handleComment}>
            <input
              placeholder="Add a comment"
              className="w-full border border-gray-300 py-2 px-4 rounded-3xl focus:outline-none focus:border-blue-700 text-sm"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              maxLength={1000}
            />
            <button
              type="submit"
              disabled={submitting || !commentText.trim()}
              className="cursor-pointer bg-blue-800 hover:bg-blue-900 disabled:bg-blue-300 text-white rounded-3xl py-1 px-4 text-sm"
            >
              {submitting ? "..." : "Send"}
            </button>
          </form>

          {comments.length === 0 && <div className="text-sm text-gray-500">No comments yet. Be the first to comment.</div>}

          <div className="space-y-3">
            {comments.map((comment) => (
              <div key={comment._id || `${comment.user}-${comment.date}`} className="flex gap-3">
                <Avatar user={comment.user} size="w-9 h-9" />
                <div className="bg-gray-100 rounded-xl px-3 py-2 text-sm min-w-0">
                  <div className="font-semibold">{comment.user?.name || "User"}</div>
                  <div className="break-words">{comment.text}</div>
                  <div className="text-xs text-gray-400">{timeAgo(comment.date || comment.createdAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
};

export default Post;
