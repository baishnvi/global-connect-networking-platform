import { Link } from 'react-router-dom'
import '../App.css'
import { useAuth } from "../context/auth"

const LandingPage2 = () => {
  const { user } = useAuth()

  const tiles = [
    { to: '/home', title: 'Your Feed', desc: 'See posts from you and your connections, and share updates.' },
    { to: '/search', title: 'Find People', desc: 'Search professionals by name, skill or location.' },
    { to: '/jobs', title: 'Jobs', desc: 'Discover openings or post one for the community.' },
    { to: '/messages', title: 'Messages', desc: 'Chat with your connections directly.' },
    { to: '/saved', title: 'Saved Profiles', desc: 'Revisit people you bookmarked.' },
    { to: '/profile', title: 'My Profile', desc: 'Update your bio, skills, education and experience.' },
  ]

  return (
    <div className="flex flex-col items-center text-center bg-gray-50 px-4 py-10">
      <h1 className="text-3xl md:text-5xl font-bold text-blue-700 mb-3">
        Welcome{user?.name ? `, ${user.name}` : ' to Global Connect'}
      </h1>
      <p className="text-gray-600 mb-8 max-w-2xl">
        Your networking dashboard. Jump into any section below.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-5xl text-left">
        {tiles.map((tile) => (
          <Link
            key={tile.to}
            to={tile.to}
            className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm hover:shadow-md hover:border-blue-700 transition"
          >
            <div className="text-lg font-semibold text-blue-800 mb-1">{tile.title}</div>
            <div className="text-sm text-gray-600">{tile.desc}</div>
          </Link>
        ))}
      </div>
    </div>
  )
}

export default LandingPage2
