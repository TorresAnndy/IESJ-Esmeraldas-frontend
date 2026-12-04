import logo from "../assets/logo.png";

export default function Navbar() {
  return (
    <header className="w-full bg-white shadow-sm fixed top-0 z-50">
      <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
        
        {/* Logo */}
        <div className="flex items-center gap-3">
          <img src={logo} alt="Iglesia Soldados de Jesucristo" className="h-12" />
          <div className="hidden sm:block">
            <p className="text-sm font-bold text-darkText">
              Iglesia Evangélica Soldados de Jesucristo
            </p>
            <p className="text-xs text-emerald-600">
              Filial Esmeraldas Central – Ecuador
            </p>
          </div>
        </div>

        {/* Menu */}
        <nav className="hidden md:flex gap-6 text-sm font-medium">
          <a href="#inicio" className="hover:text-gold transition">Inicio</a>
          <a href="#nosotros" className="hover:text-gold transition">Nosotros</a>
          <a href="#horarios" className="hover:text-gold transition">Horarios</a>
          <a href="#ubicacion" className="hover:text-gold transition">Ubicación</a>
          <a href="#eventos" className="hover:text-gold transition">Eventos</a>
          <a href="/admin" className="hover:text-gold transition">Acceso del equipo</a>
        </nav>
      </div>
    </header>
  );
}
