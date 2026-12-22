const Footer = () => {
  return (
    <footer className="w-full bg-gray-200 flex justify-center mt-auto">
      <div className="md:p-3 w-full flex flex-col items-center py-4">
        <div className="flex gap-1 items-center cursor-pointer">
          <h3 className="text-blue-800 font-bold text-xl">Global Connect</h3>
        </div>
        <div className="text-sm">© {new Date().getFullYear()} Global Connect</div>
      </div>
    </footer>
  );
};

export default Footer;
