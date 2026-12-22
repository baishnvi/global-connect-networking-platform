import { useCallback, useEffect, useState } from "react";
import JobCard from "../components/JobCard";
import Modal from "../components/Modal";
import api, { getErrorMessage } from "../lib/axios";
import { useAuth } from "../context/auth";
import { timeAgo } from "../lib/format";

const JobsPage = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [search, setSearch] = useState("");
  const [location, setLocation] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [jobForm, setJobForm] = useState({ title: "", description: "", skills: "", location: "" });
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const loadJobs = useCallback(async (params = {}) => {
    setLoading(true);
    setError("");
    try {
      const query = {};
      if (params.search?.trim()) query.search = params.search.trim();
      if (params.location?.trim()) query.location = params.location.trim();
      const { data } = await api.get("/api/jobs", { params: query });
      const list = Array.isArray(data) ? data : [];
      setJobs(list);
      setSelectedJob((prev) => (prev ? list.find((j) => j._id === prev._id) || null : null));
    } catch (err) {
      setError(getErrorMessage(err, "Could not load jobs."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const flash = (msg) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(""), 3000);
  };

  const handleSearch = (event) => {
    event.preventDefault();
    loadJobs({ search, location });
  };

  const handleApply = async (job) => {
    try {
      const { data } = await api.post(`/api/jobs/${job._id}/apply`);
      flash(data.message || "Applied successfully");
      loadJobs({ search, location });
    } catch (err) {
      flash(getErrorMessage(err, "Could not apply for this job."));
    }
  };

  const handleSave = async (job) => {
    try {
      const saved = (job.savedBy || []).some((id) => String(id?._id || id) === String(user?._id));
      const { data } = saved
        ? await api.delete(`/api/jobs/${job._id}/save`)
        : await api.post(`/api/jobs/${job._id}/save`);
      flash(data.message || (saved ? "Removed from saved jobs" : "Job saved"));
      loadJobs({ search, location });
    } catch (err) {
      flash(getErrorMessage(err, "Could not update saved job."));
    }
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setCreateError("");
    if (!jobForm.title.trim() || !jobForm.description.trim()) {
      setCreateError("Title and description are required.");
      return;
    }
    setCreating(true);
    try {
      await api.post("/api/jobs", jobForm);
      setShowCreate(false);
      setJobForm({ title: "", description: "", skills: "", location: "" });
      flash("Job posted successfully.");
      loadJobs({ search, location });
    } catch (err) {
      setCreateError(getErrorMessage(err, "Could not post job."));
    } finally {
      setCreating(false);
    }
  };

  const applied = (job) => (job.applicants || []).some((id) => String(id?._id || id) === String(user?._id));
  const saved = (job) => (job.savedBy || []).some((id) => String(id?._id || id) === String(user?._id));

  return (
    <div className="px-4 lg:px-10 xl:px-24 py-6 w-full">
      {notice && (
        <div role="status" className="fixed bottom-5 right-5 z-50 bg-blue-900 text-white px-4 py-2 rounded-lg shadow-lg">{notice}</div>
      )}

      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div>
          <h1 className="text-2xl font-semibold">Jobs</h1>
          <p className="text-sm text-gray-600">Browse jobs shared by the community or post an opening.</p>
        </div>
        <button type="button" onClick={() => setShowCreate(true)} className="btn-primary">+ Post a job</button>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2 mb-5">
        <input className="input sm:flex-1" placeholder="Search jobs by title" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search jobs" />
        <input className="input sm:w-1/4" placeholder="Location" value={location} onChange={(e) => setLocation(e.target.value)} aria-label="Location" />
        <button type="submit" className="btn-primary">Search</button>
      </form>

      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse h-28" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-4 flex justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => loadJobs({ search, location })} className="underline font-semibold">Retry</button>
        </div>
      )}

      {!loading && !error && (
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="w-full lg:w-2/3 flex flex-col gap-3">
            {jobs.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
                <div className="text-lg font-semibold mb-1">No jobs found</div>
                <p className="text-sm text-gray-600 mb-4">Try a different search, or post the first opening.</p>
                <button type="button" onClick={() => { setSearch(""); setLocation(""); loadJobs({}); }} className="btn-secondary">Clear filters</button>
              </div>
            ) : (
              jobs.map((job) => (
                <JobCard
                  key={job._id}
                  job={{
                    ...job,
                    company: job.postedBy?.name || "Community member",
                    time: timeAgo(job.createdAt),
                  }}
                  onClick={() => setSelectedJob(job)}
                  isSelected={selectedJob?._id === job._id}
                />
              ))
            )}
          </div>

          <div className="w-full lg:w-1/3">
            <div className="bg-white border border-gray-200 rounded-xl p-5 sticky top-19">
              {selectedJob ? (
                <>
                  <h2 className="text-xl font-semibold">{selectedJob.title}</h2>
                  <p className="text-gray-600">{selectedJob.postedBy?.name || "Community member"}</p>
                  <p className="text-gray-500 text-sm">{selectedJob.location || "Remote / not specified"}</p>
                  <p className="text-xs text-gray-400 mt-1">Posted {timeAgo(selectedJob.createdAt)} · {selectedJob.status}</p>
                  {selectedJob.skills?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {selectedJob.skills.map((s) => (
                        <span key={s} className="text-xs bg-gray-100 px-2 py-1 rounded-full">{s}</span>
                      ))}
                    </div>
                  )}
                  <p className="mt-4 text-sm text-gray-700 whitespace-pre-line">{selectedJob.description}</p>
                  <div className="mt-5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleApply(selectedJob)}
                      disabled={applied(selectedJob) || selectedJob.status === "closed"}
                      className="btn-primary disabled:opacity-60"
                    >
                      {applied(selectedJob) ? "Applied ✓" : "Apply"}
                    </button>
                    <button type="button" onClick={() => handleSave(selectedJob)} className="btn-secondary">
                      {saved(selectedJob) ? "★ Saved" : "☆ Save"}
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-gray-500 text-sm">Select a job to view details.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {showCreate && (
        <Modal closeModal={() => setShowCreate(false)} title="Post a job">
          <form onSubmit={handleCreate} className="flex flex-col gap-3">
            {createError && <div role="alert" className="text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2">{createError}</div>}
            <input className="input" placeholder="Job title *" value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} required />
            <input className="input" placeholder="Location" value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} />
            <input className="input" placeholder="Skills (comma separated)" value={jobForm.skills} onChange={(e) => setJobForm({ ...jobForm, skills: e.target.value })} />
            <textarea className="input" rows={5} placeholder="Job description *" value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} required />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={creating} className="btn-primary disabled:opacity-60">{creating ? "Posting..." : "Post job"}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default JobsPage;
