"use client";

import { useEffect } from "react";

export default function FastRefreshErrorHandler() {
    useEffect(() => {
        const handler = (event: ErrorEvent) => {
            const msg = event.error?.message ?? event.message ?? "";
            if (msg.includes("disconnected port")) {
                event.preventDefault();
            }
        };
        const rejectionHandler = (event: PromiseRejectionEvent) => {
            const msg = event.reason?.message ?? "";
            if (msg.includes("disconnected port")) {
                event.preventDefault();
            }
        };
        window.addEventListener("error", handler);
        window.addEventListener("unhandledrejection", rejectionHandler);
        return () => {
            window.removeEventListener("error", handler);
            window.removeEventListener("unhandledrejection", rejectionHandler);
        };
    }, []);

    return null;
}
