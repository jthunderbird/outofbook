import { useState } from "react";
import { Flag } from "lucide-react";
import { reportAi } from "../lib/server";

/** "Report" under an AI answer: stores it on the server for review (Google Play's AI-generated content policy). */
export function ReportAi({ kind, answer, context }: { kind: string; answer: string; context?: unknown }) {
  const [state, setState] = useState<"idle" | "sent" | "failed">("idle");
  if (state === "sent") return <span className="text-xs text-muted">Reported. Thank you.</span>;
  return (
    <button
      className="inline-flex items-center gap-1 text-xs text-muted hover:text-fg"
      onClick={async (e) => {
        e.stopPropagation();
        setState((await reportAi(kind, answer, context)) ? "sent" : "failed");
      }}
      title="Report this AI answer as wrong or inappropriate"
    >
      <Flag size={11} /> {state === "failed" ? "Report failed, try again" : "Report"}
    </button>
  );
}
