import express from 'express';
import { saveNote } from './notes.service';
const app = express();
app.use(express.json());
app.post('/api/notes', async (request, response, next) => {
  try {
    if (typeof request.body.title !== 'string') return response.status(400).json({ error: 'Title required' });
    const note = await saveNote(request.body.title);
    response.status(201).json(note);
  } catch (error) { next(error); }
});
app.listen(3000);
