'use server';

import { revalidatePath } from 'next/cache';
import { createServerSupabase } from '@/lib/supabase/server';

const RE = /^[a-zA-Z0-9_]{3,20}$/;

export async function updateUsername(username: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const name = username.trim();
  if (!RE.test(name)) return { ok: false, error: 'Usa de 3 a 20 letras, números o guion bajo (sin espacios).' };
  const sb = createServerSupabase();
  const { data } = sb ? await sb.auth.getUser() : { data: { user: null } };
  if (!sb || !data.user) return { ok: false, error: 'Inicia sesión primero.' };
  const { error } = await sb.from('profiles').update({ username: name }).eq('id', data.user.id);
  if (error) return { ok: false, error: error.code === '23505' ? 'Ese apodo ya está en uso.' : 'No se pudo guardar.' };
  revalidatePath('/wallet');
  return { ok: true };
}
