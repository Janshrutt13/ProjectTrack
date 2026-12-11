import { useState } from 'react';
import { createNote } from './client';
export function App() {
  const [title, setTitle] = useState('');
  return <form onSubmit={event => { event.preventDefault(); void createNote(title); }}>
    <input value={title} onChange={event => setTitle(event.target.value)} />
    <button>Save note</button>
  </form>;
}
