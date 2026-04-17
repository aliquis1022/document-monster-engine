/**
 * /analysis — redirects to home if accessed directly without state.
 * All state lives on the home page (client-side only).
 * This page is a placeholder; actual analysis UI is rendered inline on the
 * home page when a document is loaded.
 */
import { redirect } from "next/navigation";

export default function AnalysisPage() {
  redirect("/");
}
