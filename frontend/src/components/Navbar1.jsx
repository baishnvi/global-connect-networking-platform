import { Link } from "react-router-dom";

const Navbar1 = () => {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-10">
        <Link to="/" className="group flex shrink-0 items-center gap-2 sm:gap-2.5">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-blue-700 via-blue-600 to-emerald-500 text-white shadow-md transition-transform duration-200 group-hover:scale-105 sm:h-9 sm:w-9">
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 sm:h-5 sm:w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18" />
              <path d="M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3Z" />
            </svg>
          </span>
          <span className="whitespace-nowrap text-lg font-extrabold tracking-tight sm:text-2xl">
            <span className="bg-gradient-to-r from-emerald-600 to-blue-700 bg-clip-text text-transparent">
              Global
            </span>{" "}
            <span className="text-slate-900">Connect</span>
          </span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3">
          <Link
            to="/signup"
            className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 sm:px-4 sm:text-base"
          >
            Join Now
          </Link>
          <Link
            to="/login"
            className="whitespace-nowrap rounded-full bg-blue-800 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:bg-blue-900 hover:shadow-md sm:px-5 sm:text-base"
          >
            Sign in
          </Link>
        </div>
      </nav>
    </header>
  );
};

export default Navbar1;
