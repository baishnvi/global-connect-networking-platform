import Advertisement from '../components/Advertisement'

const Resume = () => {
  return (
    <div className='px-4 lg:px-10 xl:px-24 py-9 flex gap-5 w-full mt-2 bg-gray-100'>
      <div className='w-full md:w-[74%] py-5'>
        <img className='w-full h-full rounded-lg' alt="Resume template preview" src="https://resumesector.com/wp-content/uploads/2024/10/Best-Resume-Template-Free-Download-MS-Word--724x1024.jpg" />
      </div>
      <div className='w-[26%] hidden md:block'>
        <div className='sticky top-19'>
          <Advertisement />
        </div>
      </div>
    </div>
  )
}

export default Resume
