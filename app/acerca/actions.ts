"use server";

import { Resend } from "resend";
import { validateContact, type ContactResult } from "@/lib/contact";

const field = (fd: FormData, key: string) => {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
};

export async function sendContact(formData: FormData): Promise<ContactResult> {
  const name = field(formData, "name").trim();
  const email = field(formData, "email").trim();
  const msg = field(formData, "msg").trim();
  const honeypot = field(formData, "website");

  // Bot: éxito falso, sin enviar nada.
  if (honeypot) return { ok: true, name: name || "PLAYER" };

  if (!validateContact({ name, email, msg })) {
    return { ok: false, error: "VALIDATION" };
  }

  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO_EMAIL;
  const from = process.env.CONTACT_FROM_EMAIL;
  if (!apiKey || !to || !from) {
    console.error("[contacto] Faltan RESEND_API_KEY, CONTACT_TO_EMAIL o CONTACT_FROM_EMAIL");
    return { ok: false, error: "CONFIG" };
  }

  // Sin saltos de línea en cabeceras (asunto).
  const safeName = name.replace(/[\r\n]+/g, " ");

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to,
      replyTo: email,
      subject: `[ARCADE VAULT] Mensaje de ${safeName}`,
      text: `Nombre: ${safeName}\nCorreo: ${email}\n\n${msg}`,
    });
    if (error) {
      console.error("[contacto] Resend error:", error);
      return { ok: false, error: "SEND_FAILED" };
    }
    return { ok: true, name };
  } catch (err) {
    console.error("[contacto] Fallo inesperado al enviar:", err);
    return { ok: false, error: "SEND_FAILED" };
  }
}
