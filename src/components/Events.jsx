import { useState } from "react";
import EventModal from "./EventModal";

import event1 from "../assets/events/ungimiento.png";


const events = [
  {
    id: 1,
    image: event1,
    title: "Culto Especial"
  },
];

export default function Events() {
  const [selectedEvent, setSelectedEvent] = useState(null);

  return (
    <section id="eventos" className="py-20 bg-softGray">
      <div className="max-w-6xl mx-auto px-6 text-center">
        <h2 className="text-3xl md:text-4xl font-bold mb-6 text-darkText">
          Nuestros Eventos
        </h2>

        <p className="text-lg text-gray-600 mb-12">
          Conoce y participa en nuestras actividades y eventos especiales.
        </p>

        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-8">
          {events.map(event => (
            <div
              key={event.id}
              onClick={() => setSelectedEvent(event)}
              className="cursor-pointer bg-white rounded-xl shadow overflow-hidden hover:scale-105 transition"
            >
              <img
                src={event.image}
                alt={event.title}
                className="w-full h-72 object-cover"
              />
            </div>
          ))}
        </div>
      </div>

      {/* Modal */}
      {selectedEvent && (
        <EventModal
          image={selectedEvent.image}
          title={selectedEvent.title}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </section>
  );
}
