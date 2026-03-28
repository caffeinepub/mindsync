import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useActor } from "@/hooks/useActor";
import { useCallback, useEffect, useRef, useState } from "react";

const PERFORMER_KEY = "mindsync_performer_code";

/* ── Particle canvas ── */
function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const particles: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      alpha: number;
      fadeDir: number;
    }[] = [];
    let animId: number;

    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.3,
        vy: -Math.random() * 0.4 - 0.1,
        r: Math.random() * 1.5 + 0.5,
        alpha: Math.random(),
        fadeDir: Math.random() > 0.5 ? 1 : -1,
      });
    }

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha += p.fadeDir * 0.005;
        if (p.alpha >= 1 || p.alpha <= 0) p.fadeDir *= -1;
        if (p.y < 0) p.y = canvas.height;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(215, 236, 255, ${p.alpha * 0.6})`;
        ctx.fill();
      }
      animId = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="particle-canvas" />;
}

/* ── Code Entry ── */
function CodeEntry({ onConnect }: { onConnect: (code: string) => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  const handleConnect = () => {
    const trimmed = code.trim();
    if (!/^\d{4}$/.test(trimmed)) {
      setError("Please enter a valid 4-digit code");
      return;
    }
    setError("");
    onConnect(trimmed);
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{
        background: "linear-gradient(160deg, #0B1626 0%, #0E2138 100%)",
      }}
    >
      <div
        className="w-full max-w-sm mx-4 rounded-2xl p-8 card-highlight"
        style={{
          border: "1px solid #3B4656",
          boxShadow:
            "0 24px 64px rgba(0,0,0,0.5), 0 1px 0 rgba(242,246,255,0.06) inset",
        }}
        data-ocid="performer.panel"
      >
        <div className="flex justify-center mb-6">
          <div
            className="w-14 h-14 rounded-2xl flex items-center justify-center text-2xl"
            style={{
              background: "rgba(47, 140, 255, 0.15)",
              border: "1px solid rgba(47, 140, 255, 0.3)",
            }}
          >
            🔮
          </div>
        </div>
        <h1
          className="text-2xl font-semibold text-center mb-1"
          style={{ color: "#F2F6FF" }}
        >
          MindSync
        </h1>
        <p className="text-center text-sm mb-8" style={{ color: "#AEB8C6" }}>
          Performer View
        </p>
        <div className="space-y-4">
          <div>
            <Label style={{ color: "#AEB8C6" }} className="text-sm mb-2 block">
              Enter session code
            </Label>
            <Input
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="0000"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, "").slice(0, 4));
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleConnect()}
              className="text-center text-2xl tracking-[0.4em] font-semibold h-14"
              style={{
                background: "rgba(42, 53, 68, 0.6)",
                border: `1px solid ${error ? "#ef4444" : "#3B4656"}`,
                color: "#F2F6FF",
              }}
              data-ocid="performer.input"
            />
            {error && (
              <p
                className="text-xs mt-1"
                style={{ color: "#ef4444" }}
                data-ocid="performer.error_state"
              >
                {error}
              </p>
            )}
          </div>
          <Button
            onClick={handleConnect}
            className="w-full h-12 text-base font-semibold"
            style={{ background: "#2F8CFF", color: "#F2F6FF" }}
            data-ocid="performer.primary_button"
          >
            Connect
          </Button>
        </div>
      </div>
    </div>
  );
}

interface LetterItem {
  id: string;
  char: string;
}

/* ── Dashboard ── */
function Dashboard({ sessionCode }: { sessionCode: string }) {
  const { actor } = useActor();
  const [rawText, setRawText] = useState("");
  const [revealedText, setRevealedText] = useState("");
  const [displayLetters, setDisplayLetters] = useState<LetterItem[]>([]);
  const [revealMode, setRevealMode] = useState<"instant" | "slow">("slow");
  const [delaySeconds, setDelaySeconds] = useState(1.5);
  const [partialReveal, setPartialReveal] = useState(false);
  const [panic, setPanic] = useState(false);
  const [status, setStatus] = useState<"waiting" | "receiving" | "revealed">(
    "waiting",
  );

  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const letterTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prevTextRef = useRef("");
  const revealBatchRef = useRef(0);
  const actorRef = useRef(actor);
  actorRef.current = actor;

  const revealLetterByLetter = useCallback((text: string, delay: number) => {
    if (letterTimerRef.current) clearTimeout(letterTimerRef.current);
    const batch = ++revealBatchRef.current;
    setDisplayLetters([]);
    let i = 0;
    const reveal = () => {
      if (batch !== revealBatchRef.current) return;
      if (i < text.length) {
        const pos = i;
        setDisplayLetters((prev) => [
          ...prev,
          { id: `${batch}-${pos}`, char: text[pos] },
        ]);
        i++;
        letterTimerRef.current = setTimeout(reveal, delay);
      } else {
        setStatus("revealed");
      }
    };
    reveal();
  }, []);

  useEffect(() => {
    const poll = async () => {
      if (!actorRef.current) return;
      try {
        const text = await actorRef.current.getSessionText(sessionCode);
        const val = text ?? "";
        if (val !== prevTextRef.current) {
          prevTextRef.current = val;
          setRawText(val);
          if (val.length > 0) {
            setStatus("receiving");
            if (revealMode === "instant") {
              setRevealedText(val);
              setDisplayLetters([]);
              setStatus("revealed");
            } else {
              setRevealedText(val);
              const perLetterDelay =
                (delaySeconds * 1000) / Math.max(val.length, 1);
              revealLetterByLetter(val, Math.max(80, perLetterDelay));
            }
          } else {
            setStatus("waiting");
            setRevealedText("");
            setDisplayLetters([]);
          }
        }
      } catch {
        // silent
      }
    };

    poll();
    pollRef.current = setInterval(poll, 500);
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
      if (letterTimerRef.current) clearTimeout(letterTimerRef.current);
    };
  }, [sessionCode, revealMode, delaySeconds, revealLetterByLetter]);

  const handleClear = async () => {
    if (!actor) return;
    try {
      await actor.clearSession(sessionCode);
      prevTextRef.current = "";
      setRawText("");
      setRevealedText("");
      setDisplayLetters([]);
      setStatus("waiting");
    } catch {
      // silent
    }
  };

  const getDisplayText = () => {
    if (revealMode === "slow") {
      const letters = displayLetters.map((l) => l.char).join("");
      if (partialReveal && letters.length > 3)
        return `${letters.slice(0, 3)}...`;
      return letters;
    }
    if (partialReveal && revealedText.length > 3)
      return `${revealedText.slice(0, 3)}...`;
    return revealedText;
  };

  const displayText = getDisplayText();
  const statusLabels = {
    waiting: "Waiting...",
    receiving: "Receiving...",
    revealed: "Revealed",
  };
  const statusColors = {
    waiting: "#AEB8C6",
    receiving: "#2F8CFF",
    revealed: "#6ee7b7",
  };

  return (
    <div
      className="min-h-screen"
      style={{
        background: "linear-gradient(160deg, #0B1626 0%, #0E2138 100%)",
      }}
    >
      {panic && (
        <button
          type="button"
          className="panic-overlay flex items-center justify-center w-full border-0"
          onClick={() => setPanic(false)}
          data-ocid="performer.modal"
          aria-label="Dismiss panic screen"
        >
          <p style={{ color: "rgba(255,255,255,0.15)", fontSize: "0.75rem" }}>
            tap to resume
          </p>
        </button>
      )}

      <header
        className="flex items-center justify-between px-4 py-3 border-b"
        style={{
          borderColor: "rgba(59,70,86,0.5)",
          background: "rgba(11,22,38,0.8)",
          backdropFilter: "blur(12px)",
        }}
      >
        <div className="flex items-center gap-2">
          <span className="text-lg">🔮</span>
          <span className="font-semibold text-sm" style={{ color: "#F2F6FF" }}>
            MindSync
          </span>
          <span
            className="text-xs px-2 py-0.5 rounded-full"
            style={{
              background: "rgba(47,140,255,0.15)",
              color: "#2F8CFF",
              border: "1px solid rgba(47,140,255,0.3)",
            }}
          >
            #{sessionCode}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setPanic(true)}
          className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
          style={{
            background: "rgba(239,68,68,0.15)",
            color: "#f87171",
            border: "1px solid rgba(239,68,68,0.3)",
          }}
          data-ocid="performer.button"
        >
          🙈 Hide
        </button>
      </header>

      <div className="flex flex-col lg:flex-row gap-4 p-4 lg:p-6 max-w-6xl mx-auto">
        <aside
          className="w-full lg:w-80 flex-shrink-0 space-y-4"
          data-ocid="performer.panel"
        >
          <div
            className="rounded-xl p-4 card-highlight"
            style={{ border: "1px solid #3B4656" }}
          >
            <p
              className="text-xs font-medium uppercase tracking-wider mb-2"
              style={{ color: "#AEB8C6" }}
            >
              Live Input
            </p>
            <p
              className="text-sm min-h-[1.5rem] break-all"
              style={{
                color: rawText ? "#F2F6FF" : "rgba(174,184,198,0.4)",
                fontFamily: "monospace",
              }}
            >
              {rawText || "—"}
            </p>
          </div>

          <div
            className="rounded-xl p-4 card-highlight space-y-4"
            style={{ border: "1px solid #3B4656" }}
          >
            <p
              className="text-xs font-medium uppercase tracking-wider"
              style={{ color: "#AEB8C6" }}
            >
              Reveal Mode
            </p>
            <div
              className="flex rounded-lg overflow-hidden"
              style={{ border: "1px solid #3B4656" }}
              data-ocid="performer.toggle"
            >
              {(["instant", "slow"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setRevealMode(mode)}
                  className="flex-1 py-2 text-sm font-medium transition-all"
                  style={{
                    background: revealMode === mode ? "#2F8CFF" : "transparent",
                    color: revealMode === mode ? "#F2F6FF" : "#AEB8C6",
                  }}
                >
                  {mode === "instant" ? "⚡ Instant" : "🐢 Slow"}
                </button>
              ))}
            </div>

            {revealMode === "slow" && (
              <div className="space-y-2">
                <div
                  className="flex justify-between text-xs"
                  style={{ color: "#AEB8C6" }}
                >
                  <span>Reveal Delay</span>
                  <span style={{ color: "#2F8CFF" }}>
                    {delaySeconds.toFixed(1)}s
                  </span>
                </div>
                <Slider
                  min={0}
                  max={3}
                  step={0.1}
                  value={[delaySeconds]}
                  onValueChange={([v]) => setDelaySeconds(v)}
                  data-ocid="performer.input"
                />
                <div
                  className="flex justify-between text-xs"
                  style={{ color: "rgba(174,184,198,0.4)" }}
                >
                  <span>0s</span>
                  <span>3s</span>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between">
              <Label className="text-sm" style={{ color: "#AEB8C6" }}>
                Partial Reveal
              </Label>
              <Switch
                checked={partialReveal}
                onCheckedChange={setPartialReveal}
                data-ocid="performer.switch"
              />
            </div>
            {partialReveal && (
              <p className="text-xs" style={{ color: "rgba(174,184,198,0.6)" }}>
                Shows first 3 letters only
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Button
              variant="outline"
              className="w-full"
              style={{
                borderColor: "#3B4656",
                color: "#AEB8C6",
                background: "transparent",
              }}
              onClick={handleClear}
              data-ocid="performer.delete_button"
            >
              🗑 Clear / Reset
            </Button>
            <Button
              className="w-full"
              style={{
                background: "rgba(239,68,68,0.15)",
                color: "#f87171",
                border: "1px solid rgba(239,68,68,0.3)",
              }}
              onClick={() => setPanic(true)}
              data-ocid="performer.secondary_button"
            >
              🙈 Panic — Hide Screen
            </Button>
          </div>
        </aside>

        <main className="flex-1">
          <div
            className="reveal-card rounded-2xl overflow-hidden flex flex-col"
            style={{ minHeight: "400px" }}
            data-ocid="performer.card"
          >
            <ParticleCanvas />
            <div
              className="relative z-10 flex flex-col items-center justify-center flex-1 p-8 text-center"
              style={{ minHeight: "400px" }}
            >
              <div className="mb-6" style={{ minHeight: "6rem" }}>
                {displayText ? (
                  revealMode === "slow" ? (
                    <div
                      className="font-bold glow-text"
                      style={{
                        fontSize: "clamp(2.5rem, 8vw, 4.5rem)",
                        color: "#F2F6FF",
                        lineHeight: 1.1,
                      }}
                      data-ocid="performer.section"
                    >
                      {displayLetters.map((item) => (
                        <span
                          key={item.id}
                          className="letter-reveal"
                          style={{ animationDelay: "0ms" }}
                        >
                          {item.char}
                        </span>
                      ))}
                      {partialReveal && displayLetters.length >= 3 && (
                        <span style={{ color: "rgba(47,140,255,0.7)" }}>
                          ...
                        </span>
                      )}
                    </div>
                  ) : (
                    <div
                      key={displayText}
                      className="font-bold glow-text fade-in"
                      style={{
                        fontSize: "clamp(2.5rem, 8vw, 4.5rem)",
                        color: "#F2F6FF",
                        lineHeight: 1.1,
                      }}
                      data-ocid="performer.section"
                    >
                      {displayText}
                    </div>
                  )
                ) : (
                  <div
                    className="font-bold animate-pulse-slow"
                    style={{
                      fontSize: "clamp(2.5rem, 8vw, 4.5rem)",
                      color: "rgba(174,184,198,0.2)",
                      lineHeight: 1.1,
                    }}
                  >
                    ···
                  </div>
                )}
              </div>
              <div
                className="flex items-center gap-2 text-sm"
                style={{ color: statusColors[status] }}
                data-ocid="performer.success_state"
              >
                {status === "receiving" && (
                  <span
                    className="thinking-dot w-2 h-2 rounded-full inline-block"
                    style={{ background: "#2F8CFF" }}
                  />
                )}
                {status === "revealed" && <span>✓</span>}
                {statusLabels[status]}
              </div>
            </div>
          </div>
        </main>
      </div>

      <footer
        className="text-center py-4 text-xs"
        style={{ color: "rgba(174,184,198,0.2)" }}
      >
        © {new Date().getFullYear()}. Built with love using{" "}
        <a
          href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
          style={{ color: "rgba(47,140,255,0.4)" }}
        >
          caffeine.ai
        </a>
      </footer>
    </div>
  );
}

export default function PerformerPage() {
  const [connectedCode, setConnectedCode] = useState<string | null>(() =>
    localStorage.getItem(PERFORMER_KEY),
  );

  const handleConnect = (code: string) => {
    localStorage.setItem(PERFORMER_KEY, code);
    setConnectedCode(code);
  };

  if (!connectedCode) return <CodeEntry onConnect={handleConnect} />;
  return <Dashboard sessionCode={connectedCode} />;
}
