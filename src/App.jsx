import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Events from "./components/Events";
import Schedule from "./components/Schedule";
import Location from "./components/Location";
import Footer from "./components/Footer";
import FacebookButton from "./components/FacebookButton";
import AdminDashboard from "./components/AdminDashboard";

export default function App() {
  if (window.location.pathname.startsWith("/admin")) {
    return <AdminDashboard />;
  }

  return (
    <>
      <Navbar />
      <Hero />
      <About />
      <Events />
      <Schedule />
      <Location />
      <Footer />
      <FacebookButton />
    </>
  );
}
