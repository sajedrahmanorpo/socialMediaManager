/**
 * Demo data layer for Sajed's Studio.
 *
 * This is a showcase project: there is no real backend and nothing is
 * really posted to Facebook / Instagram / YouTube / TikTok. All state
 * lives in the browser's localStorage, seeded once with demo data, and
 * every action below mirrors what a real API would do (publish, schedule,
 * skip, retry, sync metrics, connect/disconnect, ...).
 *
 * To reset the demo, clear localStorage for this site and reload.
 */

export type Platform = "facebook" | "instagram" | "youtube" | "tiktok";
export type PlatformStatus =
  | "live"
  | "scheduled"
  | "skipped"
  | "failed"
  | "draft";

export interface PlatformRow {
  platform: Platform;
  status: PlatformStatus;
  views: number;
  likes: number;
  comments: number;
  shares: number;
  publishedAt: string | null;
  url: string;
}

export interface Post {
  id: number;
  title: string;
  caption: string;
  hashtags: string;
  fileName: string;
  fileSizeMb: number;
  compressedMb: number;
  durationSec: number;
  hue: number;
  status: "published" | "scheduled" | "draft";
  scheduledAt: string | null;
  autoCompress: boolean;
  autoDelete: boolean;
  cleaned: boolean;
  createdAt: string;
  platforms: PlatformRow[];
}

export interface Account {
  platform: Platform;
  handle: string;
  connected: boolean;
  note: string;
}

export interface LogEntry {
  id: number;
  kind: string;
  message: string;
  platform: string | null;
  createdAt: string;
}

export interface State {
  posts: Post[];
  accounts: Account[];
  logs: LogEntry[];
  autoDeletedMb: number;
}

interface Stored extends State {
  nextPostId: number;
  nextLogId: number;
}

const PLATFORMS: Platform[] = ["facebook", "instagram", "youtube", "tiktok"];
const PLATFORM_NAME: Record<Platform, string> = {
  facebook: "Facebook Reels",
  instagram: "Instagram Reels",
  youtube: "YouTube Shorts",
  tiktok: "TikTok",
};
const INITIAL_VIEWS: Record<Platform, number> = {
  facebook: 14,
  instagram: 19,
  youtube: 23,
  tiktok: 31,
};
const STORAGE_KEY = "sajed-studio-v1";

function demoUrl(platform: Platform, postId: number): string {
  switch (platform) {
    case "facebook":
      return `https://www.facebook.com/reel/studio-demo-${postId}`;
    case "instagram":
      return `https://www.instagram.com/reel/studio-demo-${postId}/`;
    case "youtube":
      return `https://www.youtube.com/shorts/studio-demo-${postId}`;
    case "tiktok":
      return `https://www.tiktok.com/@sajed.creates/video/studio-demo-${postId}`;
  }
}

type SeedPlatform = {
  platform: Platform;
  status: PlatformStatus;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
};
const live = (
  platform: Platform,
  views: number,
  likes: number,
  comments: number,
  shares: number,
): SeedPlatform => ({ platform, status: "live", views, likes, comments, shares });
const sched = (platform: Platform): SeedPlatform => ({
  platform,
  status: "scheduled",
});

function seed(): Stored {
  const now = new Date();
  const at = (days: number, hour: number, minute: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  const accounts: Account[] = [
    {
      platform: "facebook",
      handle: "Sajed Rahman",
      connected: true,
      note: "Facebook Pages API (Meta) — 1 target Page for Reels + Views. Long-lived token, checked weekly.",
    },
    {
      platform: "instagram",
      handle: "@sajed.creates",
      connected: true,
      note: "Instagram API with Instagram Login — Direct Reels publishing + Insights. Long-lived token, checked weekly.",
    },
    {
      platform: "youtube",
      handle: "Sajed Rahman",
      connected: true,
      note: "YouTube Data API v3 — Shorts + Custom Thumbnail + Views Sync. Auto-refresh active.",
    },
    {
      platform: "tiktok",
      handle: "Sajed Rahman",
      connected: true,
      note: "TikTok Content Posting API v2 (Mode: INBOX_DRAFT). Auto-refresh active.",
    },
  ];

  const seedPosts: {
    title: string;
    caption: string;
    hashtags: string;
    fileName: string;
    size: number;
    duration: number;
    hue: number;
    status: Post["status"];
    daysFromNow: number;
    hour: number;
    minute: number;
    cleaned: boolean;
    platforms: SeedPlatform[];
  }[] = [
    {
      title: "Jetpack Compose-এ ৩০ সেকেন্ডে সুন্দর UI",
      caption: "Compose দিয়ে ঝটপট সুন্দর কার্ড UI — পুরো কোড কমেন্টে!",
      hashtags: "#AndroidDev #JetpackCompose #Kotlin #CodingBangla",
      fileName: "compose-ui-30s.mp4",
      size: 86.4, duration: 42, hue: 24, status: "published",
      daysFromNow: -11, hour: 21, minute: 0, cleaned: true,
      platforms: [
        live("facebook", 12400, 842, 96, 41),
        live("instagram", 18900, 1320, 118, 63),
        live("youtube", 24700, 1890, 204, 88),
        live("tiktok", 31200, 2640, 231, 140),
      ],
    },
    {
      title: "Rangpur-er sokal — Chiklee beel sunrise vlog",
      caption: "ভোরের রংপুর, কুয়াশা আর এক কাপ চা।",
      hashtags: "#Rangpur #Bangladesh #Vlog #Sunrise",
      fileName: "rangpur-sunrise.mp4",
      size: 124.0, duration: 58, hue: 150, status: "published",
      daysFromNow: -9, hour: 20, minute: 30, cleaned: true,
      platforms: [
        live("facebook", 8600, 612, 74, 29),
        live("instagram", 11200, 940, 88, 35),
        live("youtube", 9800, 721, 63, 22),
        live("tiktok", 15400, 1180, 97, 54),
      ],
    },
    {
      title: "5 Kotlin tricks every Android dev should know",
      caption: "Number 3 saved me hours every single week.",
      hashtags: "#Kotlin #Android #Programming #DevTips",
      fileName: "kotlin-tricks.mp4",
      size: 64.2, duration: 37, hue: 210, status: "published",
      daysFromNow: -7, hour: 19, minute: 30, cleaned: true,
      platforms: [
        live("facebook", 5400, 388, 41, 18),
        live("instagram", 7300, 564, 52, 21),
        live("youtube", 16800, 1245, 143, 67),
        live("tiktok", 9200, 733, 58, 26),
      ],
    },
    {
      title: "আমার ডেস্ক সেটআপ ট্যুর ২০২৬",
      caption: "ছোট্ট ডেস্ক, বড় স্বপ্ন — পুরো সেটআপ এক মিনিটে।",
      hashtags: "#DeskSetup #DeveloperLife #Bangladesh",
      fileName: "desk-setup-tour.mp4",
      size: 98.7, duration: 49, hue: 280, status: "published",
      daysFromNow: -5, hour: 22, minute: 15, cleaned: false,
      platforms: [
        live("facebook", 3900, 274, 33, 9),
        live("instagram", 6100, 512, 47, 14),
        live("youtube", 7200, 498, 51, 17),
        { platform: "tiktok", status: "failed" },
      ],
    },
    {
      title: "Build a to-do app in 60 seconds",
      caption: "Full Compose to-do app, start to finish, one minute.",
      hashtags: "#AndroidDev #Compose #BuildInPublic",
      fileName: "todo-app-60s.mp4",
      size: 112.5, duration: 60, hue: 16, status: "published",
      daysFromNow: -3, hour: 21, minute: 0, cleaned: true,
      platforms: [
        live("facebook", 6700, 445, 58, 24),
        { platform: "instagram", status: "skipped" },
        live("youtube", 13400, 986, 112, 49),
        live("tiktok", 11800, 902, 76, 38),
      ],
    },
    {
      title: "Compose animation masterclass — part 1",
      caption: "animate*AsState দিয়ে মসৃণ অ্যানিমেশন, সহজভাবে।",
      hashtags: "#JetpackCompose #Animation #Kotlin",
      fileName: "compose-animation-p1.mp4",
      size: 78.3, duration: 44, hue: 330, status: "published",
      daysFromNow: -1, hour: 20, minute: 0, cleaned: true,
      platforms: [
        live("facebook", 2100, 156, 19, 6),
        live("instagram", 3400, 289, 24, 9),
        live("youtube", 5600, 431, 47, 19),
        live("tiktok", 4800, 367, 31, 12),
      ],
    },
    {
      title: "Room database crash course",
      caption: "Offline-first Android app — Room দিয়ে শুরু থেকে শেষ।",
      hashtags: "#Android #RoomDB #Kotlin #Tutorial",
      fileName: "room-crash-course.mp4",
      size: 92.0, duration: 55, hue: 190, status: "scheduled",
      daysFromNow: 1, hour: 21, minute: 0, cleaned: false,
      platforms: [sched("facebook"), sched("instagram"), sched("youtube"), sched("tiktok")],
    },
    {
      title: "ঢাকা থেকে রংপুর — ট্রেন জার্নি",
      caption: "জানালার পাশের সিট, সবুজ মাঠ আর লম্বা পথ।",
      hashtags: "#TrainJourney #Bangladesh #Travel",
      fileName: "dhaka-rangpur-train.mp4",
      size: 143.0, duration: 59, hue: 120, status: "scheduled",
      daysFromNow: 3, hour: 19, minute: 30, cleaned: false,
      platforms: [sched("facebook"), sched("youtube"), sched("tiktok")],
    },
    {
      title: "Portfolio website behind the scenes",
      caption: "How I built and shipped my portfolio site.",
      hashtags: "#WebDev #Portfolio #BuildInPublic",
      fileName: "portfolio-bts.mp4",
      size: 67.0, duration: 47, hue: 45, status: "scheduled",
      daysFromNow: 6, hour: 22, minute: 15, cleaned: false,
      platforms: [sched("facebook"), sched("instagram"), sched("youtube"), sched("tiktok")],
    },
    {
      title: "Untitled screen recording",
      caption: "",
      hashtags: "",
      fileName: "screen-recording-draft.mp4",
      size: 54.0, duration: 33, hue: 260, status: "draft",
      daysFromNow: -2, hour: 16, minute: 40, cleaned: false,
      platforms: [
        { platform: "facebook", status: "draft" },
        { platform: "instagram", status: "draft" },
      ],
    },
  ];

  const posts: Post[] = seedPosts.map((s, i) => {
    const id = i + 1;
    const when = at(s.daysFromNow, s.hour, s.minute);
    return {
      id,
      title: s.title,
      caption: s.caption,
      hashtags: s.hashtags,
      fileName: s.fileName,
      fileSizeMb: s.size,
      compressedMb: Math.round(s.size * 0.62 * 10) / 10,
      durationSec: s.duration,
      hue: s.hue,
      status: s.status,
      scheduledAt: s.status === "scheduled" ? when.toISOString() : null,
      autoCompress: true,
      autoDelete: true,
      cleaned: s.cleaned,
      createdAt: (s.status === "scheduled" ? at(-1, 18, 5) : when).toISOString(),
      platforms: s.platforms.map((p) => ({
        platform: p.platform,
        status: p.status,
        views: p.views ?? 0,
        likes: p.likes ?? 0,
        comments: p.comments ?? 0,
        shares: p.shares ?? 0,
        publishedAt: p.status === "live" ? when.toISOString() : null,
        url: p.status === "live" ? demoUrl(p.platform, id) : "",
      })),
    };
  });

  const logSeed: [string, string, Platform | null, Date][] = [
    ["publish", "Published “Compose animation masterclass — part 1” to YouTube Shorts", "youtube", at(-1, 20, 1)],
    ["auto-delete", "Cloud file auto-deleted after publish — freed 48.5 MB", null, at(-1, 20, 2)],
    ["schedule", "Scheduled “Room database crash course” for tomorrow, 9:00 PM", null, at(-1, 18, 5)],
    ["skip", "Skipped Instagram Reels for “Build a to-do app in 60 seconds” — post later", "instagram", at(-3, 21, 1)],
    ["publish", "Published “Build a to-do app in 60 seconds” to TikTok", "tiktok", at(-3, 21, 1)],
    ["failed", "TikTok upload failed for “আমার ডেস্ক সেটআপ ট্যুর ২০২৬” — retry available", "tiktok", at(-5, 22, 17)],
    ["publish", "Published “আমার ডেস্ক সেটআপ ট্যুর ২০২৬” to Instagram Reels", "instagram", at(-5, 22, 16)],
    ["sync", "Synced live metrics across 4 platforms", null, at(-2, 9, 12)],
    ["compress", "Auto-compressed kotlin-tricks.mp4: 64.2 MB → 39.8 MB (quality kept)", null, at(-7, 19, 29)],
    ["connect", "Connected TikTok account Sajed Rahman", "tiktok", at(-12, 11, 20)],
    ["connect", "Connected YouTube Shorts account Sajed Rahman", "youtube", at(-12, 11, 14)],
    ["connect", "Connected Instagram Reels account @sajed.creates", "instagram", at(-12, 11, 9)],
    ["connect", "Connected Facebook Reels account Sajed Rahman", "facebook", at(-12, 11, 3)],
  ];
  const logs: LogEntry[] = logSeed.map(([kind, message, platform, when], i) => ({
    id: i + 1,
    kind,
    message,
    platform,
    createdAt: when.toISOString(),
  }));

  return {
    posts,
    accounts,
    logs,
    autoDeletedMb: 486.4,
    nextPostId: posts.length + 1,
    nextLogId: logs.length + 1,
  };
}

function load(): Stored {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Stored;
      if (Array.isArray(parsed.posts) && Array.isArray(parsed.accounts)) {
        return parsed;
      }
    }
  } catch {
    // Corrupt storage falls through to a fresh seed.
  }
  const fresh = seed();
  save(fresh);
  return fresh;
}

function save(state: Stored) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage full/blocked: the in-memory state still works for the session.
  }
}

function addLog(
  state: Stored,
  kind: string,
  message: string,
  platform: Platform | null,
) {
  state.logs.push({
    id: state.nextLogId++,
    kind,
    message,
    platform,
    createdAt: new Date().toISOString(),
  });
}

function maybeClean(state: Stored, post: Post) {
  if (post.cleaned || !post.autoDelete) return;
  const blocked = post.platforms.some(
    (r) => r.status === "failed" || r.status === "scheduled" || r.status === "draft",
  );
  const anyLive = post.platforms.some((r) => r.status === "live");
  if (blocked || !anyLive) return;
  post.cleaned = true;
  state.autoDeletedMb =
    Math.round((state.autoDeletedMb + post.compressedMb) * 10) / 10;
  addLog(
    state,
    "auto-delete",
    `Cloud file auto-deleted after publish — freed ${post.compressedMb.toFixed(1)} MB (“${post.title}”)`,
    null,
  );
}

function publicState(state: Stored): State {
  return {
    posts: state.posts
      .slice()
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          b.id - a.id,
      )
      .map((p) => ({
        ...p,
        platforms: p.platforms
          .slice()
          .sort(
            (a, b) => PLATFORMS.indexOf(a.platform) - PLATFORMS.indexOf(b.platform),
          ),
      })),
    accounts: PLATFORMS.map(
      (platform) =>
        state.accounts.find((a) => a.platform === platform) ?? {
          platform,
          handle: "Sajed Rahman",
          connected: false,
          note: "",
        },
    ),
    logs: state.logs
      .slice()
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() ||
          b.id - a.id,
      )
      .slice(0, 120),
    autoDeletedMb: Math.round(state.autoDeletedMb * 10) / 10,
  };
}

function findPost(state: Stored, id: number): Post {
  const post = state.posts.find((p) => p.id === id);
  if (!post) throw new Error("Post not found.");
  return post;
}

export const api = {
  async getState(_args: Record<string, never>): Promise<State> {
    return publicState(load());
  },

  async createPost(args: {
    title: string;
    caption: string;
    hashtags: string;
    fileName: string;
    fileSizeMb: number;
    durationSec: number;
    mode: "publish" | "schedule" | "draft";
    scheduledAt: string | null;
    autoCompress: boolean;
    autoDelete: boolean;
    platforms: { platform: Platform; skip: boolean }[];
  }): Promise<{
    id: number;
    results: { platform: Platform; status: PlatformStatus }[];
  }> {
    const state = load();
    const title = args.title.trim();
    if (!title) throw new Error("Give the video a title first.");
    const choices = [
      ...new Map(args.platforms.map((c) => [c.platform, c])).values(),
    ];
    if (choices.length === 0) throw new Error("Select at least one platform.");
    if (args.mode !== "draft" && choices.every((c) => c.skip)) {
      throw new Error(
        "Every platform is skipped — unskip at least one, or save as a draft.",
      );
    }
    const scheduledDate =
      args.mode === "schedule" && args.scheduledAt
        ? new Date(args.scheduledAt)
        : null;
    if (args.mode === "schedule") {
      if (!scheduledDate || Number.isNaN(scheduledDate.getTime())) {
        throw new Error("Pick a date and time for the schedule first.");
      }
      if (scheduledDate.getTime() <= Date.now()) {
        throw new Error("Schedule time must be in the future.");
      }
      if (scheduledDate.getTime() > Date.now() + 31 * 86400000) {
        throw new Error("You can schedule up to 1 month ahead.");
      }
    }
    const compressed = args.autoCompress
      ? Math.round(args.fileSizeMb * 0.62 * 10) / 10
      : args.fileSizeMb;
    const post: Post = {
      id: state.nextPostId++,
      title,
      caption: args.caption,
      hashtags: args.hashtags,
      fileName: args.fileName || "video.mp4",
      fileSizeMb: args.fileSizeMb,
      compressedMb: compressed,
      durationSec: args.durationSec,
      hue:
        (title.split("").reduce((sum, ch) => sum + ch.charCodeAt(0), 0) * 37) %
        360,
      status:
        args.mode === "publish"
          ? "published"
          : args.mode === "schedule"
            ? "scheduled"
            : "draft",
      scheduledAt: scheduledDate ? scheduledDate.toISOString() : null,
      autoCompress: args.autoCompress,
      autoDelete: args.autoDelete,
      cleaned: false,
      createdAt: new Date().toISOString(),
      platforms: [],
    };
    state.posts.push(post);
    if (args.autoCompress) {
      addLog(
        state,
        "compress",
        `Auto-compressed ${post.fileName}: ${args.fileSizeMb.toFixed(1)} MB → ${compressed.toFixed(1)} MB (quality kept)`,
        null,
      );
    }
    const results: { platform: Platform; status: PlatformStatus }[] = [];
    for (const choice of choices) {
      const connected =
        state.accounts.find((a) => a.platform === choice.platform)
          ?.connected ?? false;
      let status: PlatformStatus;
      if (choice.skip) status = "skipped";
      else if (args.mode === "draft") status = "draft";
      else if (args.mode === "schedule") status = "scheduled";
      else if (!connected) status = "failed";
      else status = "live";
      results.push({ platform: choice.platform, status });
      post.platforms.push({
        platform: choice.platform,
        status,
        views: status === "live" ? INITIAL_VIEWS[choice.platform] : 0,
        likes: status === "live" ? 2 : 0,
        comments: 0,
        shares: 0,
        publishedAt: status === "live" ? new Date().toISOString() : null,
        url: status === "live" ? demoUrl(choice.platform, post.id) : "",
      });
      if (status === "live") {
        addLog(state, "publish", `Published “${title}” to ${PLATFORM_NAME[choice.platform]}`, choice.platform);
      } else if (status === "skipped") {
        addLog(state, "skip", `Skipped ${PLATFORM_NAME[choice.platform]} for “${title}” — post later`, choice.platform);
      } else if (status === "failed") {
        addLog(state, "failed", `${PLATFORM_NAME[choice.platform]} is disconnected — “${title}” failed there, retry available`, choice.platform);
      }
    }
    if (args.mode === "schedule" && scheduledDate) {
      addLog(
        state,
        "schedule",
        `Scheduled “${title}” for ${scheduledDate.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`,
        null,
      );
    }
    if (args.mode === "draft") addLog(state, "draft", `Saved draft “${title}”`, null);
    if (args.mode === "publish") maybeClean(state, post);
    save(state);
    return { id: post.id, results };
  },

  async publishNow(args: { id: number }): Promise<{ ok: boolean }> {
    const state = load();
    const post = findPost(state, args.id);
    if (post.status === "published") {
      throw new Error("This post is already published.");
    }
    for (const row of post.platforms) {
      if (row.status !== "scheduled" && row.status !== "draft") continue;
      const connected =
        state.accounts.find((a) => a.platform === row.platform)?.connected ??
        false;
      row.status = connected ? "live" : "failed";
      row.views = connected ? INITIAL_VIEWS[row.platform] : 0;
      row.likes = connected ? 2 : 0;
      row.publishedAt = connected ? new Date().toISOString() : null;
      row.url = connected ? demoUrl(row.platform, post.id) : "";
      addLog(
        state,
        connected ? "publish" : "failed",
        connected
          ? `Published “${post.title}” to ${PLATFORM_NAME[row.platform]}`
          : `${PLATFORM_NAME[row.platform]} is disconnected — “${post.title}” failed there, retry available`,
        row.platform,
      );
    }
    post.status = "published";
    post.scheduledAt = null;
    maybeClean(state, post);
    save(state);
    return { ok: true };
  },

  async retryPlatform(args: {
    postId: number;
    platform: Platform;
  }): Promise<{ ok: boolean }> {
    const state = load();
    const account = state.accounts.find((a) => a.platform === args.platform);
    if (!account || !account.connected) {
      throw new Error(
        `${PLATFORM_NAME[args.platform]} is disconnected. Reconnect it in Accounts, then retry.`,
      );
    }
    const post = findPost(state, args.postId);
    const row = post.platforms.find((r) => r.platform === args.platform);
    if (!row) throw new Error("That platform is not part of this post.");
    if (row.status !== "failed" && row.status !== "skipped") {
      throw new Error(
        row.status === "live"
          ? `Already live on ${PLATFORM_NAME[args.platform]}.`
          : `Nothing to retry on ${PLATFORM_NAME[args.platform]} yet.`,
      );
    }
    row.status = "live";
    row.views += INITIAL_VIEWS[args.platform];
    row.likes += 2;
    row.publishedAt = new Date().toISOString();
    row.url = demoUrl(args.platform, post.id);
    if (post.status !== "published") {
      post.status = "published";
      post.scheduledAt = null;
    }
    addLog(
      state,
      "retry",
      `Retry succeeded — “${post.title}” is now live on ${PLATFORM_NAME[args.platform]}`,
      args.platform,
    );
    maybeClean(state, post);
    save(state);
    return { ok: true };
  },

  async skipPlatform(args: {
    postId: number;
    platform: Platform;
  }): Promise<{ ok: boolean }> {
    const state = load();
    const post = findPost(state, args.postId);
    const row = post.platforms.find((r) => r.platform === args.platform);
    if (!row) throw new Error("That platform is not part of this post.");
    if (row.status !== "failed" && row.status !== "scheduled") {
      throw new Error(
        row.status === "live"
          ? `Already live on ${PLATFORM_NAME[args.platform]} — it cannot be skipped.`
          : `Nothing to skip on ${PLATFORM_NAME[args.platform]}.`,
      );
    }
    row.status = "skipped";
    addLog(
      state,
      "skip",
      `Skipped ${PLATFORM_NAME[args.platform]} for “${post.title}” — post later`,
      args.platform,
    );
    maybeClean(state, post);
    save(state);
    return { ok: true };
  },

  async updatePost(args: {
    id: number;
    title: string;
    caption: string;
    hashtags: string;
    scheduledAt: string | null;
  }): Promise<{ ok: boolean }> {
    const state = load();
    const post = findPost(state, args.id);
    const title = args.title.trim();
    if (!title) throw new Error("Title cannot be empty.");
    if (post.status === "scheduled" && args.scheduledAt) {
      const when = new Date(args.scheduledAt);
      if (Number.isNaN(when.getTime())) {
        throw new Error("That schedule date is not valid.");
      }
      if (when.getTime() <= Date.now()) {
        throw new Error("Schedule time must be in the future.");
      }
      if (when.getTime() > Date.now() + 31 * 86400000) {
        throw new Error("You can schedule up to 1 month ahead.");
      }
      post.scheduledAt = when.toISOString();
    }
    post.title = title;
    post.caption = args.caption;
    post.hashtags = args.hashtags;
    addLog(state, "edit", `Edited post “${title}”`, null);
    save(state);
    return { ok: true };
  },

  async deletePost(args: { id: number }): Promise<{ ok: boolean }> {
    const state = load();
    const post = findPost(state, args.id);
    state.posts = state.posts.filter((p) => p.id !== args.id);
    addLog(state, "delete", `Deleted post “${post.title}”`, null);
    save(state);
    return { ok: true };
  },

  async syncViews(
    _args: Record<string, never>,
  ): Promise<{ addedViews: number }> {
    const state = load();
    let added = 0;
    let rowIndex = 0;
    for (const post of state.posts) {
      for (const row of post.platforms) {
        rowIndex++;
        if (row.status !== "live") continue;
        const bump = Math.max(1, Math.round(row.views * 0.004)) + (rowIndex % 7);
        added += bump;
        row.views += bump;
        row.likes += rowIndex % 3;
        row.comments += rowIndex % 5 === 0 ? 1 : 0;
      }
    }
    addLog(state, "sync", "Synced live metrics across 4 platforms", null);
    save(state);
    return { addedViews: added };
  },

  async toggleAccount(args: {
    platform: Platform;
    connected: boolean;
  }): Promise<{ ok: boolean }> {
    const state = load();
    const account = state.accounts.find((a) => a.platform === args.platform);
    if (account) account.connected = args.connected;
    addLog(
      state,
      args.connected ? "connect" : "disconnect",
      `${args.connected ? "Connected" : "Disconnected"} ${PLATFORM_NAME[args.platform]} account ${account?.handle ?? ""}`.trim(),
      args.platform,
    );
    save(state);
    return { ok: true };
  },

  async testTelegram(
    _args: Record<string, never>,
  ): Promise<{ message: string }> {
    const state = load();
    addLog(
      state,
      "alert",
      "Telegram alert test sent — alerts are not configured in this demo project",
      null,
    );
    save(state);
    return {
      message:
        "Test ping logged. Telegram alerts are not configured in this demo project.",
    };
  },

  async changePassword(args: { password: string }): Promise<{ ok: boolean }> {
    if (args.password.length < 8) {
      throw new Error("Password must be at least 8 characters.");
    }
    const state = load();
    addLog(state, "account", "Studio password changed", null);
    save(state);
    return { ok: true };
  },
};
