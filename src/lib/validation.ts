import { z } from 'zod';

// Same rules as the backend (auth.dto.ts) so the user gets feedback before the request is sent.
export const passwordSchema = z
  .string({ required_error: 'La contraseña es obligatoria' })
  .min(10, 'Debe tener al menos 10 caracteres')
  .max(128, 'No puede superar 128 caracteres')
  .regex(/[A-Z]/, 'Incluye al menos una mayúscula')
  .regex(/[a-z]/, 'Incluye al menos una minúscula')
  .regex(/[0-9]/, 'Incluye al menos un número')
  .regex(/[^A-Za-z0-9]/, 'Incluye al menos un carácter especial');

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Ingresa un correo válido')
  .max(254, 'El correo es demasiado largo');

export const phoneSchema = z.string().regex(/^\+?[0-9]{7,15}$/, 'Solo números, de 7 a 15 dígitos (puede iniciar con +)');

/** Only same-site paths are accepted as a post-login destination (prevents open redirects). */
export function safeRedirect(target: string | null | undefined, fallback = '/dashboard'): string {
  if (!target) return fallback;
  if (!target.startsWith('/') || target.startsWith('//')) return fallback;
  // Browsers drop tabs / line breaks and treat "\\" as "/" inside URLs, so "/\t/evil.com" would become "//evil.com"
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(target)) return fallback;
  if (/^\/(login|register|forgot-password|reset-password|verify-email)(\/|$|\?)/.test(target)) return fallback;
  return target;
}
