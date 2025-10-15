/* EventManager component (uses Tailwind + Framer Motion) */
import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

function formatDate(d){ try{ const dt=new Date(d); return dt.toLocaleString(); }catch(e){return d;} }

export default function EventManager(){
  const [events,setEvents]=useState([]); const [loading,setLoading]=useState(false);
  const [search,setSearch]=useState(''); const [selectedEvent,setSelectedEvent]=useState(null);
  const [showEventModal,setShowEventModal]=useState(false); const [form,setForm]=useState({title:'',description:'',date:'',location:'',capacity:100});
  const [attendees,setAttendees]=useState([]); const [report,setReport]=useState({sold:0,available:0,revenue:0});
  const [csvPreview,setCsvPreview]=useState([]); const [toast,setToast]=useState(null);

  useEffect(()=>{ fetchEvents(); },[]);

  async function fetchEvents(q=search){ setLoading(true); try{ const url=`/api/events${q?`?search=${encodeURIComponent(q)}`:''}`; const res=await fetch(url); if(!res.ok)throw new Error('Failed'); const data=await res.json(); setEvents(data);}catch(e){setToast({type:'error',message:'Could not load events.'});}finally{setLoading(false);} }

  function openCreate(){ setForm({title:'',description:'',date:'',location:'',capacity:100}); setSelectedEvent(null); setShowEventModal(true); }
  function openEdit(ev){ setSelectedEvent(ev); setForm({title:ev.title,description:ev.description,date:ev.date,location:ev.location,capacity:ev.capacity}); setShowEventModal(true); }

  async function saveEvent(e){ e.preventDefault(); try{ const payload={...form}; let res; if(selectedEvent){ res=await fetch(`/api/events/${selectedEvent.id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); }else{ res=await fetch(`/api/events`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); } if(!res.ok) throw new Error('Save failed'); setToast({type:'success',message:'Event saved.'}); setShowEventModal(false); fetchEvents(); }catch(err){ setToast({type:'error',message:'Could not save event.'}); } }

  async function deleteEvent(ev){ if(!confirm(`Delete event "${ev.title}"?`))return; try{ const res=await fetch(`/api/events/${ev.id}`,{method:'DELETE'}); if(!res.ok)throw new Error('Delete failed'); setToast({type:'success',message:'Event deleted.'}); fetchEvents(); }catch(err){ setToast({type:'error',message:'Could not delete event.'}); } }

  async function loadEventDetails(ev){ try{ setSelectedEvent(ev); const aRes=await fetch(`/api/events/${ev.id}/attendees`); const aData=aRes.ok?await aRes.json():[]; setAttendees(aData); const tRes=await fetch(`/api/events/${ev.id}/tickets`); const tData=tRes.ok?await tRes.json():{sold:0,available:ev.capacity,revenue:0}; setReport(tData);}catch(err){ setToast({type:'error',message:'Could not load event details.'}); } }

  async function registerAttendee(e){ e.preventDefault(); const fd=new FormData(e.target); try{ const payload={ name:fd.get('name'), email:fd.get('email'), phone:fd.get('phone'), tickets:Number(fd.get('tickets'))||1 }; const res=await fetch(`/api/events/${selectedEvent.id}/attendees`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}); if(!res.ok) throw new Error('Register failed'); setToast({type:'success',message:'Attendee registered.'}); loadEventDetails(selectedEvent);}catch(err){ setToast({type:'error',message:'Could not register attendee.'}); } }

  async function handleCsvUpload(e){ const file=e.target.files[0]; if(!file)return; const fd=new FormData(); fd.append('file',file); try{ const res=await fetch(`/api/import/events`,{method:'POST',body:fd}); if(!res.ok) throw new Error('CSV import failed'); const data=await res.json(); setCsvPreview(data.preview||data.rows||[]); setToast({type:'success',message:'CSV processed — preview available.'}); fetchEvents(); }catch(err){ setToast({type:'error',message:'CSV upload failed.'}); } }

  return (<div className="min-h-screen bg-gray-50 p-4 md:p-8">

    <header className="max-w-7xl mx-auto flex items-center justify-between py-4">
      <div><h1 className="text-2xl md:text-3xl font-extrabold">Stanch — Event Manager</h1><p className="text-sm text-gray-600">Build and manage events, attendees and tickets with ease.</p></div>
      <div className="flex gap-2 items-center">
        <input value={search} onChange={e=>setSearch(e.target.value)} onKeyDown={e=>e.key==='Enter' && fetchEvents()} placeholder="Search events by title or date" className="px-3 py-2 border rounded-md shadow-sm w-64"/>
        <button onClick={()=>fetchEvents()} className="px-4 py-2 bg-indigo-600 text-white rounded-md">Search</button>
        <button onClick={openCreate} className="px-4 py-2 bg-green-600 text-white rounded-md">New Event</button>
        <label className="px-4 py-2 bg-yellow-500 text-white rounded-md cursor-pointer">Import CSV<input type="file" accept="text/csv" onChange={handleCsvUpload} className="hidden"/></label>
      </div>
    </header>

    <main className="max-w-7xl mx-auto mt-6 grid grid-cols-1 md:grid-cols-3 gap-6">

      <section className="md:col-span-2 bg-white rounded-2xl p-4 shadow">
        <h2 className="font-semibold text-lg">Events</h2>
        <div className="mt-4 space-y-3">
          {loading ? (<div className="text-center py-8">Loading events...</div>) : events.length===0 ? (<div className="text-center py-8 text-gray-500">No events yet — create one.</div>) : (events.map(ev=>(
            <motion.article key={ev.id} layout initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} className="border rounded-lg p-4 flex justify-between items-start">
              <div onClick={()=>loadEventDetails(ev)} className="cursor-pointer">
                <h3 className="font-semibold text-md">{ev.title}</h3>
                <p className="text-sm text-gray-600">{ev.location} • {formatDate(ev.date)}</p>
                <p className="mt-2 text-sm text-gray-700 line-clamp-2">{ev.description}</p>
              </div>
              <div className="flex flex-col gap-2 items-end">
                <span className="text-sm text-gray-500">Capacity: {ev.capacity}</span>
                <div className="flex gap-2"><button onClick={()=>openEdit(ev)} className="px-3 py-1 border rounded">Edit</button><button onClick={()=>deleteEvent(ev)} className="px-3 py-1 bg-red-500 text-white rounded">Delete</button></div>
              </div>
            </motion.article>
          )))}
        </div>
      </section>

      <aside className="bg-white rounded-2xl p-4 shadow">
        <h2 className="font-semibold">Event Details</h2>
        {selectedEvent ? (<div className="mt-4 space-y-3"><h3 className="text-lg font-semibold">{selectedEvent.title}</h3><p className="text-sm text-gray-600">{formatDate(selectedEvent.date)} • {selectedEvent.location}</p>
        <div className="pt-2"><strong>Tickets:</strong><div className="text-sm">Sold: {report.sold} / Available: {report.available}</div><div className="text-sm">Revenue: ₹{report.revenue}</div></div>
        <div className="pt-2"><strong>Attendees</strong><div className="mt-2 max-h-40 overflow-auto border rounded p-2">{attendees.length===0?(<div className="text-sm text-gray-500">No attendees yet.</div>):(attendees.map(a=>(<div key={a.id} className="flex justify-between items-center py-1"><div><div className="text-sm font-medium">{a.name}</div><div className="text-xs text-gray-500">{a.email} • {a.phone}</div></div><div className="text-sm text-gray-600">Tickets: {a.tickets}</div></div>)))}</div></div>
        <form onSubmit={registerAttendee} className="mt-3 space-y-2"><div className="grid grid-cols-1 gap-2"><input name="name" placeholder="Full name" required className="w-full px-3 py-2 border rounded"/><input name="email" placeholder="Email" required className="w-full px-3 py-2 border rounded"/><input name="phone" placeholder="Phone" className="w-full px-3 py-2 border rounded"/><input name="tickets" type="number" min="1" defaultValue={1} className="w-full px-3 py-2 border rounded"/></div><button type="submit" className="w-full py-2 bg-indigo-600 text-white rounded">Register Attendee</button></form></div>) : (<div className="mt-4 text-sm text-gray-500">Select an event to view details, attendees, and ticket controls.</div>)}
      </aside>

    </main>

    {showEventModal && (<div className="fixed inset-0 z-50 flex items-center justify-center p-4"><div className="absolute inset-0 bg-black opacity-30" onClick={()=>setShowEventModal(false)}></div><motion.div initial={{scale:0.95,opacity:0}} animate={{scale:1,opacity:1}} className="relative w-full max-w-2xl bg-white rounded-2xl p-6 z-10 shadow-lg"><h3 className="text-xl font-semibold">{selectedEvent? 'Edit Event':'Create Event'}</h3><form onSubmit={saveEvent} className="mt-4 space-y-3"><input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Event title" required className="w-full px-3 py-2 border rounded"/><textarea value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Short description" className="w-full px-3 py-2 border rounded" rows={3}></textarea><input value={form.date} onChange={e=>setForm({...form,date:e.target.value})} type="datetime-local" className="w-full px-3 py-2 border rounded"/><input value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="Location" className="w-full px-3 py-2 border rounded"/><input value={form.capacity} onChange={e=>setForm({...form,capacity:Number(e.target.value)})} type="number" min={1} className="w-full px-3 py-2 border rounded"/><div className="flex gap-2 justify-end"><button type="button" onClick={()=>setShowEventModal(false)} className="px-4 py-2 border rounded">Cancel</button><button type="submit" className="px-4 py-2 bg-green-600 text-white rounded">Save</button></div></form></motion.div></div> )}

    {csvPreview && csvPreview.length>0 && (<div className="fixed bottom-4 left-4 right-4 md:right-auto md:left-auto md:bottom-8 md:left-8 z-40"><div className="bg-white p-4 rounded-2xl shadow-lg w-full max-w-3xl"><div className="flex justify-between items-center"><h4 className="font-semibold">CSV Import Preview</h4><button onClick={()=>setCsvPreview([])} className="text-sm text-gray-500">Close</button></div><div className="mt-3 max-h-40 overflow-auto border rounded p-2"><table className="w-full text-sm"><thead><tr className="text-left text-xs text-gray-500"><th>Title</th><th>Date</th><th>Location</th><th>Capacity</th></tr></thead><tbody>{csvPreview.map((r,i)=>(<tr key={i} className="border-t"><td>{r.title}</td><td>{r.date}</td><td>{r.location}</td><td>{r.capacity}</td></tr>))}</tbody></table></div></div></div>)}

    {toast && (<div className={`fixed left-1/2 transform -translate-x-1/2 bottom-8 z-50`}><div className={`px-4 py-2 rounded-lg shadow ${toast.type==='error'?'bg-red-500 text-white':'bg-green-600 text-white'}`}>{toast.message}<button onClick={()=>setToast(null)} className="ml-3 text-xs opacity-90">Dismiss</button></div></div>)}

  </div>)
}
