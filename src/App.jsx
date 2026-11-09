import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChefHat, Sparkles, UtensilsCrossed } from 'lucide-react';
import { supabase } from './supabaseClient';
import EventDetails from './components/EventDetails';
import ParticipantForm from './components/ParticipantForm';
import ParticipantList from './components/ParticipantList';

const STORAGE_KEY = 'mistura-participants';
const DISH_FAMILY_TERMS = ['causa', 'ceviche', 'anticucho', 'pachamanca', 'carapulcra', 'juane', 'tacacho'];

function normalizeDishName(value = '') {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function dishFamily(value = '') {
  const normalized = normalizeDishName(value);
  return DISH_FAMILY_TERMS.find((term) => normalized === term || normalized.startsWith(`${term} `)) || normalized;
}

function isSameDish(first = '', second = '') {
  const a = normalizeDishName(first);
  const b = normalizeDishName(second);
  if (!a || !b) return false;
  const familyA = dishFamily(first);
  const familyB = dishFamily(second);
  if (familyA !== a && familyA === familyB) return true;
  if (a === b) return true;
  return (a.length >= 5 && b.includes(a)) || (b.length >= 5 && a.includes(b));
}

function mapParticipant(row) {
  return {
    id: row.id,
    familyName: row.family_name,
    membersCount: Number(row.members_count) || 1,
    dish: row.dish || '',
    beverage: row.beverage || '',
    preference: row.preference || row.dietary_notes || '',
    status: row.status || 'Confirmado',
  };
}

function createLocalId() {
  return `local-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function App() {
  const [eventDetails] = useState({ location: 'Casa', date: 'Domingo 29 de noviembre', time: 'Todo el día' });
  const [participants, setParticipants] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestionSources, setSuggestionSources] = useState([]);
  const [suggestionHistory, setSuggestionHistory] = useState([]);
  const [suggestionRequest, setSuggestionRequest] = useState('');
  const [loading, setLoading] = useState(true);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const isSupabaseConfigured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
  const aiSuggestionsUrl = import.meta.env.VITE_AI_SUGGESTIONS_URL;

  function showToast(message, type = 'success') {
    setToast({ message, type });
  }

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      try { setParticipants(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')); } catch { setParticipants([]); }
      setLoading(false);
      return undefined;
    }

    let active = true;
    fetchData();
    const channel = supabase.channel('mistura-participants').on('postgres_changes', { event: '*', schema: 'public', table: 'participants' }, (payload) => {
      if (!active) return;
      if (payload.eventType === 'INSERT') setParticipants((current) => [...current, mapParticipant(payload.new)]);
      if (payload.eventType === 'UPDATE') setParticipants((current) => current.map((item) => item.id === payload.new.id ? mapParticipant(payload.new) : item));
      if (payload.eventType === 'DELETE') setParticipants((current) => current.filter((item) => item.id !== payload.old.id));
    }).subscribe();
    return () => { active = false; supabase.removeChannel(channel); };
  }, [isSupabaseConfigured]);

  useEffect(() => {
    if (!isSupabaseConfigured) localStorage.setItem(STORAGE_KEY, JSON.stringify(participants));
  }, [participants, isSupabaseConfigured]);

  const totalPeople = useMemo(() => participants.reduce((sum, item) => sum + item.membersCount, 0), [participants]);
  const beverageCount = useMemo(() => participants.filter((item) => item.beverage.trim()).length, [participants]);
  const repeatedDishes = useMemo(() => Object.entries(participants.reduce((result, item) => {
    const key = item.dish.trim().toLowerCase();
    if (key) result[key] = (result[key] || 0) + 1;
    return result;
  }, {})).filter(([, count]) => count > 1), [participants]);

  async function fetchData() {
    try {
      setLoading(true);
      const { data, error: participantsError } = await supabase.from('participants').select('*').order('created_at', { ascending: true });
      if (participantsError) throw participantsError;
      setParticipants((data || []).map(mapParticipant));
    } catch (err) {
      console.error(err);
      showToast('No se pudieron cargar las familias desde Supabase.', 'error');
    } finally { setLoading(false); }
  }

  async function addParticipant(participant) {
    const duplicate = participants.find((item) => isSameDish(item.dish, participant.dish));
    if (duplicate) {
      showToast(`Ese aporte ya está registrado por ${duplicate.familyName}: “${duplicate.dish}”. Elijan otro plato para variar la Mistura.`, 'error');
      return;
    }
    const normalized = { ...participant, id: createLocalId(), status: 'Confirmado' };
    if (!isSupabaseConfigured) { setParticipants((current) => [...current, normalized]); showToast('Familia agregada correctamente.'); return; }
    try {
      const { error: insertError } = await supabase.from('participants').insert([{
        family_name: participant.familyName,
        members_count: participant.membersCount,
        dish: participant.dish,
        beverage: participant.beverage,
        preference: participant.preference,
        status: 'Confirmado',
      }]);
      if (insertError) throw insertError;
      showToast('Familia agregada correctamente.');
    } catch (err) { console.error(err); showToast('No se pudo guardar la familia. Ejecuta la migración de la Mistura en Supabase.', 'error'); }
  }

  async function deleteParticipant(id) {
    if (!isSupabaseConfigured) { setParticipants((current) => current.filter((item) => item.id !== id)); return; }
    const { error: deleteError } = await supabase.from('participants').delete().eq('id', id);
    if (deleteError) showToast('No se pudo eliminar la familia.', 'error');
  }

  async function generateSuggestions() {
    if (!aiSuggestionsUrl) { showToast('Configura VITE_AI_SUGGESTIONS_URL para usar el asistente.', 'error'); return; }
    setSuggestionsLoading(true);
    let receivedSuggestionCount = 0;
    let availableSuggestionCount = 0;
    try {
      const response = await fetch(aiSuggestionsUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}` },
        body: JSON.stringify({
          participants,
          totalPeople,
          request: suggestionRequest.trim(),
          previousSuggestions: [...suggestionHistory, ...suggestions.map((suggestion) => suggestion.name)],
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (response.status === 429 || data.upstreamStatus === 429) throw new Error('Se alcanzó la cuota gratuita de Gemini o de Google Search. Revisa el uso de tu proyecto y vuelve a intentar más tarde.');
        throw new Error(data.details || data.error || 'AI endpoint error');
      }
      const availableSuggestions = (data.suggestions || []).filter((suggestion) => !participants.some((participant) => isSameDish(participant.dish, suggestion.name)));
      receivedSuggestionCount = (data.suggestions || []).length;
      availableSuggestionCount = availableSuggestions.length;
      setSuggestions(availableSuggestions);
      setSuggestionSources(data.sources || []);
      setSuggestionHistory((current) => [...new Set([...current, ...availableSuggestions.map((suggestion) => suggestion.name)])]);
      showToast(availableSuggestionCount === 0 && receivedSuggestionCount > 0
        ? 'Las sugerencias encontradas ya están registradas en el buffet. Prueba con otra idea.'
        : data.usedSearch === false
          ? 'Sugerencias generadas sin búsqueda web porque se alcanzó la cuota de Google Search.'
          : 'Sugerencias generadas según el compartir y lo que comentaste.');
    } catch (err) {
      console.error(err);
      showToast(`No se pudieron generar sugerencias: ${err.message}`, 'error');
    } finally { setSuggestionsLoading(false); }
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-amber-50 via-orange-50 to-emerald-50 px-4 py-8 font-sans sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {!isSupabaseConfigured && <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-800 shadow-sm"><AlertCircle className="mt-0.5 shrink-0" size={20} /><div><strong>Modo demo:</strong> los datos se guardan en este navegador. Configura Supabase para compartir el evento.</div></div>}
        <header className="mb-8 text-center"><div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-700 text-white shadow-lg"><UtensilsCrossed size={32} /></div><p className="mb-2 text-sm font-bold uppercase tracking-[0.3em] text-emerald-700">Reunión familiar</p><h1 className="text-5xl font-black tracking-tight text-slate-900">Mistura</h1><p className="mx-auto mt-3 max-w-xl text-slate-600">El rincón donde las familias se reúnen y cada una comparte su mejor sazón.</p></header>
        <EventDetails eventDetails={eventDetails} />
        {toast && <div role="status" className={`fixed right-4 top-4 z-50 flex max-w-md items-start gap-2 rounded-2xl border px-4 py-3 text-sm shadow-lg ${toast.type === 'error' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}><button type="button" onClick={() => setToast(null)} className="mt-0.5 shrink-0" aria-label="Cerrar aviso">{toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}</button><span>{toast.message}</span></div>}

        <section className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-3">{[['Familias', participants.length, 'registradas'], ['Personas', totalPeople, 'asistentes'], ['Bebidas', beverageCount, 'confirmadas']].map(([label, value, caption]) => <div key={label} className="rounded-2xl border border-white/80 bg-white/80 p-4 shadow-sm"><p className="text-xs font-bold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-3xl font-black text-slate-900">{value}</p><p className="text-xs text-slate-500">{caption}</p></div>)}</section>
        <ParticipantForm onAddParticipant={addParticipant} />

        <section className="mb-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-white/80 bg-white/80 p-6 shadow-xl backdrop-blur-sm"><div className="mb-5"><h2 className="flex items-center gap-2 text-xl font-bold text-slate-900"><Sparkles className="text-amber-500" size={21} />Sugiere un aporte</h2><p className="mt-1 text-sm text-slate-500">Puedes decir qué te gustaría o podrías preparar. Si lo dejas vacío, te daremos sugerencias directas usando información de Google.</p></div><textarea value={suggestionRequest} onChange={(event) => setSuggestionRequest(event.target.value)} placeholder="Ej. Si tengo cecina, ¿qué puedo preparar?" rows="3" className="mb-3 w-full resize-none rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-100" /><button onClick={generateSuggestions} disabled={suggestionsLoading} className="rounded-xl bg-amber-500 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:bg-amber-600 disabled:cursor-wait disabled:opacity-60">{suggestionsLoading ? 'Buscando ideas...' : 'Sugerir opciones'}</button>{suggestions.length > 0 && <div className="mt-5 grid gap-3 sm:grid-cols-2">{suggestions.map((suggestion) => <div key={suggestion.name} className="rounded-2xl border border-amber-100 bg-amber-50/70 p-4"><h3 className="font-bold text-slate-900">{suggestion.name}</h3><p className="mt-2 text-sm text-slate-600">{suggestion.reason}</p><p className="mt-2 text-xs font-semibold text-amber-700">Aporte sugerido para compartir</p></div>)}</div>}{suggestionSources.length > 0 && <div className="mt-5 border-t border-amber-100 pt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">Fuentes consultadas</p><div className="flex flex-wrap gap-2">{suggestionSources.slice(0, 5).map((source) => <a key={source.url} href={source.url} target="_blank" rel="noreferrer" className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 hover:bg-slate-200">{source.title}</a>)}</div></div>}</div>
          <div className="rounded-3xl border border-white/80 bg-white/80 p-6 shadow-xl backdrop-blur-sm"><h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-slate-900"><ChefHat className="text-emerald-600" size={21} />Resumen de la Mistura</h2>{repeatedDishes.length > 0 ? <p className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">Hay aportes repetidos: {repeatedDishes.map(([dish, count]) => `${dish} (${count})`).join(', ')}. Pueden decidir si los mantienen.</p> : <p className="mb-3 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">No hay aportes repetidos por ahora.</p>}<p className="text-sm leading-6 text-slate-600">Cada familia aporta sus alimentos y entre todos disfrutamos una variedad de platos en la Mistura.</p></div>
        </section>

        <section className="rounded-3xl border border-white/80 bg-white/70 p-6 shadow-xl backdrop-blur-md"><div className="mb-6 flex items-center justify-between"><h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900"><ChefHat className="text-emerald-600" />Familias y aportes</h2><span className="rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700">{participants.length} confirmadas</span></div>{loading ? <p className="py-10 text-center text-slate-500">Cargando familias...</p> : <ParticipantList participants={participants} onDeleteParticipant={deleteParticipant} />}</section>
      </div>
    </main>
  );
}

export default App;
