import { Worker } from 'bullmq';
import { prisma } from './storage';
export const worker = new Worker('notes', async job => {
  const note = await prisma.note.findUnique({ where: { id: job.data.noteId } });
  if (!note) throw new Error('Note not found');
  return { indexedTitle: note.title.toLowerCase() };
});
