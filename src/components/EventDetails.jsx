import { Calendar, Clock, MapPin } from 'lucide-react';

export default function EventDetails({ eventDetails }) {
  return <div className="mb-8 rounded-3xl border border-white/80 bg-white/80 p-6 text-center shadow-xl backdrop-blur-sm"><div className="mb-5 flex items-center justify-center gap-2 text-2xl font-black text-slate-900"><MapPin className="text-emerald-600" size={24} />{eventDetails.location || 'Ubicación por definir'}</div><div className="flex flex-wrap justify-center gap-3 text-slate-600"><span className="flex items-center gap-2 rounded-full border border-indigo-100 bg-indigo-50 px-4 py-2 text-sm font-semibold"><Calendar className="text-indigo-600" size={16} />{eventDetails.date || 'Fecha pendiente'}</span><span className="flex items-center gap-2 rounded-full border border-purple-100 bg-purple-50 px-4 py-2 text-sm font-semibold"><Clock className="text-purple-600" size={16} />{eventDetails.time || 'Hora pendiente'}</span></div></div>;
}
