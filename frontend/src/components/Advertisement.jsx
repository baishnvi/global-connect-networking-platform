import { useState } from 'react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../lib/axios'
import { useAuth } from "../context/auth"

const Advertisement = () => {
  const { user, updateUser } = useAuth()
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')

  const refreshProfile = async () => {
    setSyncing(true)
    setError('')
    try {
      const { data } = await api.get('/api/users/me')
      updateUser(data)
    } catch (err) {
      setError(getErrorMessage(err, 'Could not refresh your profile.'))
    } finally {
      setSyncing(false)
    }
  }

  return (
    <div>
      <div className="bg-white border border-gray-300 rounded-md p-5 text-center">
        <div className="text-sm font-semibold mb-1">{user?.name || 'Your profile'}</div>
        <div className="text-sm text-gray-600 mb-3">
          {user?.skills?.length ? `Skills: ${user.skills.slice(0, 4).join(', ')}` : 'Add your skills so people can find you.'}
        </div>
        {error && <div className="text-xs text-red-600 mb-2">{error}</div>}
        <Link to="/profile" className="block text-sm border border-blue-950 p-2 rounded-2xl font-bold text-white bg-blue-800 hover:bg-blue-900">
          Open my profile
        </Link>
        <button
          type="button"
          onClick={refreshProfile}
          disabled={syncing}
          className="mt-2 w-full text-sm border border-gray-300 p-2 rounded-2xl text-gray-700 hover:bg-gray-50 disabled:opacity-60"
        >
          {syncing ? 'Refreshing...' : 'Refresh profile data'}
        </button>
      </div>
    </div>
  )
}

export default Advertisement
