import { Link } from "react-router-dom";
import HeroGlobe from "../components/HeroGlobe";

const FEATURES = [
  {
    icon: "🤝",
    title: "Find people",
    desc: "Search professionals by name, skill or location and grow your network.",
  },
  {
    icon: "📝",
    title: "Share posts",
    desc: "Post updates, share ideas and engage with likes and comments.",
  },
  {
    icon: "💼",
    title: "Explore jobs",
    desc: "Discover openings shared by the community or post your own.",
  },
];

const LandingPage1 = () => {
  return (
    <div className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-blue-50/60">
      {/* decorative background blobs */}
      <div
        aria-hidden="true"
        className="gc-float-slow pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-emerald-300/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 top-40 h-96 w-96 rounded-full bg-blue-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-cyan-300/20 blur-3xl"
      />

      {/* hero */}
      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-10 sm:px-10 md:py-16 lg:grid-cols-2">
        <div className="gc-fade-up">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-sm font-semibold text-emerald-800">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
            The professional network for global talent
          </span>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl xl:text-6xl">
            Your Gateway to a{" "}
            <span className="bg-gradient-to-r from-emerald-600 via-blue-700 to-indigo-700 bg-clip-text text-transparent">
              World of Connections
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-lg text-slate-600">
            Connect with professionals, share your skills, discover opportunities and grow your network on Global Connect.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              to="/login"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-blue-800 to-blue-700 px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-blue-800/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-blue-900 hover:to-blue-800 hover:shadow-xl"
            >
              Sign in with Email
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center justify-center rounded-full border border-slate-300 bg-white px-7 py-3.5 text-base font-semibold text-slate-800 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:bg-blue-50"
            >
              Join Now — it&apos;s free
            </Link>
          </div>

          <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-sm text-slate-600">
            <div>
              <div className="text-xl font-bold text-slate-900">Find</div>
              people who match your skills
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">Share</div>
              posts, ideas and updates
            </div>
            <div>
              <div className="text-xl font-bold text-slate-900">Grow</div>
              with jobs and connections
            </div>
          </div>

          <p className="mt-6 max-w-md text-xs leading-relaxed text-slate-500">
            By clicking continue to join or sign in, you agree to Global Connect&apos;s{" "}
            <span className="cursor-pointer text-blue-700 hover:underline">User Agreement</span>,{" "}
            <span className="cursor-pointer text-blue-700 hover:underline">Privacy Policy</span>, and{" "}
            <span className="cursor-pointer text-blue-700 hover:underline">Cookie Policy</span>.
          </p>
        </div>

        <div className="gc-fade-up" style={{ animationDelay: "120ms" }}>
          <HeroGlobe />
        </div>
      </section>

      {/* feature cards */}
      <section className="relative mx-auto max-w-7xl px-5 pb-16 sm:px-10">
        <div className="grid gap-5 md:grid-cols-3">
          {FEATURES.map((feature, index) => (
            <div
              key={feature.title}
              className="gc-fade-up group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl"
              style={{ animationDelay: `${220 + index * 110}ms` }}
            >
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-700 to-emerald-500 text-2xl shadow-md transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
                {feature.icon}
              </div>
              <h3 className="mb-1 text-lg font-bold text-slate-900">{feature.title}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default LandingPage1;
