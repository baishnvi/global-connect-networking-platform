import CloseIcon from "@mui/icons-material/Close";

const Modal = ({ title, closeModal, children }) => {
  return (
    <div
      className="bg-black/50 fixed inset-0 z-50 flex justify-center items-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-xl p-6 sm:p-8">
        <div className="flex justify-between items-center mb-2">
          <div className="text-2xl">{title}</div>
          <button type="button" onClick={closeModal} className="cursor-pointer p-1 hover:bg-gray-100 rounded-full" aria-label="Close modal">
            <CloseIcon />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};

export default Modal;
