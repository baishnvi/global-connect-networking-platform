import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { getErrorMessage } from "../lib/axios";

const SignUp = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }));

  const validate = () => {
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      return "Please fill in all fields.";
    }
    if (form.name.trim().length < 2) return "Name must be at least 2 characters.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Please enter a valid email address.";
    if (form.password.length < 6) return "Password must be at least 6 characters.";
    if (form.password !== form.confirmPassword) return "Passwords do not match.";
    return "";
  };

  const handleRegister = async (event) => {
    event.preventDefault();
    setError("");

    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate("/home", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Signup failed. Please try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center py-10">
      <div className="text-3xl md:text-4xl mb-5 text-center px-4">Make the most of your professional life</div>
      <div className="w-[92%] sm:w-[420px] shadow-xl rounded-lg bg-white p-8 sm:p-10">
        {error && (
          <div role="alert" className="mb-4 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <form className="flex flex-col gap-4" onSubmit={handleRegister} noValidate>
          <input
            type="text"
            placeholder="Full Name"
            autoComplete="name"
            className="w-full text-lg border-2 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-700"
            value={form.name}
            onChange={update("name")}
            required
          />
          <input
            type="email"
            placeholder="Email"
            autoComplete="email"
            className="w-full text-lg border-2 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-700"
            value={form.email}
            onChange={update("email")}
            required
          />
          <input
            type="password"
            placeholder="Password (min 6 characters)"
            autoComplete="new-password"
            className="w-full text-lg border-2 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-700"
            value={form.password}
            onChange={update("password")}
            required
          />
          <input
            type="password"
            placeholder="Confirm Password"
            autoComplete="new-password"
            className="w-full text-lg border-2 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-700"
            value={form.confirmPassword}
            onChange={update("confirmPassword")}
            required
          />

          <button
            type="submit"
            disabled={loading}
            className={`w-full text-white py-3 px-4 rounded-xl text-lg font-semibold transition-all ${
              loading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-800 hover:bg-blue-900"
            }`}
          >
            {loading ? "Creating account..." : "Register"}
          </button>
        </form>
      </div>

      <div className="mt-4 mb-10">
        Already on Global Connect?{" "}
        <Link to="/login" className="text-blue-800 cursor-pointer hover:underline">
          Sign in
        </Link>
      </div>
    </div>
  );
};

export default SignUp;
