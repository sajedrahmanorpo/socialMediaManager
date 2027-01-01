import {
useEffect,
useMemo,
useRef,
useState,
type ChangeEvent,
type DragEvent,
type ReactNode,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
Activity,
BarChart3,
Bell,
CalendarDays,
Check,
CheckCircle2,
ChevronLeft,
ChevronRight,
Clock,
Copy,
Database,
ExternalLink,
Eye,
Film,
HardDrive,
Heart,
Home,
LayoutGrid,
Link2,
List,
LogOut,
MessageCircle,
Moon,
Play,
Plus,
RefreshCw,
Search,
Settings2,
Share2,
SkipForward,
Sparkles,
Sun,
Trash2,
TrendingUp,
Trophy,
Upload,
X,
Zap,
} from "lucide-react";
import { api, type State } from "./api";
type Post = State["posts"][number];
type PlatformRow = Post["platforms"][number];
type Platform = PlatformRow["platform"];
type Page =
  | "home"
  | "posts"
  | "calendar"
  | "analytics"
  | "best-time"
  | "logs"
  | "accounts";

const PLATFORMS: Platform[] = ["facebook", "instagram", "youtube", "tiktok"];

const META: Record<
  Platform,
  {
    name: string;
    short: string;
    color: string;
    pillBg: string;
    pillText: string;
    peakDay: string;
    peakWeekday: number | null; // 0=Sun
    peakTime: string;
    peakHour: number;
    peakMinute: number;
  }
> = {
  facebook: {
    name: "Facebook Reels",
    short: "FB",
    color: "#2563eb",
    pillBg: "#dbeafe",
    pillText: "#1d4ed8",
    peakDay: "Thu",
    peakWeekday: 4,
    peakTime: "21:00",
    peakHour: 21,
    peakMinute: 0,
  },
  instagram: {
    name: "Instagram Reels",
    short: "IG",
    color: "#db2777",
    pillBg: "#fce7f3",
    pillText: "#be185d",
    peakDay: "Fri",
    peakWeekday: 5,
    peakTime: "20:00",
    peakHour: 20,
    peakMinute: 0,
  },
  youtube: {
    name: "YouTube Shorts",
    short: "YT",
    color: "#dc2626",
    pillBg: "#fee2e2",
    pillText: "#b91c1c",
    peakDay: "Thu",
    peakWeekday: 4,
    peakTime: "19:30",
    peakHour: 19,
    peakMinute: 30,
  },
  tiktok: {
    name: "TikTok",
    short: "TT",
    color: "#374151",
    pillBg: "#e5e7eb",
    pillText: "#111827",
    peakDay: "Daily",
    peakWeekday: null,
    peakTime: "22:15",
    peakHour: 22,
    peakMinute: 15,
  },
};

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(Math.round(n));
}
function fmtFull(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}
function fmtMb(n: number): string {
  return n >= 1024 ? `${(n / 1024).toFixed(2)} GB` : `${n.toFixed(1)} MB`;
}
function fmtDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function fmtDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/* Lightweight charts (plain SVG/CSS) — keeps the page bundle small so the
   studio opens fast even on slow connections. */

function TrendChart({
  data,
}: {
  data: { date: string; Views: number; Likes: number }[];
}) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.Views, d.Likes)));
  const pts = (key: "Views" | "Likes") =>
    data
      .map((d, i) => {
        const x = data.length > 1 ? (i / (data.length - 1)) * 100 : 50;
        const y = 100 - (d[key] / max) * 92 - 2;
        return `${x.toFixed(2)},${y.toFixed(2)}`;
      })
      .join(" ");
  const area = (key: "Views" | "Likes") => `0,100 ${pts(key)} 100,100`;
  const labelEvery = Math.max(1, Math.ceil(data.length / 6));
  const labels = data.filter(
    (_, i) => i % labelEvery === 0 || i === data.length - 1,
  );
  return (
    <div>
      <div className="relative h-52">
        <span className="absolute left-0 top-0 text-[11px] font-semibold text-[var(--dim)]">
          {fmt(max)}
        </span>
        <span className="absolute bottom-0 left-0 text-[11px] font-semibold text-[var(--dim)]">
          0
        </span>
        <div className="absolute right-0 top-0 flex gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: "#2563eb" }} />
            Views
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: "#db2777" }} />
            Likes
          </span>
        </div>
        <svg
          className="absolute inset-0 h-full w-full pl-8"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label={`Views and likes trend, peak ${fmtFull(max)} in a day`}
        >
          {[25, 50, 75].map((y) => (
            <line
              key={y}
              x1="0"
              x2="100"
              y1={y}
              y2={y}
              stroke="var(--border)"
              strokeWidth="1"
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          ))}
          <polygon points={area("Views")} fill="#2563eb" fillOpacity="0.16" />
          <polygon points={area("Likes")} fill="#db2777" fillOpacity="0.12" />
          <polyline
            points={pts("Views")}
            fill="none"
            stroke="#2563eb"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            points={pts("Likes")}
            fill="none"
            stroke="#db2777"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div className="mt-1 flex justify-between pl-8 text-[11px] font-semibold text-[var(--dim)]">
        {labels.map((d, i) => (
          <span key={`${d.date}-${i}`}>{d.date}</span>
        ))}
      </div>
    </div>
  );
}

function DonutChart({
  data,
  total,
}: {
  data: { name: string; value: number; color: string }[];
  total: number;
}) {
  let acc = 0;
  const stops = data
    .map((d) => {
      const start = total ? (acc / total) * 360 : 0;
      acc += d.value;
      const end = total ? (acc / total) * 360 : 0;
      const gap = data.length > 1 ? 1.5 : 0;
      return `${d.color} ${start + gap}deg ${Math.max(start + gap, end - gap)}deg, transparent ${Math.max(start + gap, end - gap)}deg ${end}deg`;
    })
    .join(", ");
  return (
    <div className="flex h-48 items-center justify-center">
      <div
        className="relative h-40 w-40 rounded-full"
        style={{
          background: total
            ? `conic-gradient(${stops})`
            : "var(--border)",
        }}
        role="img"
        aria-label={data
          .map((d) => `${d.name} ${fmtFull(d.value)} views`)
          .join(", ")}
      >
        <div className="absolute inset-[26px] flex flex-col items-center justify-center rounded-full bg-[var(--surface)] text-center">
          <span className="text-lg font-extrabold leading-none">
            {fmt(total)}
          </span>
          <span className="mt-1 text-[11px] font-semibold text-[var(--dim)]">
            total views
          </span>
        </div>
      </div>
    </div>
  );
}

function PlatformBars({
  data,
}: {
  data: { name: string; Views: number; Likes: number; Comments: number }[];
}) {
  const max = Math.max(1, ...data.map((d) => d.Views));
  const series = [
    { key: "Views" as const, color: "#2563eb" },
    { key: "Likes" as const, color: "#db2777" },
    { key: "Comments" as const, color: "#10b981" },
  ];
  return (
    <div>
      <div className="flex h-44 items-end gap-2 sm:gap-6">
        {data.map((d) => (
          <div
            key={d.name}
            className="flex h-full flex-1 items-end justify-center gap-1"
          >
            {series.map((s) => (
              <div
                key={s.key}
                className="flex h-full w-full max-w-9 flex-col items-center justify-end"
                title={`${d.name} ${s.key}: ${fmtFull(d[s.key])}`}
              >
                <span className="mb-1 text-[10px] font-bold text-[var(--dim)]">
                  {d[s.key] ? fmt(d[s.key]) : ""}
                </span>
                <div
                  className="w-full rounded-t"
                  style={{
                    height: `${Math.max(d[s.key] ? 2 : 0, (d[s.key] / max) * 82)}%`,
                    background: s.color,
                  }}
                />
              </div>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-2 border-t border-[var(--border)] pt-1.5 sm:gap-6">
        {data.map((d) => (
          <span
            key={d.name}
            className="flex-1 text-center text-[11px] font-semibold text-[var(--dim)]"
          >
            {d.name}
          </span>
        ))}
      </div>
      <div className="mt-2 flex justify-center gap-4 text-xs font-bold">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ background: s.color }}
            />
            {s.key}
          </span>
        ))}
      </div>
    </div>
  );
}
function postTotals(post: Post) {
  // Live rows only — the same basis Dashboard and Analytics use, so the
  // numbers agree on every page.
  return post.platforms.reduce(
    (acc, r) =>
      r.status !== "live"
        ? acc
        : {
            views: acc.views + r.views,
            likes: acc.likes + r.likes,
            comments: acc.comments + r.comments,
            shares: acc.shares + r.shares,
            live: acc.live + 1,
          },
    { views: 0, likes: 0, comments: 0, shares: 0, live: 0 },
  );
}
function engRate(views: number, likes: number, comments: number, shares = 0) {
  if (views === 0) return "0%";
  return `${(((likes + comments + shares) / views) * 100).toFixed(2)}%`;
}
function nextPeakDate(platform: Platform): Date {
  const meta = META[platform];
  const d = new Date();
  d.setHours(meta.peakHour, meta.peakMinute, 0, 0);
  if (meta.peakWeekday === null) {
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    return d;
  }
  let add = (meta.peakWeekday - d.getDay() + 7) % 7;
  if (add === 0 && d.getTime() <= Date.now()) add = 7;
  d.setDate(d.getDate() + add);
  return d;
}
function dateInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function timeInputValue(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function PlatformPill({ platform }: { platform: Platform }) {
  const meta = META[platform];
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap"
      style={{ background: meta.pillBg, color: meta.pillText }}
    >
      <span
        className="inline-flex h-4 w-4 items-center justify-center rounded-full text-[8px] font-extrabold text-white"
        style={{ background: meta.color }}
      >
        {meta.short}
      </span>
      {meta.name}
    </span>
  );
}

function Thumb({
  post,
  className = "h-16 w-12",
}: {
  post: Post;
  className?: string;
}) {
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-[10px] ${className}`}
      style={{
        background: `linear-gradient(150deg, hsl(${post.hue} 70% 74%), hsl(${(post.hue + 50) % 360} 65% 52%))`,
      }}
      aria-hidden="true"
    >
      <Film className="absolute inset-0 m-auto h-5 w-5 text-white/85" />
      <span className="absolute right-1 bottom-1 rounded bg-black/70 px-1 py-px text-[10px] font-bold text-white">
        {fmtDuration(post.durationSec)}
      </span>
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  icon: ReactNode;
}) {
  return (
    <div className="card">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm text-[var(--dim)]">{label}</p>
        <span className="text-[var(--accent)]">{icon}</span>
      </div>
      <p className="mt-2 text-[28px] leading-8 font-extrabold tracking-tight">
        {value}
      </p>
      <p className="mt-1 text-[13px] text-[var(--dim)]">{sub}</p>
    </div>
  );
}

function PageHead({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[26px] leading-8 font-extrabold tracking-tight sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-[var(--dim)]">{subtitle}</p>
      </div>
      {children && (
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      )}
    </div>
  );
}

function Modal({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-[var(--surface)] p-5 pb-safe sm:rounded-2xl ${
          wide ? "sm:max-w-2xl" : "sm:max-w-lg"
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold">{title}</h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="btn-ghost !min-h-9 !p-2"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative h-6 !min-h-6 w-11 shrink-0 rounded-full transition-colors ${
        checked ? "bg-[var(--accent)]" : "bg-[var(--border)]"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

function ProgressBar({ value, tone }: { value: number; tone: string }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
      <div
        className="h-full rounded-full transition-all duration-150"
        style={{ width: `${Math.min(100, value)}%`, background: tone }}
      />
    </div>
  );
}

type UploadPrefill = { date?: string; time?: string; mode?: "publish" | "schedule" };

function UploadModal({
  accounts,
  prefill,
  onClose,
  notify,
  goPosts,
}: {
  accounts: State["accounts"];
  prefill: UploadPrefill;
  onClose: () => void;
  notify: (msg: string) => void;
  goPosts: () => void;
}) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<{
    name: string;
    sizeMb: number;
    duration: number;
    previewUrl: string | null;
  } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [title, setTitle] = useState("");
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [selected, setSelected] = useState<Record<Platform, boolean>>({
    facebook: true,
    instagram: true,
    youtube: true,
    tiktok: true,
  });
  const [skip, setSkip] = useState<Record<Platform, boolean>>({
    facebook: false,
    instagram: false,
    youtube: false,
    tiktok: false,
  });
  const [mode, setMode] = useState<"publish" | "schedule" | "draft">(
    prefill.mode ?? "publish",
  );
  const [date, setDate] = useState(prefill.date ?? dateInputValue(new Date(Date.now() + 86400000)));
  const [time, setTime] = useState(prefill.time ?? "21:00");
  const [autoCompress, setAutoCompress] = useState(true);
  const [autoDelete, setAutoDelete] = useState(true);
  const [error, setError] = useState("");
  const [phase, setPhase] = useState<"form" | "progress" | "done">("form");
  const [progress, setProgress] = useState<Record<Platform, number>>({
    facebook: 0,
    instagram: 0,
    youtube: 0,
    tiktok: 0,
  });
  const [results, setResults] = useState<
    { platform: Platform; status: string }[]
  >([]);

  useEffect(
    () => () => {
      if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl);
    },
    // Only on unmount; replacement revokes in pickFile.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const connected = (p: Platform) =>
    accounts.find((a) => a.platform === p)?.connected ?? false;
  const chosen = PLATFORMS.filter((p) => selected[p]);
  const sizeMb = file?.sizeMb ?? 48.6;
  const compressedMb = autoCompress
    ? Math.round(sizeMb * 0.62 * 10) / 10
    : sizeMb;

  const create = useMutation({
    mutationFn: () =>
      api.createPost({
        title: title.trim(),
        caption,
        hashtags,
        fileName: file?.name ?? "sample-reel.mp4",
        fileSizeMb: sizeMb,
        durationSec: file?.duration ?? 37,
        mode,
        scheduledAt:
          mode === "schedule" ? new Date(`${date}T${time}:00`).toISOString() : null,
        autoCompress,
        autoDelete,
        platforms: chosen.map((p) => ({ platform: p, skip: skip[p] })),
      }),
    onSuccess: (res) => {
      setResults(res.results);
      setPhase("done");
      queryClient.invalidateQueries({ queryKey: ["state"] });
    },
    onError: (e) => {
      setPhase("form");
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    },
  });

  useEffect(() => {
    if (phase !== "progress") return;
    const timer = setInterval(() => {
      setProgress((prev) => {
        const next = { ...prev };
        for (const p of chosen) {
          if (skip[p]) next[p] = 100;
          else if (!connected(p) && mode === "publish")
            next[p] = Math.min(72, prev[p] + 6 + Math.random() * 9);
          else next[p] = Math.min(100, prev[p] + 5 + Math.random() * 11);
        }
        return chosen.every((p) => next[p] === prev[p]) ? prev : next;
      });
    }, 110);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const createStarted = useRef(false);
  useEffect(() => {
    if (phase !== "progress" || createStarted.current) return;
    const done = chosen.every(
      (p) =>
        progress[p] >= 100 ||
        (mode === "publish" && !connected(p) && !skip[p] && progress[p] >= 72),
    );
    if (done) {
      createStarted.current = true;
      create.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress, phase]);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    setError("");
    if (f.type && !f.type.startsWith("video/")) {
      setError("That is not a video file — pick an MP4 or MOV clip.");
      return;
    }
    if (f.size > 4096 * 1024 * 1024) {
      setError("That file is over 4 GB — trim or compress it first.");
      return;
    }
    if (file?.previewUrl) URL.revokeObjectURL(file.previewUrl);
    const url = URL.createObjectURL(f);
    const video = document.createElement("video");
    video.preload = "metadata";
    video.onloadedmetadata = () => {
      setFile({
        name: f.name,
        sizeMb: Math.round((f.size / (1024 * 1024)) * 10) / 10,
        duration: Math.round(video.duration) || 37,
        previewUrl: url,
      });
    };
    video.onerror = () =>
      setFile({
        name: f.name,
        sizeMb: Math.round((f.size / (1024 * 1024)) * 10) / 10,
        duration: 37,
        previewUrl: url,
      });
    video.src = url;
    if (!title.trim())
      setTitle(
        f.name
          .replace(/\.[^.]+$/, "")
          .replace(/[-_]+/g, " ")
          .slice(0, 160),
      );
  };

  const start = () => {
    setError("");
    if (!title.trim()) {
      setError("Give the video a title first.");
      return;
    }
    if (chosen.length === 0) {
      setError("Select at least one platform.");
      return;
    }
    if (mode !== "draft" && chosen.every((p) => skip[p])) {
      setError(
        "Every selected platform is skipped — unskip at least one, or save as a draft.",
      );
      return;
    }
    if (sizeMb > 4096) {
      setError("That file is over 4 GB — trim or compress it first.");
      return;
    }
    if ((file?.duration ?? 37) > 3600) {
      setError("That clip is over an hour — Reels & Shorts need a shorter cut.");
      return;
    }
    if (mode === "schedule") {
      const when = new Date(`${date}T${time}:00`);
      if (Number.isNaN(when.getTime())) {
        setError("Pick a valid date and time.");
        return;
      }
      if (when.getTime() <= Date.now()) {
        setError("Schedule time must be in the future.");
        return;
      }
      if (when.getTime() > Date.now() + 31 * 86400000) {
        setError("You can schedule up to 1 month ahead.");
        return;
      }
    }
    setResults([]);
    createStarted.current = false;
    setProgress({ facebook: 0, instagram: 0, youtube: 0, tiktok: 0 });
    setPhase("progress");
  };

  const statusLabel = (p: Platform, value: number) => {
    if (skip[p]) return "Skipped — post later";
    if (mode === "schedule") return value >= 100 ? "Scheduled" : "Saving schedule…";
    if (mode === "draft") return value >= 100 ? "Draft saved" : "Saving draft…";
    if (!connected(p) && value >= 72) return "Failed — account disconnected";
    if (value >= 100) return "Published";
    return "Uploading…";
  };

  return (
    <Modal
      title="Upload New Video"
      onClose={() => {
        if (phase !== "progress") onClose();
      }}
      wide
    >
      {phase === "form" && (
        <div className="space-y-4">
          <div
            role="button"
            tabIndex={0}
            aria-label="Choose a video file"
            onClick={() => fileRef.current?.click()}
            onKeyDown={(e) => e.key === "Enter" && fileRef.current?.click()}
            onDragOver={(e: DragEvent) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e: DragEvent) => {
              e.preventDefault();
              setDragging(false);
              pickFile(e.dataTransfer.files[0]);
            }}
            className={`cursor-pointer rounded-[14px] border-2 border-dashed p-5 text-center ${
              dragging
                ? "border-[var(--accent)] bg-[var(--surface-2)]"
                : "border-[var(--border)] bg-[var(--surface-2)]"
            }`}
          >
            {file?.previewUrl ? (
              <video
                src={file.previewUrl}
                controls
                className="mx-auto max-h-44 rounded-[10px]"
                aria-label="Video preview"
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <Upload className="mx-auto h-8 w-8 text-[var(--accent)]" />
            )}
            <p className="mt-2 text-sm font-bold">
              {file
                ? `${file.name} • ${fmtMb(file.sizeMb)} • ${fmtDuration(file.duration)}`
                : "Drag & drop your Reel / Short here, or tap to choose"}
            </p>
            <p className="text-xs text-[var(--dim)]">
              MP4 / MOV, vertical 9:16 works best on all 4 platforms
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="video/*"
              aria-label="Video file"
              className="hidden"
              onChange={(e: ChangeEvent<HTMLInputElement>) =>
                pickFile(e.target.files?.[0])
              }
            />
          </div>
          {!file && (
            <button
              type="button"
              className="btn-ghost w-full"
              onClick={() => {
                setFile({
                  name: "sample-reel.mp4",
                  sizeMb: 48.6,
                  duration: 37,
                  previewUrl: null,
                });
                if (!title.trim()) setTitle("My new reel");
              }}
            >
              <Play className="h-4 w-4" /> Use a sample clip (48.6 MB • 0:37)
            </button>
          )}

          <div>
            <label htmlFor="up-title" className="mb-1 block text-sm font-bold">
              Title
            </label>
            <input
              maxLength={160}
              id="up-title"
              className="input"
              placeholder="e.g. Jetpack Compose tips in 30 seconds"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="up-caption" className="mb-1 block text-sm font-bold">
              Caption
            </label>
            <textarea
              maxLength={600}
              id="up-caption"
              className="input"
              rows={2}
              placeholder="Write a caption for all platforms…"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="up-tags" className="mb-1 block text-sm font-bold">
              Hashtags
            </label>
            <input
              maxLength={300}
              id="up-tags"
              className="input"
              placeholder="#AndroidDev #Kotlin #Reels"
              value={hashtags}
              onChange={(e) => setHashtags(e.target.value)}
            />
          </div>

          <div>
            <p className="mb-2 text-sm font-bold">Post to platforms</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {PLATFORMS.map((p) => (
                <div
                  key={p}
                  className={`rounded-[12px] border p-3 ${
                    selected[p]
                      ? "border-[var(--accent)] bg-[var(--surface-2)]"
                      : "border-[var(--border)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <PlatformPill platform={p} />
                    <Toggle
                      label={`Post to ${META[p].name}`}
                      checked={selected[p]}
                      onChange={(v) =>
                        setSelected((s) => ({ ...s, [p]: v }))
                      }
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--dim)]">
                    {connected(p) ? "Connected" : "Disconnected — will fail, retry later"}
                  </p>
                  {selected[p] && (
                    <label className="mt-2 flex min-h-9 cursor-pointer items-center gap-2 text-[13px] font-semibold">
                      <input
                        type="checkbox"
                        aria-label={`Skip ${META[p].name} now, post later`}
                        className="h-4 w-4 accent-[#c2410c]"
                        checked={skip[p]}
                        onChange={(e) =>
                          setSkip((s) => ({ ...s, [p]: e.target.checked }))
                        }
                      />
                      Skip now, post later
                    </label>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-bold">When</p>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Publish timing">
              {(
                [
                  ["publish", "Publish now"],
                  ["schedule", "Schedule"],
                  ["draft", "Save draft"],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={mode === value}
                  className={`chip ${mode === value ? "chip-active" : ""}`}
                  onClick={() => setMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            {mode === "schedule" && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="up-date" className="mb-1 block text-[13px] font-bold">
                    Date (up to 1 month ahead)
                  </label>
                  <input
                    id="up-date"
                    type="date"
                    className="input"
                    value={date}
                    min={dateInputValue(new Date())}
                    max={dateInputValue(new Date(Date.now() + 31 * 86400000))}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="up-time" className="mb-1 block text-[13px] font-bold">
                    Time
                  </label>
                  <input
                    id="up-time"
                    type="time"
                    className="input"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold">Auto compression</p>
                <p className="text-xs text-[var(--dim)]">
                  {fmtMb(sizeMb)} → {fmtMb(compressedMb)} • quality kept at 1080p
                </p>
              </div>
              <Toggle
                label="Auto compression"
                checked={autoCompress}
                onChange={setAutoCompress}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold">Auto-delete cloud file after publish</p>
                <p className="text-xs text-[var(--dim)]">
                  Frees {fmtMb(compressedMb)} of storage once every platform is live
                </p>
              </div>
              <Toggle
                label="Auto-delete cloud file after publish"
                checked={autoDelete}
                onChange={setAutoDelete}
              />
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-[10px] bg-red-50 p-3 text-sm font-semibold text-red-700">
              {error}
            </p>
          )}
          <button type="button" className="btn-primary w-full !py-3" onClick={start}>
            {mode === "publish"
              ? `Publish to ${chosen.filter((p) => !skip[p]).length} platform(s) now`
              : mode === "schedule"
                ? "Schedule post"
                : "Save draft"}
          </button>
        </div>
      )}

      {phase === "progress" && (
        <div className="space-y-4">
          <p className="text-sm text-[var(--dim)]">
            {mode === "publish"
              ? "Publishing to every selected platform at once…"
              : mode === "schedule"
                ? "Saving your schedule…"
                : "Saving your draft…"}
          </p>
          {chosen.map((p) => (
            <div key={p}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <PlatformPill platform={p} />
                <span className="text-sm font-extrabold">
                  {skip[p] ? "Skipped" : `${Math.floor(progress[p])}%`}
                </span>
              </div>
              <ProgressBar
                value={progress[p]}
                tone={
                  skip[p]
                    ? "#d97706"
                    : mode === "publish" && !connected(p) && progress[p] >= 72
                      ? "#dc2626"
                      : META[p].color
                }
              />
              <p className="mt-1 text-xs font-semibold text-[var(--dim)]">
                {statusLabel(p, progress[p])}
              </p>
            </div>
          ))}
        </div>
      )}

      {phase === "done" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            <p className="font-extrabold">
              {mode === "publish"
                ? "Done — here is where your video landed"
                : mode === "schedule"
                  ? "Scheduled successfully"
                  : "Draft saved"}
            </p>
          </div>
          {results.map((r) => (
            <div
              key={r.platform}
              className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] p-3"
            >
              <PlatformPill platform={r.platform} />
              <span
                className={`text-sm font-extrabold ${
                  r.status === "live"
                    ? "text-emerald-600"
                    : r.status === "failed"
                      ? "text-red-600"
                      : "text-amber-600"
                }`}
              >
                {r.status === "live"
                  ? "Published ✓"
                  : r.status === "failed"
                    ? "Failed — Retry in Posts"
                    : r.status === "skipped"
                      ? "Skipped — post later"
                      : r.status === "scheduled"
                        ? "Scheduled"
                        : "Draft"}
              </span>
            </div>
          ))}
          {mode === "publish" && autoDelete && (
            <p className="text-sm text-[var(--dim)]">
              Cloud file auto-deletes once every selected platform is live — watch
              “Auto-Deleted Saved” on the dashboard.
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-primary flex-1"
              onClick={() => {
                onClose();
                goPosts();
                notify("Post saved — find it in Posts.");
              }}
            >
              View in Posts
            </button>
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>
              Done
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

type PageProps = {
  state: State;
  notify: (msg: string) => void;
  go: (page: Page) => void;
  openUpload: (prefill?: UploadPrefill) => void;
};

function useRefresh(notify: (msg: string) => void) {
  const queryClient = useQueryClient();
  const [spinning, setSpinning] = useState(false);
  const refresh = async () => {
    setSpinning(true);
    await queryClient.refetchQueries({ queryKey: ["state"] });
    setSpinning(false);
    notify("Refreshed — showing the latest studio data.");
  };
  return { refresh, spinning };
}

function useSync(notify: (msg: string) => void) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.syncViews({}),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      notify(`Live metrics synced — +${fmtFull(res.addedViews)} new views.`);
    },
    onError: () => notify("Sync failed. Try again in a moment."),
  });
}

function platformAgg(state: State, platform: Platform) {
  const rows = state.posts.flatMap((p) =>
    p.platforms.filter((r) => r.platform === platform),
  );
  const liveRows = rows.filter((r) => r.status === "live");
  return {
    scheduled: rows.filter((r) => r.status === "scheduled").length,
    live: liveRows.length,
    views: liveRows.reduce((s, r) => s + r.views, 0),
    likes: liveRows.reduce((s, r) => s + r.likes, 0),
    comments: liveRows.reduce((s, r) => s + r.comments, 0),
    shares: liveRows.reduce((s, r) => s + r.shares, 0),
    avgViews: liveRows.length
      ? Math.round(liveRows.reduce((s, r) => s + r.views, 0) / liveRows.length)
      : 0,
  };
}

function Dashboard({ state, notify, go, openUpload }: PageProps) {
  const { refresh, spinning } = useRefresh(notify);
  const liveRows = state.posts.flatMap((p) =>
    p.platforms.filter((r) => r.status === "live"),
  );
  const totalViews = liveRows.reduce((s, r) => s + r.views, 0);
  const connectedCount = state.accounts.filter((a) => a.connected).length;
  const activeStorage = state.posts
    .filter((p) => !p.cleaned)
    .reduce((s, p) => s + p.compressedMb, 0);
  const recent = state.posts.filter((p) => p.status === "published").slice(0, 4);

  return (
    <div>
      <PageHead
        title="Dashboard"
        subtitle="Publish Reels & Shorts to all 4 platforms and track peak view times"
      >
        <button type="button" className="btn-ghost" onClick={refresh}>
          <RefreshCw className={`h-4 w-4 ${spinning ? "spin" : ""}`} /> Refresh
        </button>
        <button type="button" className="btn-ghost" onClick={() => go("analytics")}>
          <BarChart3 className="h-4 w-4" /> Content Analysis
        </button>
        <button type="button" className="btn-primary" onClick={() => openUpload()}>
          <Plus className="h-4 w-4" /> Upload New Video
        </button>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Total Views (4 Platforms)"
          value={fmt(totalViews)}
          sub={`${liveRows.length} published clips`}
          icon={<Play className="h-4 w-4" />}
        />
        <StatCard
          label="Connected Accounts"
          value={`${connectedCount} / 4`}
          sub="FB • IG • YouTube • TikTok"
          icon={<Link2 className="h-4 w-4" />}
        />
        <StatCard
          label="Active Storage"
          value={fmtMb(activeStorage)}
          sub="Free Tier: 10 GB"
          icon={<HardDrive className="h-4 w-4" />}
        />
        <StatCard
          label="Auto-Deleted Saved"
          value={fmtMb(state.autoDeletedMb)}
          sub="Auto-freed after publish"
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      <section className="card mt-4" aria-label="Peak view windows">
        <h2 className="flex items-center gap-2 font-extrabold">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" />
          Peak View Windows by Platform
        </h2>
        <div className="mt-3 grid grid-cols-2 gap-3 xl:grid-cols-4">
          {PLATFORMS.map((p) => {
            const agg = platformAgg(state, p);
            return (
              <div
                key={p}
                className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-3.5"
              >
                <PlatformPill platform={p} />
                <p className="mt-2.5 text-lg font-extrabold">
                  {META[p].peakDay} • {META[p].peakTime}
                </p>
                <p className="text-[13px] text-[var(--dim)]">
                  Avg Views: <strong className="text-[var(--text)]">{fmt(agg.avgViews)}</strong>
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mt-6 mb-3 flex items-center justify-between">
        <h2 className="text-xl font-extrabold">Recent Videos</h2>
        <button
          type="button"
          className="min-h-9 text-sm font-bold text-[var(--accent)]"
          onClick={() => go("posts")}
        >
          View All →
        </button>
      </div>
      <div className="space-y-3">
        {recent.map((post) => (
          <article key={post.id} className="card">
            <div className="flex gap-3.5">
              <Thumb post={post} className="h-20 w-14" />
              <div className="min-w-0 flex-1">
                <h3 className="font-extrabold break-words">{post.title}</h3>
                <p className="mt-0.5 line-clamp-2 text-sm text-[var(--dim)]">
                  {post.caption || post.fileName}
                </p>
                <p className="mt-1 text-xs text-[var(--dim)]">
                  {post.status === "scheduled" && post.scheduledAt
                    ? `Scheduled • ${fmtDateTime(post.scheduledAt)}`
                    : fmtDateTime(post.createdAt)}
                  {post.cleaned && (
                    <span className="ml-2 font-bold text-emerald-600">
                      ✓ Cleaned
                    </span>
                  )}
                </p>
              </div>
            </div>
            <div className="mt-3.5 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              {post.platforms.map((row) => (
                <div
                  key={row.platform}
                  className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <PlatformPill platform={row.platform} />
                    <p className="mt-1.5 flex items-center gap-2.5 text-xs font-semibold text-[var(--dim)]">
                      {row.status === "live" ? (
                        <>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" /> {fmt(row.views)}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3.5 w-3.5" /> {fmt(row.likes)}
                          </span>
                        </>
                      ) : (
                        <span className="capitalize">{row.status}</span>
                      )}
                    </p>
                  </div>
                  {row.status === "live" && (
                    <button
                      type="button"
                      className="btn-ghost !min-h-9 shrink-0 !px-2.5 !py-1.5 !text-xs"
                      aria-label={`Open live ${META[row.platform].name} post`}
                      onClick={() =>
                        notify(
                          `Demo project — “${post.title}” is not really posted on ${META[row.platform].name}.`,
                        )
                      }
                    >
                      Live <ExternalLink className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </article>
        ))}
        {recent.length === 0 && (
          <div className="card text-center text-sm text-[var(--dim)]">
            No videos yet. Upload your first Reel to see it here.
          </div>
        )}
      </div>
    </div>
  );
}

function PlatformStatusChip({
  row,
  onRetry,
  onSkip,
  notify,
}: {
  row: PlatformRow;
  onRetry: (row: PlatformRow) => void;
  onSkip: (row: PlatformRow) => void;
  notify: (msg: string) => void;
}) {
  const meta = META[row.platform];
  if (row.status === "live") {
    return (
      <button
        type="button"
        aria-label={`${meta.name} live — open demo link`}
        className="inline-flex min-h-8 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold"
        style={{ background: "#dcfce7", color: "#15803d" }}
        onClick={() =>
          notify(`Demo project — this ${meta.name} link is a placeholder.`)
        }
      >
        {meta.short} <ExternalLink className="h-3 w-3" />
      </button>
    );
  }
  if (row.status === "failed") {
    return (
      <span className="inline-flex items-center gap-1">
        <button
          type="button"
          aria-label={`Retry ${meta.name}`}
          className="inline-flex min-h-8 items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-xs font-bold text-red-700"
          onClick={() => onRetry(row)}
        >
          {meta.short} Retry
        </button>
        <button
          type="button"
          aria-label={`Skip ${meta.name} for now`}
          className="inline-flex min-h-8 items-center rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700"
          onClick={() => onSkip(row)}
        >
          Skip
        </button>
      </span>
    );
  }
  if (row.status === "skipped") {
    return (
      <button
        type="button"
        aria-label={`Post to ${meta.name} now`}
        className="inline-flex min-h-8 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800"
        onClick={() => onRetry(row)}
      >
        {meta.short} Skipped · Post
      </button>
    );
  }
  if (row.status === "scheduled") {
    return (
      <span className="inline-flex items-center gap-1">
        <span
          className="inline-flex min-h-8 items-center rounded-full px-2.5 py-1 text-xs font-bold"
          style={{ background: meta.pillBg, color: meta.pillText }}
        >
          {meta.short} Scheduled
        </span>
        <button
          type="button"
          aria-label={`Skip ${meta.name} for now`}
          className="inline-flex min-h-8 items-center rounded-full bg-amber-50 px-2 py-1 text-xs font-bold text-amber-700"
          onClick={() => onSkip(row)}
        >
          Skip
        </button>
      </span>
    );
  }
  return (
    <span className="inline-flex min-h-8 items-center rounded-full bg-[var(--surface-2)] px-2.5 py-1 text-xs font-bold text-[var(--dim)]">
      {meta.short} Draft
    </span>
  );
}

function Posts({ state, notify, go, openUpload }: PageProps) {
  const queryClient = useQueryClient();
  const { refresh, spinning } = useRefresh(notify);
  const sync = useSync(notify);
  const [tab, setTab] = useState<"all" | "published" | "scheduled" | "drafts" | "issues">("all");
  const [sort, setSort] = useState<"newest" | "views" | "likes" | "comments">("newest");
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"list" | "grid">("list");
  const [editing, setEditing] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState<Post | null>(null);
  const [retryTarget, setRetryTarget] = useState<{
    post: Post;
    row: PlatformRow;
  } | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["state"] });

  const skipMut = useMutation({
    mutationFn: (args: { postId: number; platform: Platform }) =>
      api.skipPlatform(args),
    onSuccess: () => {
      invalidate();
      notify("Skipped — you can post it later from here.");
    },
    onError: (e) =>
      notify(e instanceof Error ? e.message : "Could not skip that platform."),
  });
  const publishMut = useMutation({
    mutationFn: (id: number) => api.publishNow({ id }),
    onSuccess: () => {
      invalidate();
      notify("Published to the selected platforms.");
    },
    onError: (e) =>
      notify(e instanceof Error ? e.message : "Publish failed. Try again."),
  });
  const deleteMut = useMutation({
    mutationFn: (id: number) => api.deletePost({ id }),
    onSuccess: () => {
      invalidate();
      setDeleting(null);
      notify("Post deleted.");
    },
    onError: () => notify("Delete failed. Try again."),
  });

  const counts = {
    all: state.posts.length,
    published: state.posts.filter((p) => p.status === "published").length,
    scheduled: state.posts.filter((p) => p.status === "scheduled").length,
    drafts: state.posts.filter((p) => p.status === "draft").length,
    issues: state.posts.filter((p) =>
      p.platforms.some((r) => r.status === "skipped" || r.status === "failed"),
    ).length,
  };

  const visible = useMemo(() => {
    let list = state.posts.slice();
    if (tab === "published") list = list.filter((p) => p.status === "published");
    if (tab === "scheduled") list = list.filter((p) => p.status === "scheduled");
    if (tab === "drafts") list = list.filter((p) => p.status === "draft");
    if (tab === "issues")
      list = list.filter((p) =>
        p.platforms.some((r) => r.status === "skipped" || r.status === "failed"),
      );
    if (platformFilter !== "all")
      list = list.filter((p) =>
        p.platforms.some((r) => r.platform === platformFilter),
      );
    const q = search.trim().toLowerCase();
    if (q)
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.caption.toLowerCase().includes(q) ||
          p.hashtags.toLowerCase().includes(q),
      );
    if (sort === "views")
      list.sort((a, b) => postTotals(b).views - postTotals(a).views);
    else if (sort === "likes")
      list.sort((a, b) => postTotals(b).likes - postTotals(a).likes);
    else if (sort === "comments")
      list.sort((a, b) => postTotals(b).comments - postTotals(a).comments);
    else
      list.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
    return list;
  }, [state.posts, tab, sort, platformFilter, search]);

  const tabs = [
    ["all", "Posts", counts.all],
    ["published", "Published", counts.published],
    ["scheduled", "Scheduled", counts.scheduled],
    ["drafts", "Drafts", counts.drafts],
    ["issues", "Skipped / Failed", counts.issues],
  ] as const;

  const renderPost = (post: Post) => {
    const totals = postTotals(post);
    return (
      <article key={post.id} className="card">
        <div className="flex gap-3.5">
          <Thumb post={post} className="h-[72px] w-[54px]" />
          <div className="min-w-0 flex-1">
            <h3 className="font-extrabold break-words">{post.title}</h3>
            <p className="mt-0.5 text-[13px] text-[var(--dim)]">
              {post.status === "scheduled" && post.scheduledAt
                ? `Scheduled • ${fmtDateTime(post.scheduledAt)}`
                : fmtDateTime(post.createdAt)}
              {post.cleaned && (
                <span className="ml-2 font-bold text-emerald-600">✓ Cleaned</span>
              )}
              {post.status === "draft" && (
                <span className="ml-2 font-bold text-amber-600">Draft</span>
              )}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {post.platforms.map((row) => (
                <PlatformStatusChip
                  key={row.platform}
                  row={row}
                  notify={notify}
                  onRetry={(r) => setRetryTarget({ post, row: r })}
                  onSkip={(r) =>
                    skipMut.mutate({ postId: post.id, platform: r.platform })
                  }
                />
              ))}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1 text-[13px] font-bold">
            <span className="inline-flex items-center gap-1">
              <Eye className="h-4 w-4 text-[var(--dim)]" /> {fmt(totals.views)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="h-4 w-4 text-[var(--dim)]" /> {fmt(totals.likes)}
            </span>
            <span className="inline-flex items-center gap-1">
              <MessageCircle className="h-4 w-4 text-[var(--dim)]" />{" "}
              {fmt(totals.comments)}
            </span>
            <span className="text-[11px] font-semibold text-[var(--dim)]">
              {totals.live} live link{totals.live === 1 ? "" : "s"}
            </span>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
          {(post.status === "scheduled" || post.status === "draft") && (
            <button
              type="button"
              className="btn-primary !min-h-9 !px-3 !py-1.5 !text-[13px]"
              disabled={publishMut.isPending}
              onClick={() => publishMut.mutate(post.id)}
            >
              <Zap className="h-3.5 w-3.5" /> Publish now
            </button>
          )}
          <button
            type="button"
            className="btn-ghost !min-h-9 !px-3 !py-1.5 !text-[13px]"
            aria-label={`Edit ${post.title}`}
            onClick={() => setEditing(post)}
          >
            <Settings2 className="h-3.5 w-3.5" /> Edit
          </button>
          <button
            type="button"
            className="btn-ghost !min-h-9 !px-3 !py-1.5 !text-[13px]"
            aria-label={`Analytics for ${post.title}`}
            onClick={() => go("analytics")}
          >
            <BarChart3 className="h-3.5 w-3.5" /> Analytics
          </button>
          <button
            type="button"
            className="btn-ghost !min-h-9 !px-3 !py-1.5 !text-[13px] !text-red-600"
            aria-label={`Delete ${post.title}`}
            onClick={() => setDeleting(post)}
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
          <span className="ml-auto text-xs text-[var(--dim)]">
            {fmtMb(post.fileSizeMb)} → {fmtMb(post.compressedMb)}
          </span>
        </div>
      </article>
    );
  };

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1" role="tablist" aria-label="Post filters">
          {tabs.map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
              className={`min-h-9 border-b-2 px-0.5 text-[15px] ${
                tab === value
                  ? "border-[var(--text)] font-extrabold"
                  : "border-transparent font-semibold text-[var(--dim)]"
              }`}
            >
              {label}{" "}
              <span className="text-[13px] font-bold text-[var(--dim)]">{count}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost" onClick={refresh}>
            <RefreshCw className={`h-4 w-4 ${spinning ? "spin" : ""}`} /> Refresh
          </button>
          <button
            type="button"
            className="btn-ghost"
            disabled={sync.isPending}
            onClick={() => sync.mutate()}
          >
            <RefreshCw className={`h-4 w-4 ${sync.isPending ? "spin" : ""}`} /> Sync Views
          </button>
          <div className="flex overflow-hidden rounded-[10px] border border-[var(--border)]">
            <button
              type="button"
              aria-label="List view"
              aria-pressed={view === "list"}
              className={`!min-h-9 px-2.5 ${view === "list" ? "bg-[var(--peach)]" : "bg-[var(--surface)]"}`}
              onClick={() => setView("list")}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              className={`!min-h-9 px-2.5 ${view === "grid" ? "bg-[var(--peach)]" : "bg-[var(--surface)]"}`}
              onClick={() => setView("grid")}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
          <button type="button" className="btn-primary" onClick={() => openUpload()}>
            <Plus className="h-4 w-4" /> Upload
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {(
          [
            ["newest", "Newest"],
            ["views", "Views"],
            ["likes", "Likes"],
            ["comments", "Comments"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={sort === value}
            className={`chip ${sort === value ? "chip-active" : ""}`}
            onClick={() => setSort(value)}
          >
            {label}
          </button>
        ))}
        <label className="sr-only" htmlFor="posts-platform">
          Platform filter
        </label>
        <select
          id="posts-platform"
          className="input !w-auto"
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value as "all" | Platform)}
        >
          <option value="all">Platform: All</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {META[p].name}
            </option>
          ))}
        </select>
        <div className="relative min-w-52 flex-1 sm:max-w-xs sm:ml-auto">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
          <input
            className="input !pl-9"
            placeholder="Search for post title or caption…"
            aria-label="Search posts"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="card py-10 text-center">
          <Film className="mx-auto h-8 w-8 text-[var(--dim)]" />
          <p className="mt-2 font-bold">No posts match this view</p>
          <p className="text-sm text-[var(--dim)]">
            Try another tab or search, or upload a new video.
          </p>
          <button
            type="button"
            className="btn-primary mt-4"
            onClick={() => openUpload()}
          >
            <Plus className="h-4 w-4" /> Upload
          </button>
        </div>
      ) : view === "list" ? (
        <div className="space-y-3">{visible.map(renderPost)}</div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">{visible.map(renderPost)}</div>
      )}

      {editing && (
        <EditPostModal
          post={editing}
          onClose={() => setEditing(null)}
          notify={notify}
        />
      )}
      {deleting && (
        <Modal title="Delete this post?" onClose={() => setDeleting(null)}>
          <p className="text-sm text-[var(--dim)]">
            “{deleting.title}” and its platform stats will be removed from the
            studio. This cannot be undone.
          </p>
          <div className="mt-5 flex gap-2">
            <button
              type="button"
              className="btn-ghost flex-1"
              onClick={() => setDeleting(null)}
            >
              Keep it
            </button>
            <button
              type="button"
              className="btn-primary flex-1 !border-red-600 !bg-red-600"
              disabled={deleteMut.isPending}
              onClick={() => deleteMut.mutate(deleting.id)}
            >
              Delete post
            </button>
          </div>
        </Modal>
      )}
      {retryTarget && (
        <RetryModal
          post={retryTarget.post}
          row={retryTarget.row}
          onClose={() => setRetryTarget(null)}
          notify={notify}
          goAccounts={() => {
            setRetryTarget(null);
            go("accounts");
          }}
        />
      )}
    </div>
  );
}

function EditPostModal({
  post,
  onClose,
  notify,
}: {
  post: Post;
  onClose: () => void;
  notify: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(post.title);
  const [caption, setCaption] = useState(post.caption);
  const [hashtags, setHashtags] = useState(post.hashtags);
  const [date, setDate] = useState(
    post.scheduledAt ? dateInputValue(new Date(post.scheduledAt)) : "",
  );
  const [time, setTime] = useState(
    post.scheduledAt ? timeInputValue(new Date(post.scheduledAt)) : "21:00",
  );
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () =>
      api.updatePost({
        id: post.id,
        title: title.trim(),
        caption,
        hashtags,
        scheduledAt:
          post.status === "scheduled" && date
            ? new Date(`${date}T${time}:00`).toISOString()
            : null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      notify("Post updated.");
      onClose();
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Could not save changes."),
  });
  return (
    <Modal title="Edit post" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label htmlFor="edit-title" className="mb-1 block text-sm font-bold">
            Title
          </label>
          <input
            maxLength={160}
            id="edit-title"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="edit-caption" className="mb-1 block text-sm font-bold">
            Caption
          </label>
          <textarea
            maxLength={600}
            id="edit-caption"
            className="input"
            rows={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="edit-tags" className="mb-1 block text-sm font-bold">
            Hashtags
          </label>
          <input
            maxLength={300}
            id="edit-tags"
            className="input"
            value={hashtags}
            onChange={(e) => setHashtags(e.target.value)}
          />
        </div>
        {post.status === "scheduled" && (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="edit-date" className="mb-1 block text-[13px] font-bold">
                Schedule date
              </label>
              <input
                id="edit-date"
                type="date"
                className="input"
                min={dateInputValue(new Date())}
                max={dateInputValue(new Date(Date.now() + 31 * 86400000))}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="edit-time" className="mb-1 block text-[13px] font-bold">
                Time
              </label>
              <input
                id="edit-time"
                type="time"
                className="input"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-[10px] bg-red-50 p-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
        <button
          type="button"
          className="btn-primary w-full"
          disabled={save.isPending}
          onClick={() => {
            if (!title.trim()) {
              setError("Title cannot be empty.");
              return;
            }
            if (post.status === "scheduled") {
              const when = new Date(`${date}T${time}:00`);
              if (!date || Number.isNaN(when.getTime())) {
                setError("Pick a valid schedule date and time.");
                return;
              }
              if (when.getTime() <= Date.now()) {
                setError("Schedule time must be in the future.");
                return;
              }
              if (when.getTime() > Date.now() + 31 * 86400000) {
                setError("You can schedule up to 1 month ahead.");
                return;
              }
            }
            setError("");
            save.mutate();
          }}
        >
          Save changes
        </button>
      </div>
    </Modal>
  );
}

function RetryModal({
  post,
  row,
  onClose,
  notify,
  goAccounts,
}: {
  post: Post;
  row: PlatformRow;
  onClose: () => void;
  notify: (msg: string) => void;
  goAccounts: () => void;
}) {
  const queryClient = useQueryClient();
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const started = useRef(false);
  const retry = useMutation({
    mutationFn: () =>
      api.retryPlatform({ postId: post.id, platform: row.platform }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      notify(`“${post.title}” is now live on ${META[row.platform].name}.`);
      onClose();
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Retry failed. Try again."),
  });

  useEffect(() => {
    const timer = setInterval(
      () => setProgress((p) => Math.min(100, p + 7 + Math.random() * 10)),
      110,
    );
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (progress >= 100 && !started.current) {
      started.current = true;
      retry.mutate();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  return (
    <Modal
      title={`${row.status === "skipped" ? "Posting" : "Retrying"} on ${META[row.platform].name}`}
      onClose={onClose}
    >
      <p className="mb-3 text-sm font-semibold break-words">{post.title}</p>
      <div className="mb-1.5 flex items-center justify-between">
        <PlatformPill platform={row.platform} />
        <span className="text-sm font-extrabold">{Math.floor(progress)}%</span>
      </div>
      <ProgressBar value={progress} tone={error ? "#dc2626" : META[row.platform].color} />
      <p className="mt-2 text-xs font-semibold text-[var(--dim)]">
        {error ? "Upload failed" : progress >= 100 ? "Finishing up…" : "Uploading…"}
      </p>
      {error && (
        <>
          <p role="alert" className="mt-3 rounded-[10px] bg-red-50 p-3 text-sm font-semibold text-red-700">
            {error}
          </p>
          <div className="mt-4 flex gap-2">
            <button type="button" className="btn-ghost flex-1" onClick={onClose}>
              Close
            </button>
            <button type="button" className="btn-primary flex-1" onClick={goAccounts}>
              Go to Accounts
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

function CalendarPage({ state, notify, go, openUpload }: PageProps) {
  const today = new Date();
  const [cursor, setCursor] = useState(
    new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selected, setSelected] = useState(dateInputValue(today));

  const postsOn = (dateStr: string) =>
    state.posts.filter((p) => {
      const when =
        p.status === "scheduled" && p.scheduledAt
          ? p.scheduledAt
          : p.status === "published"
            ? (p.platforms.find((r) => r.publishedAt)?.publishedAt ??
              p.createdAt)
            : null;
      return when !== null && dateInputValue(new Date(when)) === dateStr;
    });

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDow = (new Date(year, month, 1).getDay() + 6) % 7; // Mon-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const selectedPosts = postsOn(selected);
  const scheduleSelectedDay = () => {
    if (selected < dateInputValue(today)) {
      notify("That day is in the past — pick today or a future day to schedule.");
      return;
    }
    openUpload({ date: selected, time: "21:00", mode: "schedule" });
  };
  const monthLabel = cursor.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  return (
    <div>
      <PageHead
        title="Calendar"
        subtitle="Your scheduled and published Reels & Shorts, day by day"
      >
        <button
          type="button"
          className="btn-ghost"
          aria-label="Previous month"
          onClick={() => setCursor(new Date(year, month - 1, 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="min-w-36 text-center font-extrabold">{monthLabel}</span>
        <button
          type="button"
          className="btn-ghost"
          aria-label="Next month"
          onClick={() => setCursor(new Date(year, month + 1, 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            setCursor(new Date(today.getFullYear(), today.getMonth(), 1));
            setSelected(dateInputValue(today));
          }}
        >
          Today
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={scheduleSelectedDay}
        >
          <Plus className="h-4 w-4" /> Schedule post
        </button>
      </PageHead>

      <section className="card" aria-label={`${monthLabel} calendar`}>
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-extrabold text-[var(--dim)]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
            <div key={d} className="py-1">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, i) => {
            if (day === null) return <div key={i} aria-hidden="true" />;
            const dateStr = dateInputValue(new Date(year, month, day));
            const dayPosts = postsOn(dateStr);
            const isToday = dateStr === dateInputValue(today);
            const isSelected = dateStr === selected;
            return (
              <button
                key={i}
                type="button"
                aria-label={`${dateStr}${dayPosts.length ? `, ${dayPosts.length} post(s)` : ""}`}
                aria-pressed={isSelected}
                onClick={() => setSelected(dateStr)}
                className={`flex min-h-14 flex-col items-center gap-1 rounded-[10px] border p-1.5 sm:min-h-[72px] ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--peach)]"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <span
                  className={`text-sm font-extrabold ${
                    isToday ? "text-[var(--accent)]" : ""
                  }`}
                >
                  {day}
                </span>
                <span className="flex max-w-full flex-wrap justify-center gap-1 overflow-hidden">
                  {dayPosts
                    .flatMap((p) => p.platforms)
                    .slice(0, 8)
                    .map((r, dotIdx) => (
                      <span
                        key={dotIdx}
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ background: META[r.platform].color }}
                      />
                    ))}
                </span>
                {dayPosts.length > 0 && (
                  <span className="hidden max-w-full truncate text-[10px] font-semibold text-[var(--dim)] sm:block">
                    {dayPosts[0]?.title}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold text-[var(--dim)]">
          {PLATFORMS.map((p) => (
            <span key={p} className="inline-flex items-center gap-1.5">
              <span
                className="h-2 w-2 rounded-full"
                style={{ background: META[p].color }}
              />
              {META[p].name}
            </span>
          ))}
        </div>
      </section>

      <section className="mt-4" aria-label="Posts on selected day">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold">
            {new Date(`${selected}T00:00:00`).toLocaleDateString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
            })}
          </h2>
          <button
            type="button"
            className="btn-ghost"
            onClick={scheduleSelectedDay}
          >
            <Plus className="h-4 w-4" /> Schedule a post this day
          </button>
        </div>
        {selectedPosts.length === 0 ? (
          <div className="card py-8 text-center text-sm text-[var(--dim)]">
            Nothing scheduled or published this day yet.
          </div>
        ) : (
          <div className="space-y-3">
            {selectedPosts.map((post) => (
              <article key={post.id} className="card flex gap-3.5">
                <Thumb post={post} className="h-16 w-12" />
                <div className="min-w-0 flex-1">
                  <h3 className="font-extrabold break-words">{post.title}</h3>
                  <p className="mt-0.5 text-[13px] text-[var(--dim)]">
                    {post.status === "scheduled" && post.scheduledAt
                      ? `Scheduled • ${fmtDateTime(post.scheduledAt)}`
                      : `Published • ${fmtDate(post.createdAt)}`}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {post.platforms.map((r) => (
                      <span
                        key={r.platform}
                        className="inline-flex min-h-7 items-center rounded-full px-2.5 py-0.5 text-xs font-bold capitalize"
                        style={{
                          background: META[r.platform].pillBg,
                          color: META[r.platform].pillText,
                        }}
                      >
                        {META[r.platform].short} {r.status}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-ghost h-fit shrink-0 !min-h-9 !text-[13px]"
                  onClick={() => go("posts")}
                >
                  Open in Posts
                </button>
              </article>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs text-[var(--dim)]">
          Tip: schedule up to 1 month ahead — pick any future day and tap
          “Schedule a post this day”.
        </p>
      </section>
    </div>
  );
}

function Analytics({ state, notify, go }: PageProps) {
  const { refresh, spinning } = useRefresh(notify);
  const sync = useSync(notify);
  const [range, setRange] = useState<7 | 30 | 0>(30);
  const [tab, setTab] = useState<"published" | "scheduled" | "matrix">("published");
  const [search, setSearch] = useState("");
  const [platformFilter, setPlatformFilter] = useState<"all" | Platform>("all");
  const [sort, setSort] = useState<"views" | "likes" | "newest">("views");

  const flat = useMemo(
    () =>
      state.posts.flatMap((post) =>
        post.platforms.map((row) => ({ post, row })),
      ),
    [state.posts],
  );
  const inRange = (iso: string | null) => {
    if (range === 0) return true;
    if (!iso) return false;
    return new Date(iso).getTime() >= Date.now() - range * 86400000;
  };
  const liveInRange = flat.filter(
    ({ row }) => row.status === "live" && inRange(row.publishedAt),
  );
  const totalViews = liveInRange.reduce((s, x) => s + x.row.views, 0);
  const totalLikes = liveInRange.reduce((s, x) => s + x.row.likes, 0);
  const totalComments = liveInRange.reduce((s, x) => s + x.row.comments, 0);
  const totalShares = liveInRange.reduce((s, x) => s + x.row.shares, 0);
  const scheduledCount = state.posts.filter((p) => p.status === "scheduled").length;
  const topPlatform = PLATFORMS.map((p) => ({
    p,
    views: liveInRange
      .filter((x) => x.row.platform === p)
      .reduce((s, x) => s + x.row.views, 0),
  })).sort((a, b) => b.views - a.views)[0];

  const trend = useMemo(() => {
    let days: number = range === 0 ? 30 : range;
    if (range === 0) {
      const earliest = Math.min(
        ...flat
          .filter((x) => x.row.status === "live" && x.row.publishedAt)
          .map((x) => new Date(x.row.publishedAt as string).getTime()),
        Date.now(),
      );
      days = Math.min(
        180,
        Math.max(30, Math.ceil((Date.now() - earliest) / 86400000) + 1),
      );
    }
    const points: { date: string; Views: number; Likes: number }[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = dateInputValue(d);
      const rows = liveInRange.filter(
        (x) => x.row.publishedAt && dateInputValue(new Date(x.row.publishedAt)) === key,
      );
      points.push({
        date: `${d.getMonth() + 1}-${d.getDate()}`,
        Views: rows.reduce((s, x) => s + x.row.views, 0),
        Likes: rows.reduce((s, x) => s + x.row.likes, 0),
      });
    }
    // Trim leading empty stretch so the curve fills the chart.
    const first = points.findIndex((p) => p.Views > 0);
    return first > 0 ? points.slice(Math.max(0, first - 1)) : points;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range, state.posts]);

  const shareData = PLATFORMS.map((p) => ({
    name: META[p].name.replace(" Reels", "").replace(" Shorts", ""),
    value: liveInRange
      .filter((x) => x.row.platform === p)
      .reduce((s, x) => s + x.row.views, 0),
    color: META[p].color,
    platform: p,
  })).filter((d) => d.value > 0);

  const matrix = PLATFORMS.map((p) => {
    const rows = flat.filter((x) => x.row.platform === p);
    const live = rows.filter(
      (x) => x.row.status === "live" && inRange(x.row.publishedAt),
    );
    const views = live.reduce((s, x) => s + x.row.views, 0);
    const likes = live.reduce((s, x) => s + x.row.likes, 0);
    const comments = live.reduce((s, x) => s + x.row.comments, 0);
    const shares = live.reduce((s, x) => s + x.row.shares, 0);
    return {
      platform: p,
      scheduled: rows.filter((x) => x.row.status === "scheduled").length,
      live: live.length,
      views,
      avg: live.length ? Math.round(views / live.length) : 0,
      likes,
      comments,
      eng: engRate(views, likes, comments, shares),
    };
  });
  const barData = matrix.map((m) => ({
    name: META[m.platform].name.replace(" Reels", "").replace(" Shorts", ""),
    Views: m.views,
    Likes: m.likes,
    Comments: m.comments,
  }));

  const topVideos = liveInRange
    .slice()
    .sort((a, b) => b.row.views - a.row.views)
    .slice(0, 5);

  const tableRows = useMemo(() => {
    let rows =
      tab === "published"
        ? flat.filter((x) => x.row.status === "live")
        : flat.filter((x) => x.row.status === "scheduled");
    if (platformFilter !== "all")
      rows = rows.filter((x) => x.row.platform === platformFilter);
    const q = search.trim().toLowerCase();
    if (q) rows = rows.filter((x) => x.post.title.toLowerCase().includes(q));
    if (sort === "views") rows.sort((a, b) => b.row.views - a.row.views);
    else if (sort === "likes") rows.sort((a, b) => b.row.likes - a.row.likes);
    else
      rows.sort(
        (a, b) =>
          new Date(b.row.publishedAt ?? b.post.scheduledAt ?? b.post.createdAt).getTime() -
          new Date(a.row.publishedAt ?? a.post.scheduledAt ?? a.post.createdAt).getTime(),
      );
    return rows;
  }, [flat, tab, platformFilter, search, sort]);

  const publishedCount = flat.filter((x) => x.row.status === "live").length;
  const queueCount = flat.filter((x) => x.row.status === "scheduled").length;

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      notify("Demo link copied to clipboard.");
    } catch {
      notify(`Demo link: ${url}`);
    }
  };

  return (
    <div>
      <PageHead
        title="Content Analytics"
        subtitle="Cross-platform reach, engagement rate, top videos leaderboard, live URLs & scheduled calendar"
      >
        <div className="flex overflow-hidden rounded-[10px] border border-[var(--border)] bg-[var(--surface)]" role="group" aria-label="Date range">
          {(
            [
              [7, "7 Days"],
              [30, "30 Days"],
              [0, "All Time"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={label}
              type="button"
              aria-pressed={range === value}
              className={`min-h-9 px-3 text-sm font-bold ${
                range === value ? "bg-[var(--peach)]" : ""
              }`}
              onClick={() => setRange(value)}
            >
              {label}
            </button>
          ))}
        </div>
        <button type="button" className="btn-ghost" onClick={refresh}>
          <RefreshCw className={`h-4 w-4 ${spinning ? "spin" : ""}`} /> Refresh
        </button>
        <button
          type="button"
          className="btn-ghost"
          disabled={sync.isPending}
          onClick={() => sync.mutate()}
        >
          <RefreshCw className={`h-4 w-4 ${sync.isPending ? "spin" : ""}`} /> Sync Live Metrics
        </button>
        <button type="button" className="btn-ghost" onClick={() => go("calendar")}>
          <CalendarDays className="h-4 w-4" /> Calendar
        </button>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Total Views"
          value={fmt(totalViews)}
          sub={`${engRate(totalViews, totalLikes, totalComments, totalShares)} Eng. Rate`}
          icon={<Eye className="h-4 w-4" />}
        />
        <StatCard
          label="Total Likes"
          value={fmt(totalLikes)}
          sub="All 4 platforms"
          icon={<Heart className="h-4 w-4" />}
        />
        <StatCard
          label="Comments"
          value={fmt(totalComments)}
          sub="Audience replies"
          icon={<MessageCircle className="h-4 w-4" />}
        />
        <StatCard
          label="Shares"
          value={fmt(totalShares)}
          sub="Organic reshares"
          icon={<Share2 className="h-4 w-4" />}
        />
        <StatCard
          label="Scheduled"
          value={String(scheduledCount)}
          sub={`${scheduledCount} post(s) queued`}
          icon={<Clock className="h-4 w-4" />}
        />
        <StatCard
          label="Published"
          value={String(liveInRange.length)}
          sub={`Top: ${liveInRange.length && topPlatform ? META[topPlatform.p].short : "—"}`}
          icon={<CheckCircle2 className="h-4 w-4" />}
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="card xl:col-span-2" aria-label="Views and likes trend">
          <h2 className="flex items-center gap-2 font-extrabold">
            <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
            Views &amp; Likes Performance Trend
          </h2>
          <p className="text-[13px] text-[var(--dim)]">
            Daily reach across published posts ({range === 0 ? "ALL" : `${range}D`})
          </p>
          <div className="mt-3">
            <TrendChart data={trend} />
          </div>
        </section>

        <section className="card" aria-label="Platform reach share">
          <h2 className="font-extrabold">Platform Reach Share</h2>
          <p className="text-[13px] text-[var(--dim)]">
            Which platform brings the most views
          </p>
          <DonutChart data={shareData} total={totalViews} />
          <div className="grid grid-cols-2 gap-2">
            {shareData.map((d) => (
              <div
                key={d.platform}
                className="flex items-center justify-between rounded-[10px] border border-[var(--border)] px-2.5 py-1.5 text-[13px] font-bold"
              >
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: d.color }} />
                  {d.name}
                </span>
                <span>{totalViews ? Math.round((d.value / totalViews) * 100) : 0}%</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <section className="card xl:col-span-2" aria-label="Platform performance matrix">
          <h2 className="flex items-center gap-2 font-extrabold">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            Platform Performance Matrix
          </h2>
          <p className="text-[13px] text-[var(--dim)]">
            Side-by-side comparison of Scheduled, Published, Avg Views/Post &amp;
            Engagement Rate
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-[13px] text-[var(--dim)]">
                  <th className="py-2 pr-2 font-bold">Platform</th>
                  <th className="py-2 pr-2 font-bold">Sched.</th>
                  <th className="py-2 pr-2 font-bold">Live</th>
                  <th className="py-2 pr-2 font-bold">Views</th>
                  <th className="py-2 pr-2 font-bold">Avg/Post</th>
                  <th className="py-2 pr-2 font-bold">Likes</th>
                  <th className="py-2 pr-2 font-bold">Comments</th>
                  <th className="py-2 font-bold">Eng. %</th>
                </tr>
              </thead>
              <tbody>
                {matrix.map((m) => (
                  <tr key={m.platform} className="border-b border-[var(--border)] last:border-0">
                    <td className="py-2.5 pr-2">
                      <PlatformPill platform={m.platform} />
                    </td>
                    <td className="py-2.5 pr-2 font-semibold text-amber-600">{m.scheduled}</td>
                    <td className="py-2.5 pr-2 font-semibold text-emerald-600">{m.live}</td>
                    <td className="py-2.5 pr-2 font-extrabold">{fmt(m.views)}</td>
                    <td className="py-2.5 pr-2">{fmt(m.avg)}</td>
                    <td className="py-2.5 pr-2">{fmt(m.likes)}</td>
                    <td className="py-2.5 pr-2">{fmt(m.comments)}</td>
                    <td className="py-2.5">
                      <span className="rounded-full bg-[var(--peach)] px-2 py-0.5 text-xs font-bold">
                        {m.eng}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3">
            <PlatformBars data={barData} />
          </div>
        </section>

        <section className="card" aria-label="Top performing videos">
          <h2 className="flex items-center gap-2 font-extrabold">
            <Trophy className="h-4 w-4 text-[var(--accent)]" />
            Top Performing Videos
          </h2>
          <p className="text-[13px] text-[var(--dim)]">
            Highest-reach published clips with live links
          </p>
          <div className="mt-3 space-y-2.5">
            {topVideos.map(({ post, row }, i) => (
              <div
                key={`${post.id}-${row.platform}`}
                className="flex items-center gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--surface-2)] p-3"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--peach)] text-xs font-extrabold">
                  #{i + 1}
                </span>
                <Thumb post={post} className="h-11 w-9" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{post.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--dim)]">
                    <PlatformPill platform={row.platform} />
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3.5 w-3.5" /> {fmt(row.views)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Heart className="h-3.5 w-3.5" /> {fmt(row.likes)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  aria-label={`Open ${post.title} on ${META[row.platform].name}`}
                  className="btn-ghost shrink-0 !min-h-9 !p-2"
                  onClick={() =>
                    notify("Demo project — this live link is a placeholder.")
                  }
                >
                  <ExternalLink className="h-4 w-4" />
                </button>
              </div>
            ))}
            {topVideos.length === 0 && (
              <p className="text-sm text-[var(--dim)]">
                No published videos in this range yet.
              </p>
            )}
          </div>
        </section>
      </div>

      <section className="card mt-4" aria-label="Published and scheduled detail">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={tab === "published"}
            className={`chip ${tab === "published" ? "chip-active" : ""}`}
            onClick={() => setTab("published")}
          >
            <CheckCircle2 className="h-4 w-4" /> Published &amp; Live URLs ({publishedCount})
          </button>
          <button
            type="button"
            aria-pressed={tab === "scheduled"}
            className={`chip ${tab === "scheduled" ? "chip-active" : ""}`}
            onClick={() => setTab("scheduled")}
          >
            <Clock className="h-4 w-4" /> Scheduled Queue ({queueCount})
          </button>
          <button
            type="button"
            aria-pressed={tab === "matrix"}
            className={`chip ${tab === "matrix" ? "chip-active" : ""}`}
            onClick={() => setTab("matrix")}
          >
            <LayoutGrid className="h-4 w-4" /> Cross-Platform Matrix ({state.posts.length})
          </button>
          <div className="relative min-w-48 flex-1 sm:max-w-60 lg:ml-auto">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
            <input
              className="input !pl-9"
              placeholder="Search video title…"
              aria-label="Search analytics videos"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <label className="sr-only" htmlFor="analytics-platform">
            Platform filter
          </label>
          <select
            id="analytics-platform"
            className="input !w-auto"
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value as "all" | Platform)}
          >
            <option value="all">All Platforms</option>
            {PLATFORMS.map((p) => (
              <option key={p} value={p}>
                {META[p].name}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="analytics-sort">
            Sort analytics
          </label>
          <select
            id="analytics-sort"
            className="input !w-auto"
            value={sort}
            onChange={(e) => setSort(e.target.value as "views" | "likes" | "newest")}
          >
            <option value="views">Sort: Most Views</option>
            <option value="likes">Sort: Most Likes</option>
            <option value="newest">Sort: Newest</option>
          </select>
        </div>

        {tab === "matrix" ? (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-[13px] text-[var(--dim)]">
                  <th className="py-2 pr-2 font-bold">Video</th>
                  {PLATFORMS.map((p) => (
                    <th key={p} className="py-2 pr-2 font-bold">
                      {META[p].short} Views
                    </th>
                  ))}
                  <th className="py-2 font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {state.posts
                  .filter(
                    (p) =>
                      (!search.trim() ||
                        p.title
                          .toLowerCase()
                          .includes(search.trim().toLowerCase())) &&
                      (platformFilter === "all" ||
                        p.platforms.some((r) => r.platform === platformFilter)),
                  )
                  .slice()
                  .sort((a, b) =>
                    sort === "views"
                      ? postTotals(b).views - postTotals(a).views
                      : sort === "likes"
                        ? postTotals(b).likes - postTotals(a).likes
                        : new Date(b.createdAt).getTime() -
                          new Date(a.createdAt).getTime(),
                  )
                  .map((post) => (
                    <tr key={post.id} className="border-b border-[var(--border)] last:border-0">
                      <td className="max-w-56 py-2.5 pr-2">
                        <span className="flex items-center gap-2">
                          <Thumb post={post} className="h-10 w-8" />
                          <span className="truncate font-bold">{post.title}</span>
                        </span>
                      </td>
                      {PLATFORMS.map((p) => {
                        const row = post.platforms.find((r) => r.platform === p);
                        return (
                          <td key={p} className="py-2.5 pr-2">
                            {row ? (
                              row.status === "live" ? (
                                fmt(row.views)
                              ) : (
                                <span className="font-semibold text-[var(--dim)] capitalize">
                                  {row.status}
                                </span>
                              )
                            ) : (
                              "—"
                            )}
                          </td>
                        );
                      })}
                      <td className="py-2.5 font-extrabold">
                        {fmt(postTotals(post).views)}
                      </td>
                    </tr>
                  ))}
                {state.posts.filter(
                  (p) =>
                    (!search.trim() ||
                      p.title
                        .toLowerCase()
                        .includes(search.trim().toLowerCase())) &&
                    (platformFilter === "all" ||
                      p.platforms.some((r) => r.platform === platformFilter)),
                ).length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[var(--dim)]">
                      No videos match this search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border)] text-left text-[13px] text-[var(--dim)]">
                  <th className="py-2 pr-2 font-bold">Video</th>
                  <th className="py-2 pr-2 font-bold">Platform</th>
                  <th className="py-2 pr-2 font-bold">
                    {tab === "published" ? "Published At" : "Scheduled For"}
                  </th>
                  <th className="py-2 pr-2 font-bold">Views</th>
                  <th className="py-2 pr-2 font-bold">Likes</th>
                  <th className="py-2 pr-2 font-bold">Comments</th>
                  <th className="py-2 pr-2 font-bold">Shares</th>
                  <th className="py-2 pr-2 font-bold">Eng. %</th>
                  <th className="py-2 font-bold">Live URL</th>
                </tr>
              </thead>
              <tbody>
                {tableRows.map(({ post, row }) => (
                  <tr
                    key={`${post.id}-${row.platform}`}
                    className="border-b border-[var(--border)] last:border-0"
                  >
                    <td className="max-w-64 py-2.5 pr-2">
                      <span className="flex items-center gap-2">
                        <Thumb post={post} className="h-10 w-8" />
                        <span className="truncate font-bold">{post.title}</span>
                      </span>
                    </td>
                    <td className="py-2.5 pr-2">
                      <PlatformPill platform={row.platform} />
                    </td>
                    <td className="py-2.5 pr-2 whitespace-nowrap text-[13px]">
                      {tab === "published"
                        ? row.publishedAt
                          ? fmtDateTime(row.publishedAt)
                          : "—"
                        : post.scheduledAt
                          ? fmtDateTime(post.scheduledAt)
                          : "—"}
                    </td>
                    <td className="py-2.5 pr-2 font-extrabold">{fmt(row.views)}</td>
                    <td className="py-2.5 pr-2">{fmt(row.likes)}</td>
                    <td className="py-2.5 pr-2">{fmt(row.comments)}</td>
                    <td className="py-2.5 pr-2">{fmt(row.shares)}</td>
                    <td className="py-2.5 pr-2">
                      <span className="rounded-full bg-[var(--peach)] px-2 py-0.5 text-xs font-bold">
                        {engRate(row.views, row.likes, row.comments, row.shares)}
                      </span>
                    </td>
                    <td className="py-2.5">
                      {tab === "published" ? (
                        <span className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Copy demo link for ${post.title}`}
                            className="btn-ghost !min-h-8 !p-1.5"
                            onClick={() => copyLink(row.url)}
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            className="btn-ghost !min-h-8 !px-2.5 !py-1 !text-xs"
                            onClick={() =>
                              notify("Demo project — this live link is a placeholder.")
                            }
                          >
                            Live <ExternalLink className="h-3 w-3" />
                          </button>
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-amber-600">Queued</span>
                      )}
                    </td>
                  </tr>
                ))}
                {tableRows.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-8 text-center text-[var(--dim)]">
                      Nothing here yet for this filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function BestTime({ state, notify, openUpload }: PageProps) {
  const [platform, setPlatform] = useState<Platform>("tiktok");
  const meta = META[platform];
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const blocks = Array.from({ length: 12 }, (_, i) => i * 2);

  const intensity = (dayIdx: number, hour: number) => {
    const weekday = (dayIdx + 1) % 7; // Mon=1 … Sun=0
    const dayFactor =
      meta.peakWeekday === null
        ? weekday === 5 || weekday === 6
          ? 1
          : 0.78
        : weekday === meta.peakWeekday
          ? 1
          : weekday === 5 || weekday === 6
            ? 0.72
            : 0.5;
    const dist = Math.min(
      Math.abs(hour + 1 - meta.peakHour),
      24 - Math.abs(hour + 1 - meta.peakHour),
    );
    const hourFactor = Math.exp(-(dist * dist) / 18);
    const morning = Math.exp(-((hour + 1 - 8) ** 2) / 8) * 0.35;
    return Math.min(1, dayFactor * (hourFactor + morning));
  };

  const scheduleAtBest = (p: Platform) => {
    const when = nextPeakDate(p);
    openUpload({
      date: dateInputValue(when),
      time: timeInputValue(when),
      mode: "schedule",
    });
    notify(
      `Best time for ${META[p].name}: ${when.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} at ${META[p].peakTime}.`,
    );
  };

  return (
    <div>
      <PageHead
        title="Best Time to Post"
        subtitle="When your audience is watching — peak windows per platform, from your published clips"
      >
        <button
          type="button"
          className="btn-primary"
          onClick={() => scheduleAtBest(platform)}
        >
          <Clock className="h-4 w-4" /> Schedule at best time
        </button>
      </PageHead>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {PLATFORMS.map((p) => {
          const agg = platformAgg(state, p);
          const next = nextPeakDate(p);
          return (
            <div key={p} className="card">
              <PlatformPill platform={p} />
              <p className="mt-2.5 text-xl font-extrabold">
                {META[p].peakDay} • {META[p].peakTime}
              </p>
              <p className="text-[13px] text-[var(--dim)]">
                Avg Views:{" "}
                <strong className="text-[var(--text)]">{fmt(agg.avgViews)}</strong>
                {" • "}
                {agg.live} live clip{agg.live === 1 ? "" : "s"}
              </p>
              <p className="mt-1 text-xs text-[var(--dim)]">
                Next peak:{" "}
                {next.toLocaleDateString("en-US", {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })}{" "}
                {META[p].peakTime}
              </p>
              <button
                type="button"
                className="btn-ghost mt-3 w-full !min-h-9 !text-[13px]"
                onClick={() => scheduleAtBest(p)}
              >
                Schedule at this time
              </button>
            </div>
          );
        })}
      </div>

      <section className="card mt-4" aria-label="Best time heatmap">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-extrabold">Views heatmap — day × hour</h2>
            <p className="text-[13px] text-[var(--dim)]">
              Darker = more views. {meta.name} peaks{" "}
              {meta.peakWeekday === null ? "every day" : `on ${meta.peakDay}`} around{" "}
              {meta.peakTime}.
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Heatmap platform">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                type="button"
                aria-pressed={platform === p}
                className={`chip ${platform === p ? "chip-active" : ""}`}
                onClick={() => setPlatform(p)}
              >
                {META[p].short}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <div>
            <div
              className="grid gap-1 text-center text-[11px] font-bold text-[var(--dim)]"
              style={{ gridTemplateColumns: "36px repeat(12, minmax(0, 1fr))" }}
            >
              <span />
              {blocks.map((h) => (
                <span key={h} className="truncate">
                  <span className="sm:hidden">{h}</span>
                  <span className="hidden sm:inline">
                    {String(h).padStart(2, "0")}:00
                  </span>
                </span>
              ))}
            </div>
            {days.map((day, dayIdx) => (
              <div
                key={day}
                className="mt-1 grid items-center gap-1"
                style={{ gridTemplateColumns: "36px repeat(12, minmax(0, 1fr))" }}
              >
                <span className="text-xs font-extrabold">{day}</span>
                {blocks.map((h) => {
                  const v = intensity(dayIdx, h);
                  return (
                    <div
                      key={h}
                      title={`${day} ${String(h).padStart(2, "0")}:00–${String(h + 2).padStart(2, "0")}:00 • ${Math.round(v * 100)}% of peak`}
                      className="flex h-9 items-center justify-center rounded-[7px] text-[10px] font-extrabold"
                      style={{
                        background: `rgba(194, 65, 12, ${0.06 + v * 0.88})`,
                        color: v > 0.55 ? "#fff7ed" : "var(--dim)",
                      }}
                    >
                      <span className="hidden sm:inline">
                        {v > 0.82 ? "Peak" : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-[var(--dim)]">
          <span>Quiet</span>
          <span className="h-2.5 flex-1 rounded-full bg-gradient-to-r from-orange-100 to-[#c2410c]" />
          <span>Peak views</span>
        </div>
      </section>

      <section className="card mt-4" aria-label="Posting tips">
        <h2 className="flex items-center gap-2 font-extrabold">
          <Sparkles className="h-4 w-4 text-[var(--accent)]" /> How to use this
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-[var(--dim)]">
          <li>
            Upload once, then schedule each platform near its own peak — TikTok
            late evening (22:15), YouTube Shorts earlier (19:30).
          </li>
          <li>
            Thursday and Friday evenings carry your strongest average views
            across Facebook and Instagram.
          </li>
          <li>
            Use “Schedule at best time” and the upload form opens pre-filled
            with the next peak slot — you can still change date and time.
          </li>
        </ul>
      </section>
    </div>
  );
}

const LOG_ICON: Record<string, ReactNode> = {
  publish: <CheckCircle2 className="h-4 w-4 text-emerald-600" />,
  retry: <RefreshCw className="h-4 w-4 text-emerald-600" />,
  skip: <SkipForward className="h-4 w-4 text-amber-600" />,
  failed: <X className="h-4 w-4 text-red-600" />,
  schedule: <Clock className="h-4 w-4 text-[var(--accent)]" />,
  draft: <Film className="h-4 w-4 text-[var(--dim)]" />,
  "auto-delete": <Trash2 className="h-4 w-4 text-emerald-600" />,
  compress: <Zap className="h-4 w-4 text-[var(--accent)]" />,
  sync: <RefreshCw className="h-4 w-4 text-blue-600" />,
  connect: <Link2 className="h-4 w-4 text-emerald-600" />,
  disconnect: <Link2 className="h-4 w-4 text-red-600" />,
  delete: <Trash2 className="h-4 w-4 text-red-600" />,
  edit: <Settings2 className="h-4 w-4 text-[var(--dim)]" />,
  alert: <Bell className="h-4 w-4 text-amber-600" />,
  account: <Settings2 className="h-4 w-4 text-[var(--dim)]" />,
};

function Logs({ state, notify }: PageProps) {
  const { refresh, spinning } = useRefresh(notify);
  const [filter, setFilter] = useState<"all" | "publish" | "issues" | "system">("all");
  const visible = state.logs.filter((log) => {
    if (filter === "all") return true;
    if (filter === "publish")
      return ["publish", "retry", "schedule", "draft"].includes(log.kind);
    if (filter === "issues") return ["skip", "failed"].includes(log.kind);
    return !["publish", "retry", "schedule", "draft", "skip", "failed"].includes(
      log.kind,
    );
  });
  return (
    <div>
      <PageHead
        title="Activity Logs"
        subtitle="Uploads, publishes, skips, retries, auto-deletes, syncs and account events"
      >
        <button type="button" className="btn-ghost" onClick={refresh}>
          <RefreshCw className={`h-4 w-4 ${spinning ? "spin" : ""}`} /> Refresh
        </button>
      </PageHead>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Log filter">
        {(
          [
            ["all", "All activity"],
            ["publish", "Publishes & schedules"],
            ["issues", "Skips & failures"],
            ["system", "System"],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            className={`chip ${filter === value ? "chip-active" : ""}`}
            onClick={() => setFilter(value)}
          >
            {label}
          </button>
        ))}
      </div>
      <section className="card !p-0 overflow-hidden" aria-label="Activity log entries">
        {visible.length === 0 ? (
          <p className="p-8 text-center text-sm text-[var(--dim)]">
            No activity in this category yet.
          </p>
        ) : (
          <ul>
            {visible.map((log) => (
              <li
                key={log.id}
                className="flex items-start gap-3 border-b border-[var(--border)] px-4 py-3.5 last:border-0 sm:px-5"
              >
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--surface-2)]">
                  {LOG_ICON[log.kind] ?? (
                    <Activity className="h-4 w-4 text-[var(--dim)]" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold break-words">{log.message}</p>
                  <p className="mt-0.5 text-xs text-[var(--dim)]">
                    {fmtDateTime(log.createdAt)}
                  </p>
                </div>
                {log.platform && PLATFORMS.includes(log.platform as Platform) && (
                  <PlatformPill platform={log.platform as Platform} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Accounts({ state, notify }: PageProps) {
  const queryClient = useQueryClient();
  const { refresh, spinning } = useRefresh(notify);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const toggle = useMutation({
    mutationFn: (args: { platform: Platform; connected: boolean }) =>
      api.toggleAccount(args),
    onSuccess: (_res, args) => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      notify(
        args.connected
          ? `${META[args.platform].name} connected.`
          : `${META[args.platform].name} disconnected — new posts there will fail until you reconnect.`,
      );
    },
    onError: () => notify("Could not update the account. Try again."),
  });
  const testTelegram = useMutation({
    mutationFn: () => api.testTelegram({}),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      notify(res.message);
    },
    onError: () => notify("Telegram test failed. Try again."),
  });
  const activeStorage = state.posts
    .filter((p) => !p.cleaned)
    .reduce((s, p) => s + p.compressedMb, 0);

  return (
    <div>
      <PageHead
        title="Connected Accounts & Setup"
        subtitle="Connect Facebook Page + Instagram via one Meta Business Manager login, plus YouTube & TikTok"
      >
        <button type="button" className="btn-ghost" onClick={refresh}>
          <RefreshCw className={`h-4 w-4 ${spinning ? "spin" : ""}`} /> Refresh
        </button>
        <button
          type="button"
          className="btn-ghost"
          onClick={() => setPasswordOpen(true)}
        >
          Change Password
        </button>
      </PageHead>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="card flex items-center gap-3">
          <Database className="h-6 w-6 shrink-0 text-blue-600" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-[var(--dim)]">Database</p>
            <p className="truncate font-extrabold">STUDIO_DB</p>
          </div>
          <span className="rounded-full bg-[var(--peach)] px-2.5 py-1 text-xs font-extrabold text-[var(--accent)]">
            Live
          </span>
        </div>
        <div className="card flex items-center gap-3">
          <HardDrive className="h-6 w-6 shrink-0 text-amber-600" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-[var(--dim)]">
              Cloud Storage • {fmtMb(activeStorage)} used
            </p>
            <p className="truncate font-extrabold">STUDIO_CLOUD</p>
          </div>
          <span className="rounded-full bg-[var(--peach)] px-2.5 py-1 text-xs font-extrabold text-[var(--accent)]">
            Live
          </span>
        </div>
        <div className="card flex items-center gap-3">
          <Bell className="h-6 w-6 shrink-0 text-emerald-600" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] text-[var(--dim)]">Telegram Alerts</p>
            <p className="truncate font-extrabold">NOT_CONFIGURED</p>
          </div>
          <button
            type="button"
            className="btn-ghost !min-h-9 !text-[13px]"
            disabled={testTelegram.isPending}
            onClick={() => testTelegram.mutate()}
          >
            Test
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {state.accounts.map((account) => (
          <section key={account.platform} className="card" aria-label={`${META[account.platform].name} account`}>
            <div className="flex items-center justify-between gap-2">
              <PlatformPill platform={account.platform} />
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold ${
                  account.connected
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-red-100 text-red-700"
                }`}
              >
                {account.connected ? (
                  <>
                    <Check className="h-3.5 w-3.5" /> Connected
                  </>
                ) : (
                  "Disconnected"
                )}
              </span>
            </div>
            <h2 className="mt-3 text-lg font-extrabold">{account.handle}</h2>
            <p className="mt-1 text-sm text-[var(--dim)]">{account.note}</p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                disabled={toggle.isPending}
                className={
                  account.connected
                    ? "btn-ghost !text-red-600"
                    : "btn-primary"
                }
                onClick={() =>
                  toggle.mutate({
                    platform: account.platform,
                    connected: !account.connected,
                  })
                }
              >
                <Link2 className="h-4 w-4" />
                {account.connected ? "Disconnect" : "Connect"}
              </button>
            </div>
          </section>
        ))}
      </div>

      <p className="mt-4 text-center text-xs text-[var(--dim)]">
        Demo project — accounts are simulated in-app; nothing is really posted
        to Facebook, Instagram, YouTube or TikTok.
      </p>

      {passwordOpen && (
        <ChangePasswordModal
          onClose={() => setPasswordOpen(false)}
          notify={notify}
        />
      )}
    </div>
  );
}

function ChangePasswordModal({
  onClose,
  notify,
}: {
  onClose: () => void;
  notify: (msg: string) => void;
}) {
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => api.changePassword({ password }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["state"] });
      notify("Password updated.");
      onClose();
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Could not change password."),
  });
  return (
    <Modal title="Change Password" onClose={onClose}>
      <div className="space-y-4">
        <div>
          <label htmlFor="pw-new" className="mb-1 block text-sm font-bold">
            New password (8+ characters)
          </label>
          <input
            maxLength={128} minLength={8} autoComplete="new-password"
            id="pw-new"
            type="password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="pw-confirm" className="mb-1 block text-sm font-bold">
            Confirm password
          </label>
          <input
            id="pw-confirm"
            type="password"
            autoComplete="new-password"
            maxLength={128}
            className="input"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="rounded-[10px] bg-red-50 p-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
        <button
          type="button"
          className="btn-primary w-full"
          disabled={save.isPending}
          onClick={() => {
            if (password.length < 8) {
              setError("Password must be at least 8 characters.");
              return;
            }
            if (password !== confirm) {
              setError("Passwords do not match.");
              return;
            }
            save.mutate();
          }}
        >
          Update password
        </button>
      </div>
    </Modal>
  );
}

const NAV: { page: Page; label: string; icon: ReactNode; section?: string }[] = [
  { page: "home", label: "Home", icon: <Home className="h-[18px] w-[18px]" />, section: "MANAGE" },
  { page: "posts", label: "Posts", icon: <Film className="h-[18px] w-[18px]" /> },
  { page: "calendar", label: "Calendar", icon: <CalendarDays className="h-[18px] w-[18px]" /> },
  { page: "analytics", label: "Analytics", icon: <BarChart3 className="h-[18px] w-[18px]" />, section: "ANALYTICS" },
  { page: "best-time", label: "Best Time", icon: <Clock className="h-[18px] w-[18px]" /> },
  { page: "logs", label: "Activity Logs", icon: <Activity className="h-[18px] w-[18px]" />, section: "SYSTEM" },
  { page: "accounts", label: "Accounts", icon: <Link2 className="h-[18px] w-[18px]" /> },
];

function Logo() {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-gradient-to-br from-[#ea580c] to-[#c2410c] text-[15px] font-extrabold tracking-tight text-white">
        SS
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] leading-5 font-extrabold tracking-tight">
          Sajed&apos;s Studio
        </span>
        <span className="hidden truncate text-xs text-[var(--dim)] min-[430px]:block">
          Multi-Platform Creator Hub
        </span>
      </span>
    </div>
  );
}

export function App() {
  const [page, setPage] = useState<Page>("home");
  const [dark, setDark] = useState(() => {
    if (typeof window === "undefined") return false;
    const stored = window.localStorage.getItem("sajed-studio-dark");
    if (stored !== null) return stored === "1";
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [signedOut, setSignedOut] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [prefill, setPrefill] = useState<UploadPrefill>({});
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stateQuery = useQuery({
    queryKey: ["state"],
    queryFn: () => api.getState({}),
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);
  const toggleDark = () => {
    // Persist only an explicit choice; until then follow the system.
    window.localStorage.setItem("sajed-studio-dark", dark ? "0" : "1");
    setDark(!dark);
  };

  const notify = (msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4200);
  };
  const openUpload = (p: UploadPrefill = {}) => {
    setPrefill(p);
    setUploadOpen(true);
  };
  const go = (p: Page) => {
    setPage(p);
    window.scrollTo({ top: 0 });
  };

  if (signedOut) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[var(--bg)] px-4 text-[var(--text)]">
        <div className="card w-full max-w-sm text-center">
          <div className="flex justify-center">
            <Logo />
          </div>
          <p className="mt-4 text-sm text-[var(--dim)]">
            You are signed out of Sajed&apos;s Studio.
          </p>
          <button
            type="button"
            className="btn-primary mt-5 w-full"
            onClick={() => setSignedOut(false)}
          >
            Sign back in as Sajed
          </button>
        </div>
      </div>
    );
  }

  const state = stateQuery.data;
  const pageProps: PageProps | null = state
    ? { state, notify, go, openUpload }
    : null;

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-[var(--border)] bg-[var(--surface)] px-4 pt-safe md:flex">
        <div className="py-4">
          <Logo />
        </div>
        <button
          type="button"
          className="btn-primary w-full !py-3"
          onClick={() => openUpload()}
        >
          <Plus className="h-4 w-4" /> Upload
        </button>
        <nav className="mt-5 flex-1 overflow-y-auto pb-4" aria-label="Studio">
          {NAV.map((item) => (
            <div key={item.page}>
              {item.section && (
                <p className="mt-5 mb-1.5 px-3 text-[11px] font-extrabold tracking-widest text-[var(--dim)]">
                  {item.section}
                </p>
              )}
              <button
                type="button"
                aria-current={page === item.page ? "page" : undefined}
                className={`nav-item ${page === item.page ? "nav-item-active" : ""}`}
                onClick={() => go(item.page)}
              >
                {item.icon}
                {item.label}
              </button>
            </div>
          ))}
        </nav>
        <div className="border-t border-[var(--border)] py-3 pb-safe">
          <div className="flex items-center gap-2.5 px-2">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--peach)] text-sm font-extrabold text-[var(--accent)]">
              S
            </span>
            <span className="min-w-0 flex-1 truncate text-sm font-extrabold">
              Sajed
            </span>
            <button
              type="button"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="btn-ghost !min-h-9 !p-2"
              onClick={toggleDark}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="button"
            className="nav-item mt-1 !font-semibold text-[var(--dim)]"
            onClick={() => setSignedOut(true)}
          >
            <LogOut className="h-[18px] w-[18px]" /> Sign Out
          </button>
          <p className="px-3 pt-1 text-[11px] text-[var(--dim)]">
            Demo project • Free forever
          </p>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)] px-4 pt-safe md:hidden">
        <div className="flex items-center justify-between gap-2 py-3">
          <div className="min-w-0 flex-1">
            <Logo />
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
              className="btn-ghost !min-h-9 !p-2"
              onClick={toggleDark}
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              aria-label="Sign Out"
              className="btn-ghost !min-h-9 !p-2"
              onClick={() => setSignedOut(true)}
            >
              <LogOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="btn-primary !min-h-9 !px-3"
              onClick={() => openUpload()}
            >
              <Plus className="h-4 w-4" /> Upload
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 pt-5 pb-28 sm:px-6 md:ml-[248px] md:px-8 md:pt-7 md:pb-10">
        <div className="mx-auto max-w-6xl">
          {stateQuery.isPending && (
            <div className="card py-14 text-center">
              <RefreshCw className="spin mx-auto h-7 w-7 text-[var(--accent)]" />
              <p className="mt-3 font-bold">Loading Sajed&apos;s Studio…</p>
            </div>
          )}
          {stateQuery.isError && (
            <div className="card py-14 text-center">
              <p className="font-extrabold">Could not load the studio</p>
              <p className="mt-1 text-sm text-[var(--dim)]">
                Check your connection and try again.
              </p>
              <button
                type="button"
                className="btn-primary mt-4"
                onClick={() => stateQuery.refetch()}
              >
                Retry
              </button>
            </div>
          )}
          {pageProps && page === "home" && <Dashboard {...pageProps} />}
          {pageProps && page === "posts" && <Posts {...pageProps} />}
          {pageProps && page === "calendar" && <CalendarPage {...pageProps} />}
          {pageProps && page === "analytics" && <Analytics {...pageProps} />}
          {pageProps && page === "best-time" && <BestTime {...pageProps} />}
          {pageProps && page === "logs" && <Logs {...pageProps} />}
          {pageProps && page === "accounts" && <Accounts {...pageProps} />}
          <footer className="pt-8 pb-2 text-center text-xs font-semibold text-[var(--dim)]">
            Made by Sajed Rahman
          </footer>
        </div>
      </main>

      {/* Mobile bottom nav */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] pb-safe md:hidden"
        aria-label="Studio"
      >
        <div className="grid grid-cols-7">
          {NAV.map((item) => (
            <button
              key={item.page}
              type="button"
              aria-current={page === item.page ? "page" : undefined}
              aria-label={item.label}
              onClick={() => go(item.page)}
              className={`flex min-h-14 flex-col items-center justify-center gap-0.5 px-0.5 py-1.5 text-[10px] font-bold ${
                page === item.page
                  ? "text-[var(--accent)]"
                  : "text-[var(--dim)]"
              }`}
            >
              {item.icon}
              <span className="max-w-full truncate">
                {item.label.replace("Activity Logs", "Logs").replace("Best Time", "Best")}
              </span>
            </button>
          ))}
        </div>
      </nav>

      {uploadOpen && state && (
        <UploadModal
          accounts={state.accounts}
          prefill={prefill}
          onClose={() => setUploadOpen(false)}
          notify={notify}
          goPosts={() => go("posts")}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-md rounded-[12px] border border-[var(--border)] bg-[#2b1d12] px-4 py-3 text-center text-sm font-semibold break-words text-[#fff7ed] shadow-lg md:bottom-6"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
