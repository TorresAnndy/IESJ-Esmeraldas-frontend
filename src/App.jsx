import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Events from "./components/Events";
import Schedule from "./components/Schedule";
import Location from "./components/Location";
import Footer from "./components/Footer";
import FacebookButton from "./components/FacebookButton";

export default function App() {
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
