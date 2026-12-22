import Card from "./Card";
import { Link } from "react-router-dom";

const ProfileCard = ({ profile }) => {
  if (!profile) {
    return (
      <Card padding={1}>
        <div className="animate-pulse space-y-3">
          <div className="h-20 bg-gray-200 rounded-md" />
          <div className="h-4 bg-gray-200 rounded w-2/3" />
          <div className="h-3 bg-gray-200 rounded w-full" />
          <div className="h-3 bg-gray-200 rounded w-1/2" />
        </div>
      </Card>
    );
  }

  const initial = (profile.name || "U").charAt(0).toUpperCase();

  return (
    <Card padding={0}>
      <div className="relative h-25">
        <div className="relative w-full h-22 rounded-t-md bg-gradient-to-r from-blue-800 to-green-600" />
        <div className="absolute top-14 left-6 z-10">
          {profile.profilePic ? (
            <img
              src={profile.profilePic}
              alt={profile.name}
              className="rounded-full h-16 w-16 border-2 border-white object-cover bg-white"
            />
          ) : (
            <div className="rounded-full h-16 w-16 border-2 border-white bg-blue-100 text-blue-800 flex items-center justify-center text-2xl font-bold">
              {initial}
            </div>
          )}
        </div>
      </div>
      <div className="p-5">
        <Link to="/profile" className="text-xl font-semibold hover:underline block">
          {profile.name}
        </Link>
        <div className="text-sm my-1 text-gray-700">{profile.bio || "No bio yet"}</div>
        <div className="text-sm my-1 text-gray-500">{profile.location || "Location not set"}</div>
        <div className="text-sm my-1 text-gray-500">{profile.company || "No company"}</div>
        <Link to="/profile" className="inline-block mt-2 text-sm text-blue-800 hover:underline">
          {profile.connections?.length || 0} connections
        </Link>
      </div>
    </Card>
  );
};

export default ProfileCard;
