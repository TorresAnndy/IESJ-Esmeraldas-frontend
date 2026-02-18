import logo from "../assets/logo.png";

export default function Hero() {
  return (
    <section
      id="inicio"
      className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-600 to-emerald-800 text-white pt-24"
    >
      <div className="max-w-4xl text-center px-6">
        
        <img
          src={logo}
          alt="Logo Iglesia"
          className="mx-auto h-40 mb-6"
        />

        <h1 className="text-3xl md:text-5xl font-extrabold mb-4">
          Iglesia Evangélica <br />
          <span className="text-gold">Soldados de Jesucristo</span>
        </h1>

        <p className="text-lg md:text-xl text-emerald-100 mb-6">
          Filial Esmeraldas Central – Ecuador
        </p>

        <p className="italic text-emerald-200 mb-8">
          “Pelea la buena batalla de la fe” <br /> 1 Timoteo 6:12
        </p>

        <a
          href="#ubicacion"
          className="inline-block bg-gold text-darkText px-8 py-3 rounded-full font-semibold shadow-lg hover:bg-yellow-400 transition"
        >
          Te esperamos
        </a>
      </div>
    </section>
  );
}
