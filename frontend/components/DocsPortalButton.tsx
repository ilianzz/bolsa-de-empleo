"use client";

import { useState } from "react";
import { BookOpen, X, Mail, KeyRound, Loader2, ExternalLink } from "lucide-react";
import api from "@/lib/api";
import { useAuth } from "@/context/AuthContext";

type Step = "idle" | "sending" | "code_sent" | "verifying" | "done" | "error";

interface Props {
  rol: string;
}

export default function DocsPortalButton({ rol }: Props) {
  const { user } = useAuth();
  const isAdmin = user?.rol === "admin";
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("idle");
  const [code, setCode] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  function reset() {
    setStep("idle");
    setCode("");
    setErrorMsg("");
  }

  function handleClose() {
    setOpen(false);
    reset();
  }

  async function directAccess(targetRol?: string) {
    setStep("sending");
    setErrorMsg("");
    try {
      const { data } = await api.post<{ docs_token: string; rol: string }>("/docs-portal/direct-access");
      setStep("done");
      const docsRol = targetRol || data.rol;
      const url = `/api/v1/docs-portal/${docsRol}/?docs_token=${data.docs_token}`;
      window.open(url, "_blank", "noopener,noreferrer");
      handleClose();
    } catch (e: any) {
      setErrorMsg(e?.response?.data?.detail ?? "Error al obtener acceso directo");
      setStep("error");
    }
  }

  async function requestCode() {
    setStep("sending");
    setErrorMsg("");
    try {
      await api.post("/docs-portal/request-code");
      setStep("code_sent");
    } catch (e: any) {
      setErrorMsg(e?.response?.data?.detail ?? "Error al enviar el código");
      setStep("error");
    }
  }

  async function verifyCode() {
    if (code.trim().length !== 6) return;
    setStep("verifying");
    setErrorMsg("");
    try {
      const { data } = await api.post<{ docs_token: string; rol: string }>("/docs-portal/verify-code", { code: code.trim() });
      setStep("done");
      const url = `/api/v1/docs-portal/${data.rol}/?docs_token=${data.docs_token}`;
      window.open(url, "_blank", "noopener,noreferrer");
      handleClose();
    } catch (e: any) {
      setErrorMsg(e?.response?.data?.detail ?? "Código incorrecto");
      setStep("code_sent");
    }
  }

  const isLoading = step === "sending" || step === "verifying";

  return (
    <>
      <button
          type="button"
        onClick={() => { if (isAdmin) { directAccess(rol); } else { setOpen(true); requestCode(); } }}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-white text-sm font-medium transition-colors"
      >
        <BookOpen size={16} />
        Ver documentación
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-900 rounded-xl shadow-2xl w-full max-w-sm mx-4 p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <BookOpen size={20} className="text-green-700" />
                <h2 className="font-semibold text-gray-900 dark:text-white">Portal de Documentación</h2>
              </div>
              <button type="button" onClick={handleClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <X size={20} />
              </button>
            </div>

            {/* Sending */}
            {step === "sending" && (
              <div className="flex flex-col items-center gap-3 py-6 text-gray-600 dark:text-gray-300">
                <Loader2 size={32} className="animate-spin text-green-700" />
                <p className="text-sm">Enviando código a tu correo…</p>
              </div>
            )}

            {/* Code sent */}
            {step === "code_sent" && (
              <div className="flex flex-col gap-4">
                <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                  <Mail size={18} className="text-green-700 mt-0.5 shrink-0" />
                  <p className="text-sm text-green-800 dark:text-green-300">
                    Te enviamos un código de 6 dígitos a tu correo. Válido por 10 minutos.
                  </p>
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-gray-600 dark:text-gray-400 flex items-center gap-1">
                    <KeyRound size={13} /> Código de verificación
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                    onKeyDown={(e) => e.key === "Enter" && verifyCode()}
                    placeholder="000000"
                    className="w-full border border-gray-300 dark:border-gray-600 rounded-lg px-3 py-2 text-center text-xl tracking-widest font-mono focus:outline-none focus:ring-2 focus:ring-green-600 dark:bg-gray-800 dark:text-white"
                    autoFocus
                  />
                </div>
                {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
                <div className="flex gap-2">
                  <button
                      type="button"
                    onClick={requestCode}
                    className="flex-1 text-sm text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 underline"
                  >
                    Reenviar código
                  </button>
                  <button
                      type="button"
                    onClick={verifyCode}
                    disabled={code.length !== 6}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-700 hover:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-lg text-sm font-medium transition-colors"
                  >
                    <ExternalLink size={15} />
                    Acceder
                  </button>
                </div>
              </div>
            )}

            {/* Verifying */}
            {step === "verifying" && (
              <div className="flex flex-col items-center gap-3 py-6 text-gray-600 dark:text-gray-300">
                <Loader2 size={32} className="animate-spin text-green-700" />
                <p className="text-sm">Verificando código…</p>
              </div>
            )}

            {/* Error */}
            {step === "error" && (
              <div className="flex flex-col gap-4">
                <p className="text-sm text-red-600">{errorMsg}</p>
                <button
                    type="button"
                  onClick={requestCode}
                  className="w-full px-4 py-2 bg-green-700 hover:bg-green-800 text-white rounded-lg text-sm font-medium"
                >
                  Reintentar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
