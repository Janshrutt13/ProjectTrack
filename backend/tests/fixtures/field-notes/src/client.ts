export async function createNote(title: string) {
  const response = await fetch('/api/notes', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title }),
  });
  if (!response.ok) throw new Error('Unable to save note');
  return response.json();
}
