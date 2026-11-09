import { useState } from 'react';
import { GlassWater, PlusCircle, Users, Utensils } from 'lucide-react';

const initialForm = { familyName: '', membersCount: '', dish: '', beverage: '' };

export default function ParticipantForm({ onAddParticipant }) {
  const [formData, setFormData] = useState(initialForm);
  const [validation, setValidation] = useState('');

  function update(field, value) { setFormData((current) => ({ ...current, [field]: value })); }

  function handleSubmit(event) {
    event.preventDefault();
    if (!formData.familyName.trim() || !formData.dish.trim() || !formData.beverage.trim()) {
      setValidation('Completa la familia, el aporte y la bebida.');
      return;
    }
    onAddParticipant({
      familyName: formData.familyName.trim(),
      membersCount: Math.max(1, Number(formData.membersCount) || 1),
      dish: formData.dish.trim(),
      beverage: formData.beverage.trim(),
      preference: '',
    });
    setFormData(initialForm);
    setValidation('');
  }

  return <div className="mb-8 rounded-3xl border border-white/80 bg-white/85 p-6 shadow-xl backdrop-blur-sm"><h2 className="mb-2 flex items-center gap-2 text-2xl font-bold text-slate-900"><span className="rounded-xl bg-emerald-100 p-2 text-emerald-700"><PlusCircle size={24} /></span>Registrar familia</h2><p className="mb-6 text-sm text-slate-500">Indica qué aporte y bebida llevará tu familia al buffet.</p><form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4"><label className="space-y-2 text-sm font-semibold text-slate-600">Familia<input value={formData.familyName} onChange={(event) => update('familyName', event.target.value)} placeholder="Ej. Familia Pérez" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label><label className="space-y-2 text-sm font-semibold text-slate-600"><span className="flex items-center gap-1"><Users size={15} />Integrantes</span><input type="number" min="1" value={formData.membersCount} onChange={(event) => update('membersCount', event.target.value)} placeholder="Cantidad" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label><label className="space-y-2 text-sm font-semibold text-slate-600"><span className="flex items-center gap-1"><Utensils size={15} />Aporte o plato</span><input value={formData.dish} onChange={(event) => update('dish', event.target.value)} placeholder="Ej. Causa rellena" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label><label className="space-y-2 text-sm font-semibold text-slate-600"><span className="flex items-center gap-1"><GlassWater size={15} />Bebida</span><input value={formData.beverage} onChange={(event) => update('beverage', event.target.value)} placeholder="Ej. Chicha morada" className="mt-2 w-full rounded-xl border border-slate-200 px-4 py-3 font-normal outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100" /></label><div className="flex flex-col justify-end md:col-span-2 lg:col-span-4"><button type="submit" className="w-full rounded-xl bg-emerald-700 px-6 py-3 font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-800">Agregar a la mistura</button></div></form>{validation && <p className="mt-3 text-sm font-medium text-red-600">{validation}</p>}</div>;
}
