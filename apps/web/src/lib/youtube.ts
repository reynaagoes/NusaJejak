import "server-only";

export interface YouTubeVideo {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  publishedAt: string;
  url: string;
  isShort: boolean;
  durationLabel?: string;
  viewCount?: number;
}

export interface YouTubeChannelData {
  title: string;
  handle: string;
  channelId: string;
  channelUrl: string;
  avatarUrl?: string;
  subscriberCount?: number;
  videoCount?: number;
  videos: YouTubeVideo[];
  source: "api" | "rss" | "none";
  setupHint?: string;
}

const DEFAULT_HANDLE = "HanyaMauTau";

/** Konversi durasi ISO-8601 (mis. PT1M24S) ke detik dan label ringkas. */
function parseDuration(iso?: string): { seconds: number; label?: string } {
  if (!iso) return { seconds: 0 };
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return { seconds: 0 };
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  const total = hours * 3600 + minutes * 60 + seconds;
  const pad = (n: number) => String(n).padStart(2, "0");
  const label = hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
  return { seconds: total, label };
}

function decodeXml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function extractTag(block: string, tag: string): string {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
  return m?.[1] ? decodeXml(m[1].trim()) : "";
}

async function fetchViaApi(apiKey: string, handle: string, channelId?: string): Promise<YouTubeChannelData> {
  const base = "https://www.googleapis.com/youtube/v3";
  const channelQuery = channelId
    ? `id=${encodeURIComponent(channelId)}`
    : `forHandle=${encodeURIComponent(handle.replace(/^@/, ""))}`;

  const chRes = await fetch(`${base}/channels?part=snippet,contentDetails,statistics&${channelQuery}&key=${encodeURIComponent(apiKey)}`, {
    next: { revalidate: 300 },
  });
  if (!chRes.ok) {
    throw new Error(`YouTube channels API returned ${chRes.status}`);
  }
  const chJson = (await chRes.json()) as {
    items?: Array<{
      id: string;
      snippet: {
        title: string;
        customUrl?: string;
        thumbnails?: { high?: { url: string }; medium?: { url: string }; default?: { url: string } };
      };
      contentDetails?: { relatedPlaylists?: { uploads?: string } };
      statistics?: { subscriberCount?: string; videoCount?: string };
    }>;
  };

  const ch = chJson.items?.[0];
  if (!ch) {
    throw new Error(`Channel @${handle} tidak ditemukan di YouTube API.`);
  }

  const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
  const resolvedHandle = ch.snippet.customUrl?.replace(/^@/, "") || handle;
  const channelUrl = `https://www.youtube.com/@${resolvedHandle}`;

  if (!uploadsId) {
    return {
      title: ch.snippet.title,
      handle: resolvedHandle,
      channelId: ch.id,
      channelUrl,
      avatarUrl: ch.snippet.thumbnails?.high?.url ?? ch.snippet.thumbnails?.medium?.url ?? ch.snippet.thumbnails?.default?.url,
      subscriberCount: ch.statistics?.subscriberCount ? Number(ch.statistics.subscriberCount) : undefined,
      videoCount: ch.statistics?.videoCount ? Number(ch.statistics.videoCount) : undefined,
      videos: [],
      source: "api",
    };
  }

  const plRes = await fetch(
    `${base}/playlistItems?part=snippet,contentDetails&maxResults=24&playlistId=${encodeURIComponent(uploadsId)}&key=${encodeURIComponent(apiKey)}`,
    { next: { revalidate: 300 } },
  );
  if (!plRes.ok) {
    throw new Error(`YouTube playlistItems API returned ${plRes.status}`);
  }
  const plJson = (await plRes.json()) as {
    items?: Array<{
      contentDetails?: { videoId?: string; videoPublishedAt?: string };
      snippet?: {
        title?: string;
        description?: string;
        publishedAt?: string;
        thumbnails?: { maxres?: { url: string }; high?: { url: string }; medium?: { url: string } };
      };
    }>;
  };

  const videoIds = (plJson.items ?? [])
    .map((item) => item.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id));

  const detailsMap = new Map<string, { duration?: string; viewCount?: string }>();
  if (videoIds.length > 0) {
    const vRes = await fetch(
      `${base}/videos?part=contentDetails,statistics&id=${encodeURIComponent(videoIds.join(","))}&key=${encodeURIComponent(apiKey)}`,
      { next: { revalidate: 300 } },
    );
    if (vRes.ok) {
      const vJson = (await vRes.json()) as {
        items?: Array<{
          id: string;
          contentDetails?: { duration?: string };
          statistics?: { viewCount?: string };
        }>;
      };
      for (const item of vJson.items ?? []) {
        detailsMap.set(item.id, {
          duration: item.contentDetails?.duration,
          viewCount: item.statistics?.viewCount,
        });
      }
    }
  }

  const videos: YouTubeVideo[] = [];
  for (const item of plJson.items ?? []) {
    const id = item.contentDetails?.videoId;
    if (!id) continue;
    const title = item.snippet?.title ?? "Video Tanpa Judul";
    const description = item.snippet?.description ?? "";
    const detail = detailsMap.get(id);
    const { seconds, label } = parseDuration(detail?.duration);
    const isShort =
      (seconds > 0 && seconds <= 65) ||
      /#shorts?\b/i.test(`${title} ${description}`);

    videos.push({
      id,
      title,
      description,
      thumbnailUrl:
        item.snippet?.thumbnails?.maxres?.url ??
        item.snippet?.thumbnails?.high?.url ??
        item.snippet?.thumbnails?.medium?.url ??
        `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      publishedAt: item.contentDetails?.videoPublishedAt ?? item.snippet?.publishedAt ?? "",
      url: isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
      isShort,
      ...(label ? { durationLabel: label } : {}),
      ...(detail?.viewCount ? { viewCount: Number(detail.viewCount) } : {}),
    });
  }

  return {
    title: ch.snippet.title,
    handle: resolvedHandle,
    channelId: ch.id,
    channelUrl,
    avatarUrl: ch.snippet.thumbnails?.high?.url ?? ch.snippet.thumbnails?.medium?.url ?? ch.snippet.thumbnails?.default?.url,
    subscriberCount: ch.statistics?.subscriberCount ? Number(ch.statistics.subscriberCount) : undefined,
    videoCount: ch.statistics?.videoCount ? Number(ch.statistics.videoCount) : undefined,
    videos,
    source: "api",
  };
}

async function fetchViaRss(channelId: string, handle: string): Promise<YouTubeChannelData> {
  const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`, {
    next: { revalidate: 300 },
  });
  if (!res.ok) {
    throw new Error(`YouTube RSS feed returned ${res.status}`);
  }
  const xml = await res.text();
  const title = extractTag(xml, "title") || "Hanya Mau Tau";
  const entries = xml.match(/<entry>[\s\S]*?<\/entry>/g) ?? [];

  const videos: YouTubeVideo[] = entries
    .map((entry) => {
      const id = extractTag(entry, "yt:videoId");
      if (!id) return null;
      const vidTitle = extractTag(entry, "title") || "Video Tanpa Judul";
      const description = extractTag(entry, "media:description");
      const publishedAt = extractTag(entry, "published");
      const linkMatch = entry.match(/<link[^>]+href="([^"]+)"/);
      const rawUrl = linkMatch?.[1] ?? `https://www.youtube.com/watch?v=${id}`;
      const isShort = rawUrl.includes("/shorts/") || /#shorts?\b/i.test(`${vidTitle} ${description}`);

      return {
        id,
        title: vidTitle,
        description,
        thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        publishedAt,
        url: isShort ? `https://www.youtube.com/shorts/${id}` : `https://www.youtube.com/watch?v=${id}`,
        isShort,
      } satisfies YouTubeVideo;
    })
    .filter((v): v is YouTubeVideo => v !== null);

  return {
    title,
    handle,
    channelId,
    channelUrl: `https://www.youtube.com/@${handle}`,
    videos,
    source: "rss",
  };
}

export async function getYouTubeChannelData(): Promise<YouTubeChannelData> {
  const handle = (process.env.YOUTUBE_HANDLE || DEFAULT_HANDLE).replace(/^@/, "");
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  const channelId = process.env.YOUTUBE_CHANNEL_ID?.trim();
  const channelUrl = `https://www.youtube.com/@${handle}`;

  if (apiKey) {
    try {
      return await fetchViaApi(apiKey, handle, channelId || undefined);
    } catch (err) {
      console.error("[youtube] gagal memuat lewat YouTube Data API v3:", err);
      if (channelId) {
        try {
          return await fetchViaRss(channelId, handle);
        } catch (rssErr) {
          console.error("[youtube] gagal memuat fallback RSS:", rssErr);
        }
      }
      return {
        title: "Hanya Mau Tau",
        handle,
        channelId: channelId ?? "",
        channelUrl,
        videos: [],
        source: "none",
        setupHint: "YOUTUBE_API_KEY terdeteksi, tetapi permintaan ke YouTube Data API v3 gagal. Pastikan API key valid dan YouTube Data API v3 sudah aktif di Google Cloud Console.",
      };
    }
  }

  if (channelId) {
    try {
      return await fetchViaRss(channelId, handle);
    } catch (err) {
      console.error("[youtube] gagal memuat RSS channel:", err);
      return {
        title: "Hanya Mau Tau",
        handle,
        channelId,
        channelUrl,
        videos: [],
        source: "none",
        setupHint: "Feed RSS YouTube tidak dapat dimuat. Pastikan YOUTUBE_CHANNEL_ID benar (format UC...).",
      };
    }
  }

  return {
    title: "Hanya Mau Tau",
    handle,
    channelId: "",
    channelUrl,
    videos: [],
    source: "none",
    setupHint: "Tambahkan YOUTUBE_API_KEY (disarankan) atau YOUTUBE_CHANNEL_ID di file .env lalu restart server web agar video & Shorts @HanyaMauTau tampil otomatis.",
  };
}
