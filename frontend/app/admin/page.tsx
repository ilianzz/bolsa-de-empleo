// IMPORTACIÓN
import { redirect } from "next/navigation";

// COMPONENTE PRINCIPAL
export default function AdminRedirect() {
    redirect("/login?rol=admin");
}
