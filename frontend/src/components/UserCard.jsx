import { Link } from "react-router-dom";

const UserCard = ({ user, actions, footer }) => {
  const name = user?.name || "Unnamed user";
  const initial = name.charAt(0).toUpperCase();

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 flex flex-col gap-3 h-full">
      <div className="flex gap-3 items-start">
        {user?.profilePic ? (
          <img
            src={user.profilePic}
            alt={name}
            className="w-14 h-14 rounded-full object-cover border border-gray-200"
          />
        ) : (
          <div className="w-14 h-14 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xl font-bold">
            {initial}
          </div>
        )}
        <div className="min-w-0">
          <Link to={`/profile/${user?._id}`} className="text-lg font-semibold hover:underline truncate block">
            {name}
          </Link>
          <div className="text-sm text-gray-600 truncate">
            {[user?.company, user?.location].filter(Boolean).join(" · ") || "No details yet"}
          </div>
        </div>
      </div>

      {user?.bio && <p className="text-sm text-gray-600 line-clamp-3">{user.bio}</p>}

      {Array.isArray(user?.skills) && user.skills.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {user.skills.slice(0, 6).map((skill) => (
            <span key={skill} className="text-xs bg-gray-100 text-gray-700 px-2 py-1 rounded-full">
              {skill}
            </span>
          ))}
        </div>
      )}

      {actions && <div className="flex flex-wrap gap-2 mt-auto">{actions}</div>}
      {footer}
    </div>
  );
};

export default UserCard;
