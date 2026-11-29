import { sileo as base } from "sileo";

const TITLES: Record<string, string> = {
  success: "Éxito",
  error: "Error",
  warning: "Advertencia",
  info: "Información",
  loading: "Cargando",
  action: "Acción",
};

function withTitle(opts: any, fallbackType: string) {
  if (!opts || typeof opts !== "object") return opts;
  if (opts.title) return opts;
  return { ...opts, title: TITLES[fallbackType] || "Notificación" };
}

export const sileo: typeof base = {
  show: (opts: any) => base.show(withTitle(opts, opts?.type || "info")),
  success: (opts: any) => base.success(withTitle(opts, "success")),
  error: (opts: any) => base.error(withTitle(opts, "error")),
  warning: (opts: any) => base.warning(withTitle(opts, "warning")),
  info: (opts: any) => base.info(withTitle(opts, "info")),
  action: (opts: any) => base.action(withTitle(opts, "action")),
  promise: (promise: any, opts: any) =>
    base.promise(promise, {
      ...opts,
      loading: withTitle(opts?.loading, "loading"),
      success:
        typeof opts?.success === "function"
          ? (data: any) => withTitle(opts.success(data), "success")
          : withTitle(opts?.success, "success"),
      error:
        typeof opts?.error === "function"
          ? (err: any) => withTitle(opts.error(err), "error")
          : withTitle(opts?.error, "error"),
      action: opts?.action
        ? typeof opts.action === "function"
          ? (data: any) => withTitle(opts.action(data), "action")
          : withTitle(opts.action, "action")
        : undefined,
    }),
  dismiss: base.dismiss,
  clear: base.clear,
} as any;

export { Toaster } from "sileo";
