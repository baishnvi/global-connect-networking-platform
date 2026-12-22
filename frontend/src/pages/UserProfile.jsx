import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Card from "../components/Card";
import Advertisement from "../components/Advertisement";
import api, { getErrorMessage } from "../lib/axios";
import { useAuth } from "../context/auth";
import { formatDateRange } from "../lib/format";

const UserProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser, updateUser } = useAuth();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get(`/api/users/${id}`);
      setProfile(data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load this profile."));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const flash = (msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const setRelationship = (patch) => {
    setProfile((prev) => (prev ? { ...prev, relationship: { ...prev.relationship, ...patch } } : prev));
  };

  const handleConnect = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const rel = profile.relationship;
      if (rel.requestReceived) {
        await api.post(`/api/users/accept/${profile._id}`);
        setRelationship({ connected: true, requestReceived: false });
        flash("Connection accepted.");
      } else if (rel.connected) {
        if (!window.confirm("Remove this connection?")) return;
        await api.delete(`/api/users/connections/${profile._id}`);
        setRelationship({ connected: false });
        flash("Connection removed.");
      } else if (!rel.requestSent) {
        const { data } = await api.post(`/api/users/connect/${profile._id}`);
        if (data.status === "connected") {
          setRelationship({ connected: true, requestSent: false });
          flash("You are now connected.");
        } else {
          setRelationship({ requestSent: true });
          flash("Connection request sent.");
        }
      }
    } catch (err) {
      flash(getErrorMessage(err, "Could not update connection."));
    } finally {
      setBusy(false);
    }
  };

  const handleBookmark = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const { data } = await api.post(`/api/users/bookmarks/${profile._id}`);
      setRelationship({ bookmarked: data.bookmarked });
      updateUser({ bookmarks: data.bookmarked ? [...(currentUser?.bookmarks || []), profile._id] : (currentUser?.bookmarks || []).filter((b) => b !== profile._id) });
      flash(data.message);
    } catch (err) {
      flash(getErrorMessage(err, "Could not update bookmark."));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-10 h-10 border-4 border-blue-800 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 lg:px-10 xl:px-24 py-10">
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4">
          {error}{" "}
          <button type="button" onClick={loadProfile} className="underline font-semibold">Retry</button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const rel = profile.relationship || {};
  const initial = (profile.name || "U").charAt(0).toUpperCase();

  const connectLabel = rel.isSelf
    ? null
    : rel.connected
    ? "Connected ✓"
    : rel.requestReceived
    ? "Accept request"
    : rel.requestSent
    ? "Request pending"
    : "Connect";

  return (
    <div className="px-4 lg:px-10 xl:px-24 py-6 mt-2 flex flex-col lg:flex-row gap-5 bg-gray-100">
      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 bg-blue-900 text-white px-4 py-2 rounded-lg shadow-lg">
          {notice}
        </div>
      )}

      <div className="w-full lg:w-[72%] min-w-0 space-y-5">
        <Card padding={0}>
          <div className="w-full h-[140px] sm:h-[180px] bg-gradient-to-r from-blue-800 to-green-600 rounded-t-md" />
          <div className="px-5 sm:px-6 pb-5">
            <div className="-mt-12 mb-3">
              {profile.profilePic ? (
                <img className="rounded-full border-4 border-white w-24 h-24 object-cover bg-white" src={profile.profilePic} alt={profile.name} />
              ) : (
                <div className="rounded-full border-4 border-white w-24 h-24 bg-blue-100 text-blue-800 flex items-center justify-center text-3xl font-bold">
                  {initial}
                </div>
              )}
            </div>
            <h1 className="text-2xl font-semibold break-words">{profile.name}</h1>
            <div className="text-gray-700">{profile.bio || "No bio yet"}</div>
            <div className="text-sm text-gray-500">{[profile.location, profile.company].filter(Boolean).join(" · ") || "No location or company set"}</div>
            <div className="text-sm text-gray-600 mt-1">{profile.connections?.length || 0} connections</div>

            <div className="mt-4 flex flex-wrap gap-2">
              {!rel.isSelf && connectLabel && (
                <button
                  type="button"
                  disabled={busy || (rel.requestSent && !rel.requestReceived)}
                  onClick={handleConnect}
                  className={rel.connected ? "btn-secondary" : "btn-primary disabled:opacity-60"}
                >
                  {connectLabel}
                </button>
              )}
              {!rel.isSelf && (
                <button type="button" onClick={() => navigate(`/messages?userId=${profile._id}`)} className="btn-secondary">
                  Message
                </button>
              )}
              {!rel.isSelf && (
                <button type="button" onClick={handleBookmark} disabled={busy} className="btn-secondary">
                  {rel.bookmarked ? "Saved ★" : "Save profile"}
                </button>
              )}
              {rel.isSelf && (
                <Link to="/profile" className="btn-primary">Edit my profile</Link>
              )}
            </div>
          </div>
        </Card>

        <Card padding={1}>
          <div className="text-xl mb-2">About</div>
          <div className="text-sm text-gray-700 whitespace-pre-line">{profile.bio || "No bio provided."}</div>
        </Card>

        <Card padding={1}>
          <div className="text-xl mb-2">Skills</div>
          {profile.skills?.length ? (
            <div className="flex gap-2 flex-wrap">
              {profile.skills.map((skill) => (
                <span key={skill} className="py-1 px-3 bg-blue-800 text-white rounded-lg text-sm">{skill}</span>
              ))}
            </div>
          ) : (
            <div className="text-sm text-gray-500">No skills listed.</div>
          )}
        </Card>

        {profile.experience?.length > 0 && (
          <Card padding={1}>
            <div className="text-xl mb-2">Experience</div>
            <ul className="space-y-3">
              {profile.experience.map((exp) => (
                <li key={exp._id} className="border-b border-gray-100 pb-2 last:border-0">
                  <div className="font-semibold">{exp.position || "Role"}</div>
                  <div className="text-sm text-gray-600">{exp.company}</div>
                  <div className="text-xs text-gray-500">{formatDateRange(exp.startDate, exp.endDate)}</div>
                  {exp.description && <div className="text-sm text-gray-600 mt-1">{exp.description}</div>}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {profile.education?.length > 0 && (
          <Card padding={1}>
            <div className="text-xl mb-2">Education</div>
            <ul className="space-y-3">
              {profile.education.map((edu) => (
                <li key={edu._id} className="border-b border-gray-100 pb-2 last:border-0">
                  <div className="font-semibold">{edu.school}</div>
                  <div className="text-sm text-gray-600">{[edu.degree, edu.fieldOfStudy].filter(Boolean).join(", ")}</div>
                  <div className="text-xs text-gray-500">{formatDateRange(edu.startDate, edu.endDate)}</div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>

      <aside className="hidden lg:block lg:w-[26%]">
        <div className="sticky top-19">
          <Advertisement />
        </div>
      </aside>
    </div>
  );
};

export default UserProfile;
