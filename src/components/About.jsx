export default function About() {
  return (
    <section
      id="nosotros"
      className="py-20 bg-white text-darkText"
    >
      <div className="max-w-6xl mx-auto px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-6">
          ¿Quiénes Somos?
        </h2>

        <p className="max-w-3xl mx-auto text-lg text-gray-600 mb-10">
          Somos la <strong>Iglesia Evangélica Soldados de Jesucristo</strong>,
          filial Esmeraldas Central. Una congregación cristiana dedicada a
          predicar la Palabra de Dios, fortalecer la fe y servir a nuestra
          comunidad con amor.
        </p>

        <div className="grid md:grid-cols-2 gap-8 mt-12">
          <div className="p-6 rounded-xl bg-softGray">
            <h3 className="text-xl font-semibold text-emerald-600 mb-3">
              Nuestra Misión
            </h3>
            <p className="text-gray-700">
              Predicar el evangelio de Jesucristo, formar discípulos y
              edificar vidas conforme a la Palabra de Dios.
            </p>
          </div>

          <div className="p-6 rounded-xl bg-softGray">
            <h3 className="text-xl font-semibold text-emerald-600 mb-3">
              Nuestra Visión
            </h3>
            <p className="text-gray-700">
              Ser una iglesia comprometida con Cristo, que impacte
              espiritualmente a Esmeraldas y más allá.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
