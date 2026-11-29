import { redirect } from "next/navigation";

export default function EncuestasRedirect() {
    redirect("/dashboard/admin/encuestas/egresados");
}
