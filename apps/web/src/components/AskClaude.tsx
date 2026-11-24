import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { explainMove, type ExplainInput } from "../lib/claude";
import { useClaudeKey } from "../lib/claudeKey";
import { ReportAi } from "./ReportAi";
import { Alert, Button } from "./ui";

/** "Ask Claude" button that explains one move, with the Anthropic API key saved on the user's profile (Settings). */
export function AskClaude({ input, disabled }: { input: () => ExplainInput; disabled?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const key = useClaudeKey();
  const ready = key.status === "set";
  const ask = async () => {
    setBusy(true);
    setErr(null);
    setText(null);
    const inp = input();
    try {
      setText(await explainMove(inp, setText));
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div onClick={(e) => e.stopPropagation()}>
      <Button size="sm" variant="ghost" onClick={ask} disabled={!ready || busy || disabled} title={ready ? "Explain this move" : "Add your Anthropic API key in Settings"}>
        {busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
        Ask Claude
      </Button>
      {text && (
        <div
          className="mt-1.5 max-w-sm rounded-ui border p-2.5 text-[0.82rem] leading-relaxed"
          style={{ borderColor: "color-mix(in oklab, var(--accent) 35%, transparent)", background: "color-mix(in oklab, var(--accent) 7%, transparent)" }}
        >
          {text}
          {!busy && (
            <div className="mt-1">
              <ReportAi kind="explain" answer={text} />
            </div>
          )}
        </div>
      )}
      {err && (
        <Alert tone="bad" className="mt-1.5 max-w-sm">
          {err}
        </Alert>
      )}
    </div>
  );
}
