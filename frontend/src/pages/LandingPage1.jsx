import { Link } from 'react-router-dom'
import '../App.css'

const LandingPage1 = () => {
  return (
    <div className="flex flex-col md:flex-row items-center md:items-start justify-between gap-8 px-6 md:px-20 py-12 bg-gray-50 min-h-[70vh]">
      {/* Text Section */}
      <div className="md:w-1/2 flex flex-col justify-center space-y-6 w-full">
        <h1 className="text-4xl md:text-5xl font-bold text-green-600">
          Your Gateway to a World of Connections
        </h1>
        <p className="text-gray-600 text-lg">
          Connect with professionals, share your skills, discover opportunities and grow your network on Global Connect.
        </p>

        <Link
          to="/login"
          className="py-3 px-6 bg-white rounded-3xl border-2 border-gray-300 text-black text-lg text-center hover:bg-gray-100 transition duration-200 w-full md:w-[70%]"
        >
          Sign in with Email
        </Link>

        <p className="text-sm text-gray-600 w-full md:w-[70%]">
          By clicking continue to join or sign in, you agree to
          <span className="text-blue-800 cursor-pointer hover:underline"> Global Connect's User Agreement</span>,
          <span className="text-blue-800 cursor-pointer hover:underline"> Privacy Policy</span>, and
          <span className="text-blue-800 cursor-pointer hover:underline"> Cookie Policy</span>.
        </p>

        <p className="text-lg">
          New to Global Connect?{' '}
          <Link to="/signup" className="text-blue-800 cursor-pointer hover:underline">
            Join Now
          </Link>
        </p>
      </div>

      {/* Visual Section */}
      <div className="md:w-1/2 w-full">
        <div className="w-full h-72 md:h-96 rounded-2xl bg-gradient-to-br from-blue-800 via-blue-600 to-green-500 shadow-lg flex flex-col items-center justify-center text-white p-8 text-center">
          <div className="text-3xl md:text-4xl font-bold mb-3">Global Connect</div>
          <div className="text-lg opacity-90">Network · Skills · Opportunities</div>
          <div className="mt-6 flex flex-wrap justify-center gap-3 text-sm">
            <span className="bg-white/20 px-3 py-1 rounded-full">Find people</span>
            <span className="bg-white/20 px-3 py-1 rounded-full">Share posts</span>
            <span className="bg-white/20 px-3 py-1 rounded-full">Explore jobs</span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LandingPage1
