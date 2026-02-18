export default function Location() {
  return (
    <section
      id="ubicacion"
      className="py-20 bg-white"
    >
      <div className="max-w-6xl mx-auto px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-6">
          Nuestra Ubicación
        </h2>

        <p className="text-lg text-gray-600 mb-10">
          Nos encontramos en la ciudad de <strong>Esmeraldas, Ecuador</strong>.
          Será una bendición recibirte.
        </p>

        <div className="rounded-xl overflow-hidden shadow-lg">
          <iframe
            title="Ubicación Iglesia"
            src="https://www.google.com/maps?q=0.973032,-79.664336&z=17&output=embed"
            className="w-full h-96 border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          ></iframe>
        </div>
      </div>
    </section>
  );
}
