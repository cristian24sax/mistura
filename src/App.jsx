import React, { useState, useEffect } from 'react';
import { UtensilsCrossed, AlertCircle } from 'lucide-react';
import { supabase } from './supabaseClient';
import EventDetails from './components/EventDetails';
import ParticipantForm from './components/ParticipantForm';
import ParticipantList from './components/ParticipantList';

function App() {
  const [eventDetails, setEventDetails] = useState({
    location: 'Por definir',
    date: 'Domingo 7 de Dic',
    time: 'Todo el día'
  });

  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Check if Supabase is configured
  const isSupabaseConfigured = import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY;

  // Helper to map DB row to App model
  const mapParticipant = (row) => ({
    id: row.id,
    familyName: row.family_name,
    membersCount: row.members_count,
    dish: row.dish
  });

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    fetchData();

    // Real-time subscription for participants
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'participants' },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setParticipants((prev) => [...prev, mapParticipant(payload.new)]);
          } else if (payload.eventType === 'DELETE') {
            setParticipants((prev) => prev.filter((p) => p.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isSupabaseConfigured]);

  const fetchData = async () => {
    try {
      setLoading(true);
      // Fetch participants
      const { data: participantsData, error: participantsError } = await supabase
        .from('participants')
        .select('*')
        .order('created_at', { ascending: true });

      if (participantsError) throw participantsError;
      setParticipants((participantsData || []).map(mapParticipant));

      // Fetch event details (assuming single row with id=1 for simplicity)
      const { data: eventData } = await supabase
        .from('events')
        .select('*')
        .eq('id', 1)
        .single();

      if (eventData) {
        setEventDetails({
          location: eventData.location || '',
          date: eventData.date || '',
          time: eventData.time || ''
        });
      }
    } catch (err) {
      console.error('Error fetching data:', err);
      setError('Error al cargar datos');
    } finally {
      setLoading(false);
    }
  };

  const updateEventDetails = async (newDetails) => {
    // Optimistic update
    setEventDetails(newDetails);

    if (!isSupabaseConfigured) return;

    try {
      // Upsert event details (always id=1)
      const { error } = await supabase
        .from('events')
        .upsert({
          id: 1,
          location: newDetails.location,
          date: newDetails.date,
          time: newDetails.time
        });

      if (error) throw error;
    } catch (err) {
      console.error('Error updating event:', err);
      setError('Error al guardar los detalles del evento');
    }
  };

  const addParticipant = async (newParticipant) => {
    // Optimistic update (removed for real-time consistency, or keep for speed)
    // setParticipants([...participants, newParticipant]); 

    if (!isSupabaseConfigured) {
      // Fallback to local if no supabase
      setParticipants([...participants, newParticipant]);
      return;
    }

    try {
      const { error } = await supabase
        .from('participants')
        .insert([{
          family_name: newParticipant.familyName,
          members_count: newParticipant.membersCount,
          dish: newParticipant.dish
        }]);

      if (error) throw error;
    } catch (err) {
      console.error('Error adding participant:', err);
      setError('Error al agregar familia');
    }
  };

  const deleteParticipant = async (id) => {
    if (!isSupabaseConfigured) {
      setParticipants(participants.filter(p => p.id !== id));
      return;
    }

    try {
      const { error } = await supabase
        .from('participants')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (err) {
      console.error('Error deleting participant:', err);
      setError('Error al eliminar familia');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 py-12 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-5xl mx-auto">
        {!isSupabaseConfigured && (
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 mb-8 rounded-r shadow-sm">
            <div className="flex items-center">
              <AlertCircle className="text-amber-500 mr-3" />
              <div>
                <p className="font-bold text-amber-700">Modo Demo (Sin Persistencia)</p>
                <p className="text-sm text-amber-600">
                  Para guardar los datos permanentemente, configura las credenciales de Supabase en el archivo .env
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        <header className="text-center mb-8">
          <div className="inline-flex items-center justify-center p-4 bg-white rounded-full shadow-lg mb-6 transform hover:scale-105 transition-transform duration-300">
            <UtensilsCrossed size={48} className="text-indigo-600" />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 mb-4 tracking-tight">
            Mistura
          </h1>
        </header>

        {/* Event Details (Top) */}
        <EventDetails
          eventDetails={eventDetails}
          setEventDetails={updateEventDetails}
        />

        {/* Main Content */}
        <div className="max-w-3xl mx-auto space-y-8">
          {/* Add Form */}
          <ParticipantForm onAddParticipant={addParticipant} />

          {/* List */}
          <div className="bg-white/60 backdrop-blur-md rounded-3xl p-6 shadow-xl border border-white/50">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl lg:text-2xl font-bold text-slate-800">
                Lista de Familias
              </h2>
              <div className="bg-indigo-100 text-indigo-700 px-4 py-2 rounded-full text-xs lg:text-sm font-semibold">
                {participants.length} Confirmados
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
                <p className="mt-4 text-slate-500">Cargando datos...</p>
              </div>
            ) : (
              <ParticipantList
                participants={participants}
                onDeleteParticipant={deleteParticipant}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
