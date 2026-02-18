import logo from "../assets/logo.png";
import heroBg from "../assets/fondo.png";

export default function Hero() {
  return (
    <section
      id="inicio"
      className="relative min-h-screen flex items-center justify-center pt-24"
    >
      {/* Imagen de fondo */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${heroBg})` }}
      ></div>

      {/* Capa oscura (overlay) */}
      <div className="absolute inset-0 bg-black/60"></div>

      {/* Contenido */}
      <div className="relative z-10 max-w-5xl text-center px-6 text-white">
        <img
          src={logo}
          alt="Logo Iglesia"
          className="mx-auto h-36 md:h-44 mb-6"
        />

        <h1 className="text-3xl md:text-5xl font-extrabold mb-4 leading-tight">
          Iglesia Evangélica <br />
          <span className="text-gold">Soldados de Jesucristo</span>
        </h1>

        <p className="text-lg md:text-xl text-gray-200 mb-6">
          Filial Esmeraldas Central – Ecuador
        </p>

        <p className="italic text-gray-300 max-w-3xl mx-auto mb-8 text-sm md:text-base">
          “Iglesia Soldados de Jesucristo Ecuador, conformada por militares en
          servicio activo, pasivo, policías, instituciones uniformadas y
          hermanos civiles cristianos evangélicos.”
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
