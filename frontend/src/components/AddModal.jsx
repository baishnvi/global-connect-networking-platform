import { useState } from "react";
import InsertPhotoIcon from "@mui/icons-material/InsertPhoto";
import api, { getErrorMessage } from "../lib/axios";
import { useAuth } from "../context/auth";

const AddModal = ({ onCreated, onClose }) => {
  const { user } = useAuth();
  const [content, setContent] = useState("");
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    if (file && file.size > 5 * 1024 * 1024) {
      setError("Image is too large (max 5 MB).");
      e.target.value = "";
      return;
    }
    setError("");
    setImageFile(file);
    if (file) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl("");
    }
  };

  const handlePost = async () => {
    if (submitting) return;
    if (!content.trim() && !imageFile) {
      setError("Please enter some content or select an image.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("content", content.trim());
      if (imageFile) formData.append("image", imageFile);

      // Axios sets the multipart boundary automatically for FormData.
      const { data } = await api.post("/api/posts", formData);

      setContent("");
      setImageFile(null);
      setPreviewUrl("");
      if (onCreated) onCreated(data);
      if (onClose) onClose();
    } catch (err) {
      setError(getErrorMessage(err, "Failed to create post."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-3 items-center">
        <div className="w-12 h-12 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center text-xl font-bold">
          {(user?.name || "U").charAt(0).toUpperCase()}
        </div>
        <div className="text-xl font-semibold">{user?.name || "You"}</div>
      </div>

      {error && (
        <div role="alert" className="text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-3 py-2">
          {error}
        </div>
      )}

      <textarea
        rows={5}
        placeholder="What do you want to talk about?"
        className="my-2 outline-none text-base p-3 w-full border border-gray-300 rounded-lg focus:border-blue-700"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        maxLength={3000}
      />

      {previewUrl && (
        <div>
          <img className="max-h-32 rounded-xl" src={previewUrl} alt="Preview" />
        </div>
      )}

      <div className="flex justify-between items-center mt-2">
        <label className="cursor-pointer flex items-center gap-2 text-sm text-gray-600" htmlFor="inputFile">
          <InsertPhotoIcon sx={{ color: "green" }} /> Add image
        </label>
        <input type="file" accept="image/*" className="hidden" id="inputFile" onChange={handleFileChange} />

        <button
          type="button"
          onClick={handlePost}
          disabled={submitting}
          className="bg-blue-950 hover:bg-blue-900 disabled:bg-blue-300 text-white py-2 px-5 cursor-pointer rounded-2xl"
        >
          {submitting ? "Posting..." : "Post"}
        </button>
      </div>
    </div>
  );
};

export default AddModal;
