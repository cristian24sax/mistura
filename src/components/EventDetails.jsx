import React from 'react';
import { MapPin, Calendar, Clock } from 'lucide-react';

export default function EventDetails({ eventDetails }) {
   return (
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-5 mb-8 border border-white/20 text-center">
         <h2 className="text-3xl font-extrabold text-slate-800 mb-6 tracking-tight">
            {eventDetails.location || 'Ubicación por definir'}
         </h2>

         <div className="flex flex-row md:flex-row justify-center items-center gap-4 md:gap-8 text-slate-600">
            <div className="flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-full border border-indigo-100">
               <Calendar className="text-indigo-600" size={15} />
               <span className="font-semibold text-xs xl:text-sm">{eventDetails.date || 'Fecha pendiente'}</span>
            </div>

            <div className="flex items-center gap-2 bg-purple-50 px-4 py-2 rounded-full border border-purple-100">
               <Clock className="text-purple-600" size={15} />
               <span className="font-semibold text-xs xl:text-sm">{eventDetails.time || 'Hora pendiente'}</span>
            </div>
         </div>
      </div>
   );
}
