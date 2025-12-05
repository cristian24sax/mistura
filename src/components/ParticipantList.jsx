import React from 'react';
import { Users, Utensils, Trash2 } from 'lucide-react';

export default function ParticipantList({ participants, onDeleteParticipant }) {
   if (participants.length === 0) {
      return (
         <div className="text-center py-12 bg-white/50 rounded-2xl border border-dashed border-slate-300">
            <p className="text-slate-500 text-lg">Aún no hay familias agregadas.</p>
            <p className="text-slate-400 text-sm">¡Sé el primero en unirte!</p>
         </div>
      );
   }

   return (
      <div className="grid grid-cols-1 gap-4">
         {participants.map((p) => (
            <div key={p.id} className="group bg-white rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all duration-300 border border-slate-100 relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                     onClick={() => onDeleteParticipant(p.id)}
                     className="text-slate-400 hover:text-red-500 transition-colors"
                  >
                     <Trash2 size={18} />
                  </button>
               </div>

               <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">
                     {/* Safety check for familyName */}
                     {p.familyName ? p.familyName.charAt(0).toUpperCase() : '?'}
                  </div>
                  <h3 className="font-bold text-lg text-slate-800">{p.familyName || 'Familia sin nombre'}</h3>
               </div>

               <div className="space-y-3">
                  <div className="flex items-center gap-2 text-slate-600">
                     <Users size={16} className="text-indigo-500" />
                     <span className="font-medium">{p.membersCount}</span>
                     <span className="text-xs text-slate-400 lg:text-sm">integrantes</span>
                  </div>

                  <div className="flex items-center gap-2 text-slate-600">
                     <Utensils size={16} className="text-emerald-500" />
                     <span className="font-medium">{p.dish}</span>
                  </div>
               </div>
            </div>
         ))}
      </div>
   );
}
