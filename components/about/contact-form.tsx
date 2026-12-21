"use client";

import { useState } from "react";
import { sendContact } from "@/app/acerca/actions";
import { CONTACT_LIMITS, validateContact } from "@/lib/contact";

type Status = "idle" | "sending" | "error";

const ERROR_TEXT: Record<string, string> = {
  VALIDATION: "DATOS INVÁLIDOS. REVISA EL CORREO Y LOS CAMPOS.",
  SEND_FAILED: "NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO.",
  CONFIG: "NO SE PUDO ENVIAR EL MENSAJE. INTÉNTALO DE NUEVO.",
};

export function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", msg: "", website: "" });
  const [sent, setSent] = useState<string | null>(null);
  const [shake, setShake] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [errorCode, setErrorCode] = useState<string>("SEND_FAILED");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    if (!form.name.trim() || !form.email.trim() || !form.msg.trim()) {
      setShake(true);
      setTimeout(() => setShake(false), 400);
      return;
    }
    if (!validateContact(form)) {
      setErrorCode("VALIDATION");
      setStatus("error");
      return;
    }

    setStatus("sending");
    try {
      const res = await sendContact(new FormData(e.currentTarget));
      if (res.ok) {
        setSent(res.name);
        setStatus("idle");
      } else {
        setErrorCode(res.error);
        setStatus("error");
      }
    } catch {
      setErrorCode("SEND_FAILED");
      setStatus("error");
    }
  };

  const reset = () => {
    setSent(null);
    setStatus("idle");
    setForm({ name: "", email: "", msg: "", website: "" });
  };

  return (
    <form className={"contact-form" + (shake ? " shake" : "")} onSubmit={onSubmit} noValidate>
      {!sent ? (
        <>
          <div className="field">
            <label htmlFor="c-name">NOMBRE</label>
            <input
              id="c-name" name="name" value={form.name} maxLength={CONTACT_LIMITS.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="px_kai"
            />
          </div>
          <div className="field">
            <label htmlFor="c-email">CORREO ELECTRÓNICO</label>
            <input
              id="c-email" name="email" type="email" value={form.email} maxLength={CONTACT_LIMITS.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="jugador@vault.gg"
            />
          </div>
          <div className="field">
            <label htmlFor="c-msg">MENSAJE</label>
            <textarea
              id="c-msg" name="msg" rows={5} value={form.msg} maxLength={CONTACT_LIMITS.msg}
              onChange={(e) => setForm({ ...form, msg: e.target.value })}
              placeholder="Cuéntanos qué tienes en mente…"
            ></textarea>
          </div>
          {/* Honeypot: invisible para personas */}
          <div className="field-hp" aria-hidden="true">
            <label htmlFor="c-web">NO COMPLETAR</label>
            <input
              id="c-web" name="website" tabIndex={-1} autoComplete="off" value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
          </div>
          <button className="btn xl press" type="submit" style={{ width: "100%" }} disabled={status === "sending"}>
            {status === "sending" ? "ENVIANDO…" : "▶  ENVIAR MENSAJE"}
          </button>
          {status === "error" && (
            <div className="terminal-success contact-error" role="alert" style={{ borderColor: "var(--magenta)", boxShadow: "0 0 22px rgba(255,0,110,0.25)" }}>
              <div className="term-body">
                <div className="line error">&gt; [ERROR] {ERROR_TEXT[errorCode] ?? ERROR_TEXT.SEND_FAILED}</div>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="terminal-success">
          <div className="term-bar">
            <span className="dot r"></span><span className="dot y"></span><span className="dot g"></span>
            <span className="term-title">VAULT-OS // TERMINAL</span>
          </div>
          <div className="term-body">
            <div className="line"><span className="prompt">vault@arcade:~$</span> ./send_message --to=team</div>
            <div className="line dim">[OK] Conectando con servidor…</div>
            <div className="line dim">[OK] Validando contenido…</div>
            <div className="line dim">[OK] Transmitiendo paquete…</div>
            <div className="line success">
              &gt; MENSAJE RECIBIDO. TE RESPONDEREMOS PRONTO. GRACIAS, {sent.toUpperCase()}.<span className="caret">_</span>
            </div>
            <div style={{ marginTop: 18 }}>
              <button className="btn ghost" type="button" onClick={reset}>ENVIAR OTRO MENSAJE</button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
