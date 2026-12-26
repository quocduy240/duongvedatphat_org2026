import type { ArticleEntity } from './entities';

export interface VideoChapterItem {
  timeLabel: string;
  seconds: number;
  title: string;
  summary: string;
}

export interface StandardizedVideoSeo {
  videoId: string;
  seoTitle: string;
  seoDescription: string;
  speaker: string;
  channelName: string;
  watchUrl: string;
  embedBaseUrl: string;
  durationIso: string;
  durationLabel: string;
  chapters: VideoChapterItem[];
  source: 'custom_block' | 'catalog' | 'auto_fallback';
}

const VIDEO_BLOCK_REGEX = /:::video-timeline\s*\n([\s\S]*?)\n:::/i;

/**
 * Extracts a clean 11-character YouTube video ID from either a raw ID or full YouTube URL.
 */
export function extractYouTubeVideoId(input: string | null | undefined): string | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;

  const patterns = [
    /[?&]v=([A-Za-z0-9_-]{11})/,
    /youtu\.be\/([A-Za-z0-9_-]{11})/,
    /youtube(?:-nocookie)?\.com\/embed\/([A-Za-z0-9_-]{11})/,
    /youtube\.com\/shorts\/([A-Za-z0-9_-]{11})/,
  ];
  for (const rx of patterns) {
    const m = rx.exec(trimmed);
    if (m?.[1]) return m[1];
  }
  return trimmed;
}

/**
 * Parses timestamps like "03:15", "3:15", or "1:02:30" into integer seconds.
 */
export function parseTimestampToSeconds(label: string): number | null {
  const clean = label.trim();
  const match = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/.exec(clean);
  if (!match) return null;
  const hours = match[1] ? Number(match[1]) : 0;
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);
  if (minutes >= 60 || seconds >= 60) return null;
  return hours * 3600 + minutes * 60 + seconds;
}

/**
 * Formats integer seconds cleanly into MM:SS or H:MM:SS.
 */
export function formatSecondsToTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

/**
 * Parses lines in the standardized timeline format:
 *   00:00 | Tiêu đề ý chính | Mô tả ngắn gọn cho khách xem nhanh
 */
export function parseChapterLines(rawText: string): VideoChapterItem[] {
  const items: VideoChapterItem[] = [];
  const lines = rawText
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines) {
    const cleanLine = line.replace(/^[-*]\s+/, '').trim();
    const pipeParts = cleanLine.split('|').map((p) => p.trim());
    if (pipeParts.length >= 2) {
      const secs = parseTimestampToSeconds(pipeParts[0]);
      if (secs !== null && pipeParts[1]) {
        items.push({
          timeLabel: formatSecondsToTimestamp(secs),
          seconds: secs,
          title: pipeParts[1],
          summary: pipeParts[2] || '',
        });
        continue;
      }
    }

    // Also accept simple "03:15 - Tiêu đề ý chính" pasted from YouTube descriptions
    const dashMatch = /^((?:\d{1,2}:)?\d{1,2}:\d{2})\s*[-–—:]\s*(.+)$/.exec(cleanLine);
    if (dashMatch) {
      const secs = parseTimestampToSeconds(dashMatch[1]);
      if (secs !== null) {
        items.push({
          timeLabel: formatSecondsToTimestamp(secs),
          seconds: secs,
          title: dashMatch[2].trim(),
          summary: '',
        });
      }
    }
  }

  return items.sort((a, b) => a.seconds - b.seconds);
}

export function formatChaptersToLines(chapters: ReadonlyArray<VideoChapterItem>): string {
  return chapters
    .map((ch) =>
      ch.summary
        ? `${ch.timeLabel} | ${ch.title} | ${ch.summary}`
        : `${ch.timeLabel} | ${ch.title}`
    )
    .join('\n');
}

export interface ParsedVideoTimelineBlock {
  seoTitle: string;
  seoDescription: string;
  durationLabel: string;
  durationIso: string;
  chapters: VideoChapterItem[];
}

/**
 * Extracts standardized `:::video-timeline ... :::` metadata block from article markdown.
 * This allows any future video added in Admin CMS to persist SEO title & timeline chapters
 * cleanly inside existing D1 storage without schema breakage.
 */
export function parseVideoTimelineBlock(markdown: string): ParsedVideoTimelineBlock | null {
  const match = VIDEO_BLOCK_REGEX.exec(markdown.replace(/\r\n/g, '\n'));
  if (!match) return null;

  let seoTitle = '';
  let seoDescription = '';
  let durationLabel = '';
  let durationIso = '';
  const chapterLines: string[] = [];

  for (const rawLine of match[1].split('\n')) {
    const line = rawLine.trim();
    if (!line) continue;
    if (/^title\s*:/i.test(line)) {
      seoTitle = line.replace(/^title\s*:/i, '').trim();
    } else if (/^description\s*:/i.test(line)) {
      seoDescription = line.replace(/^description\s*:/i, '').trim();
    } else if (/^duration\s*:/i.test(line)) {
      durationLabel = line.replace(/^duration\s*:/i, '').trim();
    } else if (/^duration_iso\s*:/i.test(line)) {
      durationIso = line.replace(/^duration_iso\s*:/i, '').trim();
    } else {
      chapterLines.push(line);
    }
  }

  const chapters = parseChapterLines(chapterLines.join('\n'));
  if (!seoTitle && chapters.length === 0) return null;

  return {
    seoTitle,
    seoDescription,
    durationLabel,
    durationIso,
    chapters,
  };
}

/**
 * Strips the `:::video-timeline ... :::` block before rendering article prose.
 */
export function stripVideoTimelineBlock(markdown: string): string {
  return markdown.replace(/\r\n/g, '\n').replace(VIDEO_BLOCK_REGEX, '').trim();
}

/**
 * Upserts a standardized `:::video-timeline ... :::` block into article markdown (used by Admin CMS).
 */
export function upsertVideoTimelineBlock(
  markdown: string,
  config: {
    seoTitle: string;
    seoDescription?: string;
    durationLabel?: string;
    chapters: ReadonlyArray<VideoChapterItem>;
  }
): string {
  const cleanBody = stripVideoTimelineBlock(markdown);
  const title = config.seoTitle.trim();
  const desc = (config.seoDescription || '').trim();
  const durationLabel = (config.durationLabel || '').trim();
  const chapters = config.chapters.filter((c) => c.title.trim().length > 0);

  if (!title && chapters.length === 0) {
    return cleanBody;
  }

  const lines: string[] = [':::video-timeline'];
  if (title) lines.push(`title: ${title}`);
  if (desc) lines.push(`description: ${desc}`);
  if (durationLabel) lines.push(`duration: ${durationLabel}`);
  if (chapters.length > 0) {
    lines.push(formatChaptersToLines(chapters));
  }
  lines.push(':::');

  return `${lines.join('\n')}\n\n${cleanBody}`.trim();
}

interface CatalogVideoEntry {
  seoTitle: string;
  seoDescription: string;
  durationIso: string;
  durationLabel: string;
  chapters: VideoChapterItem[];
}

/**
 * Curated SEO-standardized video titles & timeline chapters for Hòa thượng Thích Huyền Diệu's
 * embedded videos from "Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official".
 * Keyed by either `articleSlug` (article-specific angle) or `youtubeVideoId` (shared fallback).
 */
export const THAY_HUYEN_DIEU_VIDEO_CATALOG: Record<string, CatalogVideoEntry> = {
  'mat-phap-thanh-cong-an-lac-thay-huyen-dieu': {
    seoTitle:
      'Mật Pháp Chuyển Hóa Vận Mệnh & Bí Quyết An Lạc Giữa Đời Thường — Hòa thượng Thích Huyền Diệu',
    seoDescription:
      'Tổng hợp các mật pháp thực hành giản dị từ Hòa thượng Thích Huyền Diệu: luật Nhân Quả từ việc nhỏ, hai câu "Cảm ơn – Xin lỗi" và hạnh Bồ Tát Thường Bất Khinh.',
    durationIso: 'PT18M30S',
    durationLabel: '18:30',
    chapters: [
      {
        timeLabel: '00:00',
        seconds: 0,
        title: 'Khai thị: Mật pháp an lạc ngay trong đời sống hằng ngày',
        summary: 'Vì sao bí quyết thành công và bình an không ở đâu xa mà khởi từ tâm tỉnh thức.',
      },
      {
        timeLabel: '03:20',
        seconds: 200,
        title: 'Luật Nhân Quả & Gieo phước từ việc thiện nhỏ nhất',
        summary: 'Bài học nhặt mảnh ván có đinh rỉ, bảo vệ môi trường và thương yêu muôn loài.',
      },
      {
        timeLabel: '07:45',
        seconds: 465,
        title: 'Hai câu chuyển hóa: "Cảm ơn" (tri ân) & "Xin lỗi" (sám hối)',
        summary: 'Cách tháo gỡ oán kết gia đình, nuôi dưỡng lòng biết ơn tứ ân để hóa giải chướng duyên.',
      },
      {
        timeLabel: '12:15',
        seconds: 735,
        title: 'Thực tập hạnh Bồ Tát Thường Bất Khinh trong Kinh Pháp Hoa',
        summary: 'Tôn trọng Phật tính nơi mỗi người, buông xuống định kiến và ngã mạn.',
      },
      {
        timeLabel: '15:50',
        seconds: 950,
        title: 'Ứng dụng mật pháp trong 12 ngày về Đất Phật & Hồi hướng',
        summary: 'Giữ tâm thanh tịnh tại Bồ Đề Đạo Tràng và mang năng lượng bình an về với gia đình.',
      },
    ],
  },
  WpRdYwlOWNI: {
    seoTitle:
      'Hướng Dẫn Lạy Kinh Diệu Pháp Liên Hoa (Mỗi Chữ Một Lạy) — Hòa thượng Thích Huyền Diệu',
    seoDescription:
      'Chi tiết pháp môn Nhất Tự Nhất Bái — Lạy Kinh Diệu Pháp Liên Hoa theo Hòa thượng Thích Huyền Diệu giúp nhiếp Thân–Khẩu–Ý, tiêu trừ phiền não và thực hành dưới cội Bồ Đề.',
    durationIso: 'PT16M40S',
    durationLabel: '16:40',
    chapters: [
      {
        timeLabel: '00:00',
        seconds: 0,
        title: 'Ý nghĩa thù thắng của pháp môn Lạy Kinh Pháp Hoa',
        summary: 'Vì sao mỗi chữ một lạy giúp chuyển hóa thân tâm nhanh chóng và vững bền hơn đọc lướt.',
      },
      {
        timeLabel: '03:10',
        seconds: 190,
        title: 'Nghi thức xướng danh hiệu Pháp Hoa Hội Thượng Phật Bồ Tát',
        summary: 'Cách chỉnh đốn oai nghi, điều hòa hơi thở và khởi tâm chí thành trước khi đảnh lễ.',
      },
      {
        timeLabel: '06:55',
        seconds: 415,
        title: 'Nhiếp phục ba nghiệp Thân – Khẩu – Ý & hàng phục ngã mạn',
        summary: 'Mỗi lạy gieo năm vóc xuống đất là một lần buông bỏ bản ngã cố chấp.',
      },
      {
        timeLabel: '11:20',
        seconds: 680,
        title: 'Thực hành Trung Đạo cho người bận rộn và cô bác lớn tuổi',
        summary: 'Linh hoạt thời lượng 10–15 phút mỗi ngày, dùng gối lót êm hoặc xá sâu tùy sức khỏe.',
      },
      {
        timeLabel: '14:15',
        seconds: 855,
        title: 'Thời khóa lạy kinh & hồi hướng dưới cội Bồ Đề (Ngày 02 & 11)',
        summary: 'Gợi ý kết hợp lạy kinh, kinh hành và tọa thiền tại Đại tháp Mahabodhi.',
      },
    ],
  },
  XKAIyiT4uMU: {
    seoTitle:
      'Lịch Sử An Việt Nam Phật Quốc Tự Bồ Đề Đạo Tràng (450 m² đến 30.000 m²) — Thầy Thích Huyền Diệu',
    seoDescription:
      'Tư liệu lịch sử từ năm 1969 về cơ duyên xây dựng ngôi chùa Việt Nam đầu tiên tại Bồ Đề Đạo Tràng (Ấn Độ) và dấu ấn Phật giáo trên miền đất Bihar.',
    durationIso: 'PT20M15S',
    durationLabel: '20:15',
    chapters: [
      {
        timeLabel: '00:00',
        seconds: 0,
        title: 'Cơ duyên năm 1969: Lần đầu Thầy Huyền Diệu đến Bồ Đề Đạo Tràng',
        summary: 'Nỗi niềm trước cảnh chưa có mái chùa Việt Nam nào tại Thánh địa Thành Đạo.',
      },
      {
        timeLabel: '04:05',
        seconds: 245,
        title: 'Khởi dựng từ mảnh đất khiêm tốn 450 m² đầy thử thách',
        summary: 'Vượt qua rào cản pháp lý, khí hậu khắc nghiệt và thiếu thốn buổi ban đầu.',
      },
      {
        timeLabel: '08:50',
        seconds: 530,
        title: 'Nhẫn nhục, chân thành và sức mạnh của lời cầu nguyện Pháp Hoa',
        summary: 'Cách cảm hóa người dân bản địa và mở ra những thiện duyên ngoài sức tưởng tượng.',
      },
      {
        timeLabel: '13:30',
        seconds: 810,
        title: 'Mở rộng khuôn viên 30.000 m² — Mái nhà tâm linh người Việt',
        summary: 'Chánh điện, tháp chuông và không gian thanh tịnh đón đoàn vào chiều Ngày 03.',
      },
      {
        timeLabel: '17:10',
        seconds: 1030,
        title: 'Kết nối Bồ Đề Đạo Tràng với Núi Linh Thứu & Đại học Nalanda',
        summary: 'Nhắc nhớ hành giả tri ân cội nguồn kinh điển khi hành hương vùng Bihar.',
      },
    ],
  },
  'nui-linh-thuu-va-dai-hoc-co-nalanda': {
    seoTitle:
      'Núi Linh Thứu (Hội Thượng Pháp Hoa) & Phế Tích Đại Học Cổ Nalanda — Tư Liệu Hành Hương Ngày 04',
    seoDescription:
      'Tư liệu chiêm bái vùng Vương Xá (Rajgir): đỉnh Linh Thứu nơi Đức Phật thuyết Kinh Pháp Hoa, Trúc Lâm Tịnh Xá và Đại học Phật giáo cổ Nalanda.',
    durationIso: 'PT20M15S',
    durationLabel: '20:15',
    chapters: [
      {
        timeLabel: '00:00',
        seconds: 0,
        title: 'Vương Xá cổ thành & Ý nghĩa chiêm bái Ngày 04 hành trình',
        summary: 'Tổng quan chặng đường 73 km từ Bồ Đề Đạo Tràng về cố đô nước Ma-kiệt-đà.',
      },
      {
        timeLabel: '04:15',
        seconds: 255,
        title: 'Đỉnh Linh Thứu (Gridhrakuta) & Hương Thất thuyết Kinh Pháp Hoa',
        summary: 'Bậc đá cổ vua Tần-bà-sa-la, hang Ngài Xá Lợi Phất và Ngài A-nan.',
      },
      {
        timeLabel: '09:30',
        seconds: 570,
        title: 'Trúc Lâm Tịnh Xá — Ngôi tự viện đầu tiên của Tăng đoàn',
        summary: 'Khu vườn trúc thanh mát gắn với 1.250 vị Tỳ-kheo buổi sơ khai.',
      },
      {
        timeLabel: '14:10',
        seconds: 850,
        title: 'Đại học cổ Nalanda (thế kỷ V–XII): Đỉnh cao trí tuệ Phật giáo',
        summary: 'Dấu ấn Bồ tát Long Thọ, Pháp sư Huyền Trang và bảo tháp Ngài Xá Lợi Phất.',
      },
    ],
  },
  '6iB1n65RtWc': {
    seoTitle:
      'Kỳ Tích Lâm Tỳ Ni, Đàn Hồng Hạc Bay Về & Cây Cầu Từ Bi Nepal — Hòa thượng Thích Huyền Diệu',
    seoDescription:
      'Câu chuyện có thật từ tác phẩm "Khi Hồng Hạc Bay Về": dựng chùa từ 60 USD tại Lâm Tỳ Ni, Chùa Một Cột gấp 2,5 lần, bảo tồn đàn Sếu đầu đỏ và Cầu Từ Bi minh bạch.',
    durationIso: 'PT22M10S',
    durationLabel: '22:10',
    chapters: [
      {
        timeLabel: '00:00',
        seconds: 0,
        title: 'Nhân duyên đặc biệt với Quốc vương Birendra tại Lâm Tỳ Ni',
        summary: 'Người nước ngoài đầu tiên được cấp đất xây chùa quốc tế nơi Đức Phật Đản Sinh.',
      },
      {
        timeLabel: '04:20',
        seconds: 260,
        title: 'Từ túp lều 60 USD đến Chùa Một Cột lớn gấp 2,5 lần',
        summary: 'Tâm huyết của Thầy Huyền Diệu và cố kiến trúc sư Nguyễn Bá Lăng giữa vùng sình lầy.',
      },
      {
        timeLabel: '09:15',
        seconds: 555,
        title: 'Kỳ tích đàn Hồng Hạc (Sarus Crane) bay về hồi sinh',
        summary: 'Vận động chấm dứt săn bắt và bảo vệ sinh thái — đàn hạc sinh sôi hàng trăm cá thể.',
      },
      {
        timeLabel: '14:05',
        seconds: 845,
        title: 'Cầu Từ Bi 35.000 USD & chuyện hy hữu gửi trả toàn bộ tiền dư',
        summary: 'Sự minh bạch tuyệt đối, Bệnh viện Tình Thương và học bổng khuyến học trẻ em Nepal.',
      },
      {
        timeLabel: '18:30',
        seconds: 1110,
        title: 'Ba chữ vàng "Tôn trọng – Hòa hợp – Tri ân" cho hành giả',
        summary: 'Lời nhắn gửi sống động áp dụng trong từng ngày đồng hành xuyên biên giới Ấn – Nepal.',
      },
    ],
  },
  SFBKwcWLpoA: {
    seoTitle:
      'Kết Nối Hai Thánh Địa Bồ Đề Đạo Tràng & Lâm Tỳ Ni: Cẩm Nang Hành Hương — Thầy Thích Huyền Diệu',
    seoDescription:
      'Tư liệu nhập môn ấm áp kết nối hai ngôi An Việt Nam Phật Quốc Tự tại Ấn Độ và Nepal, giúp người lần đầu về đất Phật hiểu mạch Tứ Động Tâm và bài học Trung Đạo.',
    durationIso: 'PT17M45S',
    durationLabel: '17:45',
    chapters: [
      {
        timeLabel: '00:00',
        seconds: 0,
        title: 'Cầu nối trực tuyến giữa Bồ Đề Đạo Tràng (Ấn Độ) & Lâm Tỳ Ni (Nepal)',
        summary: 'Không khí thanh tịnh và tấm lòng tiếp đón ấm áp tại hai ngôi chùa Việt trên đất Phật.',
      },
      {
        timeLabel: '03:55',
        seconds: 235,
        title: 'Sợi dây tâm linh xuyên suốt Tứ Động Tâm 12 ngày',
        summary: 'Đản Sinh – Thành Đạo – Chuyển Pháp Luân – Nhập Niết Bàn trong mạch lịch trình Đầu Xuân 2027.',
      },
      {
        timeLabel: '08:25',
        seconds: 505,
        title: 'Từ Khổ Hạnh Lâm (Dungeshwari) đến sông Ni Liên Thiền: Trung Đạo',
        summary: 'Bài học cân bằng thân tâm, tránh hai thái cực hưởng thụ và ép xác.',
      },
      {
        timeLabel: '13:10',
        seconds: 790,
        title: 'Chuẩn bị tâm thế tỉnh thức cho người lần đầu chiêm bái',
        summary: 'Giữ tâm hoan hỷ, dành phút tĩnh lặng không điện thoại và ghi chép cảm niệm mỗi ngày.',
      },
    ],
  },
  Slf5TYHtSi0: {
    seoTitle:
      'Dấu Tích Thành Cổ Ca Tỳ La Vệ & Khu Tưởng Niệm Vua Tịnh Phạn (Nepal) — Thầy Thích Huyền Diệu',
    seoDescription:
      'Khám phá cố đô Ca Tỳ La Vệ (Kapilavastu) nơi Thái tử Tất Đạt Đa sống 29 năm trước đêm vượt thành xuất gia, chuẩn bị tâm lắng sâu cho chiều Ngày 07.',
    durationIso: 'PT14M20S',
    durationLabel: '14:20',
    chapters: [
      {
        timeLabel: '00:00',
        seconds: 0,
        title: 'Cố đô Ca Tỳ La Vệ: 29 năm tuổi trẻ nơi hoàng cung dòng Thích Ca',
        summary: 'Bối cảnh lịch sử vương triều Vua Tịnh Phạn và bốn lần dạo chơi bốn cửa thành.',
      },
      {
        timeLabel: '03:45',
        seconds: 225,
        title: 'Cửa Đông thành cổ & Đêm vượt thành xuất gia tầm đạo',
        summary: 'Ý chí dũng mãnh từ bỏ ngai vàng vì lòng thương vô lượng đối với muôn loài.',
      },
      {
        timeLabel: '07:55',
        seconds: 475,
        title: 'Khu tưởng niệm Vua Tịnh Phạn & ngày Đức Phật trở về độ thân tộc',
        summary: 'Chữ Hiếu rốt ráo trong đạo Phật và sợi dây liên kết với Ni đoàn Kiều Đàm Di.',
      },
      {
        timeLabel: '11:10',
        seconds: 670,
        title: 'Quán niệm Tứ Ân trong buổi chiêm bái chiều Ngày 07 tại Nepal',
        summary: 'Hướng niệm công ơn cha mẹ hiện tiền và cửu huyền thất tổ giữa miền đất thanh bình.',
      },
    ],
  },
};

/**
 * Resolves standardized SEO metadata & interactive timeline chapters for any article with a YouTube video.
 * Priority:
 *  1) Standardized `:::video-timeline ... :::` block embedded in `content_markdown` (Admin-editable for all future videos)
 *  2) Curated catalog entry by `article.slug` or `article.youtube_video_id`
 *  3) Deterministic SEO-compliant fallback generated from the article title, excerpt, and `###` headings
 */
export function resolveArticleVideoSeo(
  article: Pick<
    ArticleEntity,
    'slug' | 'title' | 'excerpt' | 'youtube_video_id' | 'source_channel' | 'source_url'
  > & { content_markdown?: string }
): StandardizedVideoSeo | null {
  const videoId = extractYouTubeVideoId(article.youtube_video_id);
  if (!videoId) return null;

  const channelName =
    article.source_channel?.trim() || 'Khi Hồng Hạc Bay Về – Thầy Huyền Diệu Official';
  const watchUrl = article.source_url?.trim() || `https://www.youtube.com/watch?v=${videoId}`;
  const embedBaseUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`;

  const customBlock = article.content_markdown
    ? parseVideoTimelineBlock(article.content_markdown)
    : null;

  const catalogEntry =
    THAY_HUYEN_DIEU_VIDEO_CATALOG[article.slug] ?? THAY_HUYEN_DIEU_VIDEO_CATALOG[videoId] ?? null;

  if (customBlock) {
    const fallbackDurationIso =
      customBlock.durationIso ||
      durationLabelToIso(customBlock.durationLabel) ||
      catalogEntry?.durationIso ||
      'PT15M00S';
    return {
      videoId,
      seoTitle:
        customBlock.seoTitle ||
        catalogEntry?.seoTitle ||
        `${article.title} — Tư Liệu Video Thầy Thích Huyền Diệu`,
      seoDescription: customBlock.seoDescription || article.excerpt,
      speaker: 'Hòa thượng Thích Huyền Diệu',
      channelName,
      watchUrl,
      embedBaseUrl,
      durationIso: fallbackDurationIso,
      durationLabel: customBlock.durationLabel || catalogEntry?.durationLabel || 'Video tư liệu',
      chapters: customBlock.chapters.length > 0 ? customBlock.chapters : (catalogEntry?.chapters ?? []),
      source: 'custom_block',
    };
  }

  if (catalogEntry) {
    return {
      videoId,
      seoTitle: catalogEntry.seoTitle,
      seoDescription: catalogEntry.seoDescription,
      speaker: 'Hòa thượng Thích Huyền Diệu',
      channelName,
      watchUrl,
      embedBaseUrl,
      durationIso: catalogEntry.durationIso,
      durationLabel: catalogEntry.durationLabel,
      chapters: catalogEntry.chapters,
      source: 'catalog',
    };
  }

  // Deterministic auto-standardization for any newly added future video without manual timeline yet
  const autoChapters: VideoChapterItem[] = [];
  if (article.content_markdown) {
    const headings = Array.from(
      article.content_markdown.matchAll(/^###\s+(.+)$/gm),
      (m) => m[1].trim()
    ).slice(0, 5);
    headings.forEach((heading, idx) => {
      const secs = idx * 180;
      autoChapters.push({
        timeLabel: formatSecondsToTimestamp(secs),
        seconds: secs,
        title: heading,
        summary: idx === 0 ? article.excerpt : '',
      });
    });
  }

  return {
    videoId,
    seoTitle: `${article.title} — Tư Liệu Video | Đường Về Đất Phật`,
    seoDescription: article.excerpt,
    speaker: 'Hòa thượng Thích Huyền Diệu',
    channelName,
    watchUrl,
    embedBaseUrl,
    durationIso: 'PT15M00S',
    durationLabel: 'Video tư liệu',
    chapters: autoChapters,
    source: 'auto_fallback',
  };
}

function durationLabelToIso(label: string): string | null {
  const secs = parseTimestampToSeconds(label);
  if (secs === null || secs <= 0) return null;
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `PT${h > 0 ? `${h}H` : ''}${m > 0 ? `${m}M` : ''}${s > 0 || (h === 0 && m === 0) ? `${s}S` : ''}`;
}

export const SAMPLE_VIDEO_TIMELINE_TEMPLATE = `00:00 | Giới thiệu chủ đề & Duyên khởi | Tóm lược bối cảnh thánh tích hoặc pháp môn
03:30 | Ý chính thứ nhất | Điểm cốt lõi cần ghi nhớ khi hành hương
08:00 | Ý chính thứ hai & Thực hành | Hướng dẫn ứng dụng trong đời sống và hành trình 12 ngày
12:30 | Lời dặn dò & Hồi hướng | Tổng kết và chia sẻ thiện duyên`;
