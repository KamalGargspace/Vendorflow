import { z } from 'zod';

export const googleAuthSchema = z.object({
  idToken: z.string().trim().min(20, 'A valid Google ID token is required'),
});
