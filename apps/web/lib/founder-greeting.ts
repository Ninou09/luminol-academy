import { z } from 'zod';
import greeting from './founder-greeting.json';
const caption = z.string().trim().min(1);
export const founderGreeting = z
  .object({
    file: z.string().regex(/^\/media\/founder\/[a-z0-9-]+\.mp3$/),
    transcripts: z.object({ ar: caption, fr: caption, en: caption }),
  })
  .nullable()
  .parse(greeting);
