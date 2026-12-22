import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Advertisement from "../components/Advertisement";
import Card from "../components/Card";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import Modal from "../components/Modal";
import UserCard from "../components/UserCard";
import api, { getErrorMessage } from "../lib/axios";
import { useAuth } from "../context/auth";
import { formatDateRange } from "../lib/format";

const emptyProfileForm = { name: "", bio: "", location: "", company: "", profilePic: "", skills: "" };

const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [connections, setConnections] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState(emptyProfileForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  const [eduForm, setEduForm] = useState({ school: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", description: "" });
  const [expForm, setExpForm] = useState({ company: "", position: "", startDate: "", endDate: "", description: "" });
  const [showEduForm, setShowEduForm] = useState(false);
  const [showExpForm, setShowExpForm] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [meRes, connRes, reqRes] = await Promise.all([
        api.get("/api/users/me"),
        api.get("/api/users/connections"),
        api.get("/api/users/requests"),
      ]);
      setProfile(meRes.data);
      setConnections(connRes.data.connections || []);
      setRequests(reqRes.data.requests || []);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load your profile."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const flash = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  };

  const openEdit = () => {
    setForm({
      name: profile?.name || "",
      bio: profile?.bio || "",
      location: profile?.location || "",
      company: profile?.company || "",
      profilePic: profile?.profilePic || "",
      skills: (profile?.skills || []).join(", "),
    });
    setFormError("");
    setEditOpen(true);
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setFormError("");
    if (form.name.trim().length < 2) {
      setFormError("Name must be at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put("/api/users/update", {
        name: form.name.trim(),
        bio: form.bio.trim(),
        location: form.location.trim(),
        company: form.company.trim(),
        profilePic: form.profilePic.trim(),
        skills: form.skills,
      });
      setProfile((prev) => ({ ...prev, ...data }));
      updateUser(data);
      setEditOpen(false);
      flash("Profile updated successfully.");
    } catch (err) {
      setFormError(getErrorMessage(err, "Could not update profile."));
    } finally {
      setSaving(false);
    }
  };

  const handleAddEducation = async (event) => {
    event.preventDefault();
    if (!eduForm.school.trim()) return flash("School is required.");
    try {
      const { data } = await api.post("/api/users/education", eduForm);
      setProfile((prev) => ({ ...prev, education: data.education }));
      setEduForm({ school: "", degree: "", fieldOfStudy: "", startDate: "", endDate: "", description: "" });
      setShowEduForm(false);
      flash("Education added.");
    } catch (err) {
      flash(getErrorMessage(err, "Could not add education."));
    }
  };

  const handleDeleteEducation = async (id) => {
    try {
      const { data } = await api.delete(`/api/users/education/${id}`);
      setProfile((prev) => ({ ...prev, education: data.education }));
    } catch (err) {
      flash(getErrorMessage(err, "Could not delete education."));
    }
  };

  const handleAddExperience = async (event) => {
    event.preventDefault();
    if (!expForm.company.trim()) return flash("Company is required.");
    try {
      const { data } = await api.post("/api/users/experience", expForm);
      setProfile((prev) => ({ ...prev, experience: data.experience }));
      setExpForm({ company: "", position: "", startDate: "", endDate: "", description: "" });
      setShowExpForm(false);
      flash("Experience added.");
    } catch (err) {
      flash(getErrorMessage(err, "Could not add experience."));
    }
  };

  const handleDeleteExperience = async (id) => {
    try {
      const { data } = await api.delete(`/api/users/experience/${id}`);
      setProfile((prev) => ({ ...prev, experience: data.experience }));
    } catch (err) {
      flash(getErrorMessage(err, "Could not delete experience."));
    }
  };

  const handleRequest = async (id, action) => {
    try {
      await api.post(`/api/users/${action}/${id}`);
      setRequests((prev) => prev.filter((r) => r._id !== id));
      if (action === "accept") {
        const { data } = await api.get("/api/users/connections");
        setConnections(data.connections || []);
        flash("Connection accepted.");
      } else {
        flash("Request declined.");
      }
    } catch (err) {
      flash(getErrorMessage(err, "Could not update request."));
    }
  };

  const handleRemoveConnection = async (id) => {
    if (!window.confirm("Remove this connection?")) return;
    try {
      await api.delete(`/api/users/connections/${id}`);
      setConnections((prev) => prev.filter((c) => c._id !== id));
    } catch (err) {
      flash(getErrorMessage(err, "Could not remove connection."));
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="px-4 lg:px-10 xl:px-24 py-10 flex justify-center">
        <div className="w-10 h-10 border-4 border-blue-800 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 lg:px-10 xl:px-24 py-10">
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex justify-between items-center">
          <span>{error}</span>
          <button type="button" onClick={loadAll} className="underline font-semibold">Retry</button>
        </div>
      </div>
    );
  }

  if (!profile) return null;

  const initial = (profile.name || user?.name || "U").charAt(0).toUpperCase();

  return (
    <div className="px-4 lg:px-10 xl:px-24 py-6 mt-2 flex flex-col gap-5 w-full bg-gray-100">
      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 bg-blue-900 text-white px-4 py-2 rounded-lg shadow-lg">
          {notice}
        </div>
      )}

      <div className="flex flex-col lg:flex-row justify-between gap-5">
        <div className="w-full lg:w-[72%] min-w-0">
          <Card padding={0}>
            <div className="relative w-full h-[160px] sm:h-[200px] bg-gradient-to-r from-blue-800 to-green-600 rounded-t-md" />
            <div className="relative">
              <div className="absolute -top-12 left-6">
                {profile.profilePic ? (
                  <img className="rounded-full border-4 border-white w-28 h-28 object-cover bg-white" src={profile.profilePic} alt={profile.name} />
                ) : (
                  <div className="rounded-full border-4 border-white w-28 h-28 bg-blue-100 text-blue-800 flex items-center justify-center text-4xl font-bold">
                    {initial}
                  </div>
                )}
              </div>

              <div className="pt-20 px-6 pb-5">
                <div className="flex justify-between items-start gap-3">
                  <div className="min-w-0">
                    <h1 className="text-2xl font-semibold break-words">{profile.name}</h1>
                    <div className="text-gray-700">{profile.bio || "No bio yet"}</div>
                    <div className="text-sm text-gray-500">{[profile.location, profile.company].filter(Boolean).join(" · ") || "Location and company not set"}</div>
                    <div className="text-sm text-gray-600 mt-1">
                      {profile.connections?.length || 0} connections · {profile.bookmarks?.length || 0} saved profiles
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={openEdit}
                    className="flex items-center gap-1 bg-blue-800 hover:bg-blue-900 text-white px-3 py-2 rounded-lg text-sm font-semibold shrink-0"
                  >
                    <EditIcon fontSize="small" /> Edit profile
                  </button>
                </div>

                <div className="mt-4 flex flex-wrap gap-3">
                  <Link to="/search" className="px-4 py-2 rounded-lg bg-blue-800 text-white font-semibold text-sm hover:bg-blue-900">Find connections</Link>
                  <Link to="/saved" className="px-4 py-2 rounded-lg border border-blue-800 text-blue-800 font-semibold text-sm hover:bg-blue-50">Saved profiles</Link>
                  <button type="button" onClick={handleLogout} className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-600 text-white font-semibold text-sm">Logout</button>
                </div>
              </div>
            </div>
          </Card>

          <div className="mt-5 space-y-5">
            <Card padding={1}>
              <div className="text-xl mb-2">About</div>
              <div className="text-gray-700 text-sm whitespace-pre-line">{profile.bio || "Tell people a little about yourself using Edit profile."}</div>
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
                <div className="text-sm text-gray-500">No skills added yet. Use Edit profile to add your skills.</div>
              )}
            </Card>

            <Card padding={1}>
              <div className="flex justify-between items-center mb-2">
                <div className="text-xl">Experience</div>
                <button type="button" onClick={() => setShowExpForm((v) => !v)} className="text-sm text-blue-800 font-semibold hover:underline">
                  {showExpForm ? "Cancel" : "+ Add experience"}
                </button>
              </div>
              {showExpForm && (
                <form onSubmit={handleAddExperience} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                  <input className="input" placeholder="Company *" value={expForm.company} onChange={(e) => setExpForm({ ...expForm, company: e.target.value })} required />
                  <input className="input" placeholder="Position" value={expForm.position} onChange={(e) => setExpForm({ ...expForm, position: e.target.value })} />
                  <input className="input" type="date" value={expForm.startDate} onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })} />
                  <input className="input" type="date" value={expForm.endDate} onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })} />
                  <textarea className="input sm:col-span-2" rows={2} placeholder="Description" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} />
                  <button type="submit" className="btn-primary sm:col-span-2">Save experience</button>
                </form>
              )}
              {profile.experience?.length ? (
                <ul className="space-y-3">
                  {profile.experience.map((exp) => (
                    <li key={exp._id} className="flex justify-between gap-3 border-b border-gray-100 pb-2">
                      <div>
                        <div className="font-semibold">{exp.position || "Role"}</div>
                        <div className="text-sm text-gray-600">{exp.company}</div>
                        <div className="text-xs text-gray-500">{formatDateRange(exp.startDate, exp.endDate)}</div>
                        {exp.description && <div className="text-sm text-gray-600 mt-1">{exp.description}</div>}
                      </div>
                      <button type="button" onClick={() => handleDeleteExperience(exp._id)} className="text-gray-400 hover:text-red-600 h-fit" aria-label="Delete experience">
                        <DeleteIcon fontSize="small" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                !showExpForm && <div className="text-sm text-gray-500">No experience added yet.</div>
              )}
            </Card>

            <Card padding={1}>
              <div className="flex justify-between items-center mb-2">
                <div className="text-xl">Education</div>
                <button type="button" onClick={() => setShowEduForm((v) => !v)} className="text-sm text-blue-800 font-semibold hover:underline">
                  {showEduForm ? "Cancel" : "+ Add education"}
                </button>
              </div>
              {showEduForm && (
                <form onSubmit={handleAddEducation} className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                  <input className="input" placeholder="School *" value={eduForm.school} onChange={(e) => setEduForm({ ...eduForm, school: e.target.value })} required />
                  <input className="input" placeholder="Degree" value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} />
                  <input className="input" placeholder="Field of study" value={eduForm.fieldOfStudy} onChange={(e) => setEduForm({ ...eduForm, fieldOfStudy: e.target.value })} />
                  <div className="flex gap-2">
                    <input className="input" type="date" value={eduForm.startDate} onChange={(e) => setEduForm({ ...eduForm, startDate: e.target.value })} />
                    <input className="input" type="date" value={eduForm.endDate} onChange={(e) => setEduForm({ ...eduForm, endDate: e.target.value })} />
                  </div>
                  <textarea className="input sm:col-span-2" rows={2} placeholder="Description" value={eduForm.description} onChange={(e) => setEduForm({ ...eduForm, description: e.target.value })} />
                  <button type="submit" className="btn-primary sm:col-span-2">Save education</button>
                </form>
              )}
              {profile.education?.length ? (
                <ul className="space-y-3">
                  {profile.education.map((edu) => (
                    <li key={edu._id} className="flex justify-between gap-3 border-b border-gray-100 pb-2">
                      <div>
                        <div className="font-semibold">{edu.school}</div>
                        <div className="text-sm text-gray-600">{[edu.degree, edu.fieldOfStudy].filter(Boolean).join(", ")}</div>
                        <div className="text-xs text-gray-500">{formatDateRange(edu.startDate, edu.endDate)}</div>
                        {edu.description && <div className="text-sm text-gray-600 mt-1">{edu.description}</div>}
                      </div>
                      <button type="button" onClick={() => handleDeleteEducation(edu._id)} className="text-gray-400 hover:text-red-600 h-fit" aria-label="Delete education">
                        <DeleteIcon fontSize="small" />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                !showEduForm && <div className="text-sm text-gray-500">No education added yet.</div>
              )}
            </Card>

            <Card padding={1}>
              <div className="text-xl mb-2">Connection requests {requests.length > 0 && <span className="text-blue-800">({requests.length})</span>}</div>
              {requests.length === 0 ? (
                <div className="text-sm text-gray-500">No pending requests.</div>
              ) : (
                <ul className="space-y-3">
                  {requests.map((r) => (
                    <li key={r._id} className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2">
                      <Link to={`/profile/${r._id}`} className="flex items-center gap-2 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold shrink-0">
                          {(r.name || "U").charAt(0).toUpperCase()}
                        </span>
                        <span className="truncate">{r.name}</span>
                      </Link>
                      <div className="flex gap-2 shrink-0">
                        <button type="button" onClick={() => handleRequest(r._id, "accept")} className="btn-primary text-sm py-1 px-3">Accept</button>
                        <button type="button" onClick={() => handleRequest(r._id, "reject")} className="btn-secondary text-sm py-1 px-3">Decline</button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card padding={1}>
              <div className="text-xl mb-3">Connections ({connections.length})</div>
              {connections.length === 0 ? (
                <div className="text-sm text-gray-500">
                  No connections yet. <Link to="/search" className="text-blue-800 hover:underline">Find people to connect with</Link>.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {connections.map((c) => (
                    <UserCard
                      key={c._id}
                      user={c}
                      actions={
                        <>
                          <Link to={`/profile/${c._id}`} className="btn-secondary text-sm py-1 px-3">View</Link>
                          <Link to={`/messages?userId=${c._id}`} className="btn-primary text-sm py-1 px-3">Message</Link>
                          <button type="button" onClick={() => handleRemoveConnection(c._id)} className="text-sm text-red-600 hover:underline px-2">Remove</button>
                        </>
                      }
                    />
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>

        <aside className="hidden lg:block lg:w-[26%]">
          <div className="sticky top-19">
            <Advertisement />
          </div>
        </aside>
      </div>

      {editOpen && (
        <Modal closeModal={() => setEditOpen(false)} title="Edit profile">
          <form onSubmit={handleSaveProfile} className="flex flex-col gap-3">
            {formError && (
              <div role="alert" className="text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2">{formError}</div>
            )}
            <label className="text-sm font-medium">
              Full name
              <input className="input mt-1" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </label>
            <label className="text-sm font-medium">
              Bio
              <textarea className="input mt-1" rows={3} maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-sm font-medium">
                Location
                <input className="input mt-1" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              </label>
              <label className="text-sm font-medium">
                Company
                <input className="input mt-1" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
              </label>
            </div>
            <label className="text-sm font-medium">
              Skills (comma separated)
              <input className="input mt-1" placeholder="React, Node.js, MongoDB" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} />
            </label>
            <label className="text-sm font-medium">
              Profile picture URL
              <input className="input mt-1" placeholder="https://..." value={form.profilePic} onChange={(e) => setForm({ ...form, profilePic: e.target.value })} />
            </label>
            <div className="flex justify-end gap-2 mt-2">
              <button type="button" onClick={() => setEditOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary disabled:opacity-60">{saving ? "Saving..." : "Save changes"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default Profile;
