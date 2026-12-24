CREATE TABLE IF NOT EXISTS tours (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  departure_date TEXT NOT NULL,
  return_date TEXT NOT NULL,
  solar_dates_label TEXT NOT NULL,
  lunar_dates_label TEXT NOT NULL,
  gathering_note TEXT NOT NULL,
  price_vnd INTEGER NOT NULL,
  deposit_phase1_vnd INTEGER NOT NULL,
  deposit_phase2_vnd INTEGER NOT NULL,
  phase2_deadline_days_before INTEGER NOT NULL DEFAULT 15,
  max_seats INTEGER NOT NULL DEFAULT 30,
  coordinator_name TEXT NOT NULL,
  coordinator_phone TEXT NOT NULL,
  inclusions_json TEXT NOT NULL DEFAULT '[]',
  exclusions_json TEXT NOT NULL DEFAULT '[]',
  deposit_policy_markdown TEXT NOT NULL DEFAULT '',
  pdf_url TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS holy_sites (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  meaning TEXT NOT NULL,
  name TEXT NOT NULL,
  location TEXT NOT NULL,
  country TEXT NOT NULL,
  short_desc TEXT NOT NULL,
  spiritual_note TEXT NOT NULL,
  practice_highlights_json TEXT NOT NULL DEFAULT '[]',
  itinerary_days_label TEXT NOT NULL,
  image_url TEXT NOT NULL,
  image_alt TEXT NOT NULL,
  FOREIGN KEY (tour_id) REFERENCES tours(id)
);

CREATE TABLE IF NOT EXISTS itinerary_days (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL,
  day_number INTEGER NOT NULL,
  day_label TEXT NOT NULL,
  date_label TEXT NOT NULL,
  weekday TEXT NOT NULL,
  title TEXT NOT NULL,
  location_tag TEXT NOT NULL,
  distance_or_route TEXT,
  region TEXT NOT NULL,
  accommodation TEXT,
  meal_note TEXT,
  summary TEXT NOT NULL,
  events_json TEXT NOT NULL DEFAULT '[]',
  footnote TEXT,
  highlight_site_code TEXT,
  FOREIGN KEY (tour_id) REFERENCES tours(id)
);

CREATE TABLE IF NOT EXISTS tour_itinerary_meta (
  tour_id TEXT PRIMARY KEY,
  program_badge TEXT NOT NULL DEFAULT '',
  route_summary TEXT NOT NULL DEFAULT '',
  opening_vow TEXT NOT NULL DEFAULT '',
  closing_vow TEXT NOT NULL DEFAULT '',
  pillars_json TEXT NOT NULL DEFAULT '[]',
  prep_notes_json TEXT NOT NULL DEFAULT '[]',
  day_photos_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL,
  FOREIGN KEY (tour_id) REFERENCES tours(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS bookings (
  id TEXT PRIMARY KEY,
  tour_id TEXT NOT NULL,
  booking_code TEXT UNIQUE NOT NULL,
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  normalized_phone TEXT NOT NULL,
  contact_email TEXT,
  pilgrim_count INTEGER NOT NULL,
  room_preference TEXT NOT NULL DEFAULT 'shared',
  passport_status_note TEXT NOT NULL DEFAULT '',
  special_note TEXT NOT NULL DEFAULT '',
  total_amount_vnd INTEGER NOT NULL,
  paid_amount_vnd INTEGER NOT NULL DEFAULT 0,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  booking_status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (tour_id) REFERENCES tours(id)
);

CREATE TABLE IF NOT EXISTS pilgrims (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  full_name TEXT NOT NULL,
  dharma_name TEXT,
  phone TEXT,
  date_of_birth TEXT,
  passport_number TEXT,
  passport_expiry TEXT,
  india_visa_status TEXT NOT NULL DEFAULT 'not_started',
  nepal_visa_status TEXT NOT NULL DEFAULT 'not_started',
  dietary_note TEXT,
  health_note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS payments (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  phase INTEGER NOT NULL,
  amount_vnd INTEGER NOT NULL,
  method TEXT NOT NULL DEFAULT 'bank_transfer',
  reference_note TEXT NOT NULL DEFAULT '',
  recorded_by_admin_id TEXT,
  paid_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS pilgrim_documents (
  id TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL,
  pilgrim_id TEXT,
  doc_type TEXT NOT NULL,
  r2_key TEXT UNIQUE NOT NULL,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes INTEGER NOT NULL,
  uploaded_at TEXT NOT NULL,
  FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  must_change_password INTEGER NOT NULL DEFAULT 1,
  email_verified INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS admin_otp_codes (
  id TEXT PRIMARY KEY,
  admin_user_id TEXT NOT NULL,
  email TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  purpose TEXT NOT NULL DEFAULT 'first_login',
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  consumed_at TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY (admin_user_id) REFERENCES admin_users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  admin_user_id TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  ip_address TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS articles (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'cam_nang',
  youtube_video_id TEXT,
  source_channel TEXT,
  source_url TEXT,
  thumbnail_url TEXT,
  linked_day_numbers_json TEXT DEFAULT '[]',
  linked_holy_site_code TEXT,
  is_featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  sort_order INTEGER NOT NULL DEFAULT 0,
  published_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS faqs (
  id TEXT PRIMARY KEY,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS announcements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info',
  is_pinned INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS schedule_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT,
  source TEXT NOT NULL DEFAULT 'homepage',
  status TEXT NOT NULL DEFAULT 'active',
  unsubscribe_token TEXT UNIQUE NOT NULL,
  subscribed_at TEXT NOT NULL,
  unsubscribed_at TEXT,
  last_notified_at TEXT,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_itinerary_tour_day ON itinerary_days(tour_id, day_number);
CREATE INDEX IF NOT EXISTS idx_holy_sites_tour_order ON holy_sites(tour_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_bookings_tour_status ON bookings(tour_id, booking_status, created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_lookup ON bookings(booking_code, normalized_phone);
CREATE INDEX IF NOT EXISTS idx_pilgrims_booking ON pilgrims(booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_booking ON payments(booking_id, paid_at);
CREATE INDEX IF NOT EXISTS idx_documents_booking ON pilgrim_documents(booking_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_articles_status ON articles(status, sort_order);
CREATE INDEX IF NOT EXISTS idx_articles_site ON articles(linked_holy_site_code);
CREATE INDEX IF NOT EXISTS idx_faqs_order ON faqs(is_published, sort_order);
CREATE INDEX IF NOT EXISTS idx_announcements_pin ON announcements(is_published, is_pinned, created_at);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON schedule_subscribers(status, subscribed_at);
