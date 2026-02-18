export default function Footer() {
  return (
    <footer className="bg-emerald-800 text-white py-8">
      <div className="max-w-6xl mx-auto px-6 text-center">
        <p className="font-semibold">
          Iglesia Evangélica Soldados de Jesucristo
        </p>
        <p className="text-sm text-emerald-200">
          Filial Esmeraldas Central – Ecuador
        </p>

        <p className="text-xs mt-4 text-emerald-300">
          © {new Date().getFullYear()} Todos los derechos reservados
        </p>
      </div>
    </footer>
  );
}
