import { useActor } from "@/hooks/useActor";
import { useCallback, useEffect, useRef, useState } from "react";

const SESSION_KEY = "mindsync_session_code";

function generateCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

function getOrCreateSession(): string {
  let code = localStorage.getItem(SESSION_KEY);
  if (!code) {
    code = generateCode();
    localStorage.setItem(SESSION_KEY, code);
  }
  return code;
}

export default function SpectatorPage() {
  const [sessionCode] = useState(getOrCreateSession);
  const [inputValue, setInputValue] = useState("");
  const [showThinking, setShowThinking] = useState(false);
  const [thinkingFading, setThinkingFading] = useState(false);
  const { actor } = useActor();

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const thinkingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fadeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sendToBackend = useCallback(
    async (value: string) => {
      if (!actor) return;
      try {
        await actor.setSessionText(sessionCode, value);
      } catch {
        // silent
      }
    },
    [actor, sessionCode],
  );

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    setShowThinking(false);
    setThinkingFading(false);

    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (thinkingTimerRef.current) clearTimeout(thinkingTimerRef.current);
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);

    debounceRef.current = setTimeout(() => sendToBackend(val), 300);

    if (val.length > 0) {
      thinkingTimerRef.current = setTimeout(() => {
        setShowThinking(true);
        fadeTimerRef.current = setTimeout(() => {
          setThinkingFading(true);
          setTimeout(() => setShowThinking(false), 600);
        }, 1800);
      }, 1500);
    }
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (thinkingTimerRef.current) clearTimeout(thinkingTimerRef.current);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, []);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center relative"
      style={{
        background: "linear-gradient(160deg, #0B1626 0%, #0E2138 100%)",
      }}
    >
      <div className="w-full max-w-md px-6 flex flex-col items-center gap-6">
        <div className="w-full relative" data-ocid="spectator.input">
          <input
            type="text"
            value={inputValue}
            onChange={handleInput}
            placeholder="Type any name..."
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            className="w-full rounded-xl px-5 py-4 text-lg outline-none transition-all duration-300"
            style={{
              background: "rgba(42, 53, 68, 0.6)",
              border: "1px solid rgba(59, 70, 86, 0.8)",
              color: "#F2F6FF",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              boxShadow: inputValue
                ? "0 0 0 2px rgba(47, 140, 255, 0.3), 0 8px 32px rgba(0,0,0,0.4)"
                : "0 8px 32px rgba(0,0,0,0.3)",
            }}
          />
          <style>{`
            input::placeholder { color: rgba(174, 184, 198, 0.5); }
            input:focus { border-color: rgba(47, 140, 255, 0.5) !important; }
          `}</style>
        </div>

        <div
          className="flex items-center gap-2 h-8"
          style={{
            opacity: showThinking ? (thinkingFading ? 0 : 1) : 0,
            transition: "opacity 0.6s ease",
          }}
          data-ocid="spectator.loading_state"
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="thinking-dot w-2 h-2 rounded-full"
              style={{ background: "#2F8CFF", animationDelay: `${i * 0.2}s` }}
            />
          ))}
        </div>
      </div>

      <div
        className="absolute bottom-4 right-5 text-xs select-none"
        style={{ color: "rgba(174, 184, 198, 0.18)", letterSpacing: "0.05em" }}
      >
        v{sessionCode}
      </div>
    </div>
  );
}
