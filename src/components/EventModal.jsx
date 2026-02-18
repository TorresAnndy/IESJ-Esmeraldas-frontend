export default function EventModal({ image, title, onClose }) {
  if (!image) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      
      {/* Fondo oscuro */}
      <div
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
      ></div>

      {/* Contenido */}
      <div className="relative bg-white rounded-xl shadow-xl max-w-3xl w-full mx-4 overflow-hidden animate-fadeIn">
        
        {/* Botón cerrar */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 text-gray-600 hover:text-black text-2xl font-bold"
        >
          &times;
        </button>

        <img
          src={image}
          alt={title}
          className="w-full max-h-[80vh] object-contain bg-black"
        />

        {title && (
          <div className="p-4 text-center">
            <p className="font-semibold text-darkText">
              {title}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
