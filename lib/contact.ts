export interface ContactInput {
  name: string;
  email: string;
  msg: string;
}

export type ContactResult =
  | { ok: true; name: string }
  | { ok: false; error: "VALIDATION" | "SEND_FAILED" | "CONFIG" };

export const CONTACT_LIMITS = { name: 60, email: 120, msg: 2000 } as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Valida (tras trim) longitudes y formato de correo. Compartida cliente/servidor. */
export function validateContact({ name, email, msg }: ContactInput): boolean {
  const n = name.trim();
  const e = email.trim();
  const m = msg.trim();
  return (
    n.length >= 1 && n.length <= CONTACT_LIMITS.name &&
    e.length >= 1 && e.length <= CONTACT_LIMITS.email && EMAIL_RE.test(e) &&
    m.length >= 1 && m.length <= CONTACT_LIMITS.msg
  );
}
