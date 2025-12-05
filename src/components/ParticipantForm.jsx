import React, { useState } from 'react';
import { Users, Utensils, PlusCircle } from 'lucide-react';

export default function ParticipantForm({ onAddParticipant }) {
   const [formData, setFormData] = useState({
      familyName: '',
      membersCount: '',
      dish: ''
   });

   const handleSubmit = (e) => {
      e.preventDefault();
      if (!formData.familyName || !formData.dish) return;

      onAddParticipant({
         ...formData,
         id: Date.now(),
         membersCount: parseInt(formData.membersCount) || 1
      });

      setFormData({ familyName: '', membersCount: '', dish: '' });
   };

   return (
      <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-xl p-6 mb-8 border border-white/20">
         <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center gap-2">
            <span className="bg-emerald-100 p-2 rounded-lg text-emerald-600">
               <PlusCircle size={24} />
            </span>
            Agregar Familia
         </h2>

         <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-1 space-y-2">
               <label className="block text-sm font-medium text-slate-600">Familia</label>
               <input
                  type="text"
                  placeholder="Ingresar Familia"
                  value={formData.familyName}
                  onChange={(e) => setFormData({ ...formData, familyName: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all bg-white/50"
               />
            </div>

            <div className="md:col-span-1 space-y-2">
               <label className="block text-sm font-medium text-slate-600 flex items-center gap-1">
                  <Users size={14} /> Integrantes
               </label>
               <input
                  type="number"
                  min="1"
                  placeholder="Ingresar numero de intregrantes"
                  value={formData.membersCount}
                  onChange={(e) => setFormData({ ...formData, membersCount: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all bg-white/50"
               />
            </div>

            <div className="md:col-span-1 space-y-2">
               <label className="block text-sm font-medium text-slate-600 flex items-center gap-1">
                  <Utensils size={14} /> Plato
               </label>
               <input
                  type="text"
                  placeholder="Ingresar plato"
                  value={formData.dish}
                  onChange={(e) => setFormData({ ...formData, dish: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 transition-all bg-white/50"
               />
            </div>

            <div className="md:col-span-1">
               <button
                  type="submit"
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-xl transition-all transform hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-emerald-200"
               >
                  Agregar
               </button>
            </div>
         </form>
      </div>
   );
}
