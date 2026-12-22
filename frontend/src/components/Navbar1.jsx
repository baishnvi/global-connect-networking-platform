import { Link } from 'react-router-dom'
import '../App.css'

const Navbar1 = () => {
  return (
    <nav className='w-full bg-gray-100 md:px-[100px] px-[20px] flex justify-between items-center py-4 box-border'>
      <Link to={'/'} className='flex items-center gap-2'>
        <h3 className='text-green-600 font-bold text-2xl sm:text-3xl'>Global Connect</h3>
      </Link>

      <div className='flex box-border md:gap-4 gap-2 justify-center items-center'>
        <Link to={'/signup'} className='px-3 py-2 text-black rounded-3xl text-base sm:text-xl hover:bg-gray-200 cursor-pointer'>Join Now</Link>
        <Link to={'/login'} className='px-4 py-2 box-border border border-blue-800 text-blue-800 rounded-3xl text-base sm:text-xl hover:bg-blue-50 cursor-pointer'>Sign in</Link>
      </div>
    </nav>
  )
}

export default Navbar1
