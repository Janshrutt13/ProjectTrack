import { prisma } from './storage';
import { indexQueue } from './queue';
export async function saveNote(title: string) {
  const note = await prisma.note.create({ data: { title } });
  await indexQueue.add('index-note', { noteId: note.id });
  return note;
}
