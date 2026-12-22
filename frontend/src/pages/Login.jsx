import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { getErrorMessage } from "../lib/axios";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (event) => {
    event?.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter both email and password.");
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      // Return the user to the page they were trying to reach (or the feed).
      const from = location.state?.from;
      navigate(from && from !== "/login" ? from : "/home", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Login failed. Please check your details and try again."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full flex flex-col items-center justify-center min-h-screen py-10">
      <div className="w-[92%] sm:w-[420px] shadow-xl rounded-lg p-8 sm:p-10 bg-white">
        <h1 className="text-3xl font-bold mb-2 text-center">Sign In</h1>
        <p className="text-center text-gray-500 mb-6">Welcome back to Global Connect</p>

        {error && (
          <div role="alert" className="mb-4 text-sm bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3">
            {error}
          </div>
        )}

        <form className="flex flex-col gap-4" onSubmit={handleLogin} noValidate>
          <div>
            <label htmlFor="email" className="block mb-1 font-medium">
              Email
            </label>
            <input
              type="email"
              id="email"
              autoComplete="email"
              className="w-full text-lg border-2 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-700"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block mb-1 font-medium">
              Password
            </label>
            <input
              type="password"
              id="password"
              autoComplete="current-password"
              className="w-full text-lg border-2 rounded-lg px-4 py-2 focus:outline-none focus:border-blue-700"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-xl text-lg font-semibold text-white transition-all ${
              loading ? "bg-blue-400 cursor-not-allowed" : "bg-blue-800 hover:bg-blue-900"
            }`}
          >
            {loading ? "Signing in..." : "Login"}
          </button>
        </form>
      </div>

      <div className="mt-4 mb-14 text-lg">
        New to Global Connect?{" "}
        <Link to="/signup" className="text-blue-500 hover:underline">
          Join Now
        </Link>
      </div>
    </div>
  );
};

export default Login;
