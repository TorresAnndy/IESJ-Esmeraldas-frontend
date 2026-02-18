export default function Schedule() {
  return (
    <section
      id="horarios"
      className="py-20 bg-emerald-50"
    >
      <div className="max-w-6xl mx-auto px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-12 text-darkText">
          Horarios de Culto
        </h2>

        <div className="grid md:grid-cols-3 gap-8">
          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Culto Ministerial
            </h3>
            <p className="text-gray-700">Lunes</p>
            <p className="font-bold text-lg">18:00 PM</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Culto de Oración
            </h3>
            <p className="text-gray-700">Martes</p>
            <p className="font-bold text-lg">18:00 PM</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Culto Enseñanza Biblica
            </h3>
            <p className="text-gray-700">Miercoles</p>
            <p className="font-bold text-lg">18:00 PM</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Culto Enseñanza Biblica
            </h3>
            <p className="text-gray-700">Jueves</p>
            <p className="font-bold text-lg">18:00 PM</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Culto Enseñanza Biblica
            </h3>
            <p className="text-gray-700">Viernes</p>
            <p className="font-bold text-lg">18:00 PM</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Vigilia de Poder
            </h3>
            <p className="text-gray-700">Viernes</p>
            <p className="font-bold text-lg">22:00 PM</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Escuela Dominical
            </h3>
            <p className="text-gray-700">Domingo</p>
            <p className="font-bold text-lg">10:00 AM</p>
          </div>

          <div className="bg-white rounded-xl p-6 shadow">
            <h3 className="text-xl font-semibold text-emerald-600 mb-2">
              Culto Celebracion a Jesus
            </h3>
            <p className="text-gray-700">Domingo</p>
            <p className="font-bold text-lg">12:00 PM</p>
          </div>

        </div>
      </div>
    </section>
  );
}
