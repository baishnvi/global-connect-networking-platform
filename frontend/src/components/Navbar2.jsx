import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import './Navbar2.css'
import HomeIcon from '@mui/icons-material/Home'
import ChatIcon from '@mui/icons-material/Chat'
import PersonIcon from '@mui/icons-material/Person'
import WorkIcon from '@mui/icons-material/Work'
import SearchIcon from '@mui/icons-material/Search'
import BookmarkIcon from '@mui/icons-material/Bookmark'
import MenuIcon from '@mui/icons-material/Menu'
import CloseIcon from '@mui/icons-material/Close'
import LogoutIcon from '@mui/icons-material/Logout'
import { useAuth } from "../context/auth"

const navLinkClass = ({ isActive }) =>
  `flex flex-col items-center cursor-pointer px-2 py-1 rounded-lg hover:bg-gray-100 ${isActive ? 'text-blue-800' : 'text-gray-600'}`

const Navbar2 = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = async () => {
    setMenuOpen(false)
    await logout()
    navigate('/login', { replace: true })
  }

  const handleSearch = (event) => {
    event.preventDefault()
    const q = query.trim()
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search')
    setMenuOpen(false)
  }

  const links = [
    { to: '/home', label: 'Home', icon: <HomeIcon sx={{ color: 'inherit' }} /> },
    { to: '/search', label: 'Search', icon: <SearchIcon sx={{ color: 'inherit' }} /> },
    { to: '/saved', label: 'Saved', icon: <BookmarkIcon sx={{ color: 'inherit' }} /> },
    { to: '/messages', label: 'Chatbox', icon: <ChatIcon sx={{ color: 'inherit' }} /> },
    { to: '/jobs', label: 'Jobs', icon: <WorkIcon sx={{ color: 'inherit' }} /> },
    { to: '/resume', label: 'Resume', icon: <WorkIcon sx={{ color: 'inherit' }} /> },
    { to: '/profile', label: 'My Profile', icon: <PersonIcon sx={{ color: 'inherit' }} /> },
  ]

  return (
    <header className='bg-white shadow-sm sticky top-0 w-full z-30'>
      <div className='h-14 flex justify-between items-center gap-3 py-1 px-4 xl:px-50'>
        <div className='flex gap-2 items-center min-w-0'>
          <Link to={'/home'} aria-label='Global Connect home'>
            <span className='text-green-600 font-bold text-xl whitespace-nowrap'>Global Connect</span>
          </Link>
          <form onSubmit={handleSearch} className='relative hidden sm:block'>
            <input
              className='searchInput w-44 md:w-64 bg-gray-100 rounded-md h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-700'
              placeholder='Search people or skills'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label='Search people'
            />
          </form>
        </div>

        <nav className='hidden lg:flex items-center gap-2' aria-label='Main navigation'>
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={navLinkClass}>
              {link.icon}
              <span className='text-xs'>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={handleLogout}
            className='hidden sm:flex items-center gap-1 bg-red-500 hover:bg-red-600 text-white text-sm font-semibold py-2 px-4 rounded-full transition-all'
          >
            <LogoutIcon fontSize='small' /> Logout
          </button>
          <button
            type='button'
            className='lg:hidden p-2 rounded-md hover:bg-gray-100'
            onClick={() => setMenuOpen((v) => !v)}
            aria-label='Toggle navigation menu'
            aria-expanded={menuOpen}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className='lg:hidden border-t border-gray-200 bg-white px-4 py-3 flex flex-col gap-2'>
          <form onSubmit={handleSearch} className='sm:hidden'>
            <input
              className='w-full bg-gray-100 rounded-md h-9 px-3 text-sm'
              placeholder='Search people or skills'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label='Search people'
            />
          </form>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              onClick={() => setMenuOpen(false)}
              className='flex items-center gap-2 py-2 px-2 rounded-md hover:bg-gray-100 text-gray-700'
            >
              {link.icon}
              <span>{link.label}</span>
            </NavLink>
          ))}
          <button
            type='button'
            onClick={handleLogout}
            className='flex items-center justify-center gap-1 bg-red-500 hover:bg-red-600 text-white font-semibold py-2 px-4 rounded-full mt-2'
          >
            <LogoutIcon fontSize='small' /> Logout{user?.name ? ` (${user.name.split(' ')[0]})` : ''}
          </button>
        </div>
      )}
    </header>
  )
}

export default Navbar2
