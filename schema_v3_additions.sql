CREATE TABLE IF NOT EXISTS tour_templates (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL,
  duration_days INTEGER NOT NULL,
  default_price_vnd INTEGER NOT NULL,
  default_deposit_1_vnd INTEGER NOT NULL,
  default_deposit_2_vnd INTEGER NOT NULL,
  included_json TEXT NOT NULL,
  excluded_json TEXT NOT NULL,
  cancellation_policy_md TEXT NOT NULL,
  requirements_json TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS departures (
  id TEXT PRIMARY KEY,
  template_id TEXT NOT NULL,
  departure_code TEXT UNIQUE NOT NULL,
  start_date_solar TEXT NOT NULL,
  end_date_solar TEXT NOT NULL,
  date_lunar_label TEXT NOT NULL,
  price_vnd INTEGER NOT NULL,
  deposit_1_vnd INTEGER NOT NULL,
  deposit_2_vnd INTEGER NOT NULL,
  max_seats INTEGER NOT NULL DEFAULT 40,
  status TEXT NOT NULL DEFAULT 'open',
  contact_name TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  is_featured INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (template_id) REFERENCES tour_templates(id)
);

CREATE TABLE IF NOT EXISTS payment_webhook_events (
  id TEXT PRIMARY KEY,
  provider TEXT NOT NULL,
  external_tx_id TEXT UNIQUE NOT NULL,
  booking_code TEXT,
  amount_vnd INTEGER NOT NULL,
  raw_payload_json TEXT NOT NULL,
  process_status TEXT NOT NULL,
  received_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS pilgrim_logistics (
  pilgrim_id TEXT PRIMARY KEY,
  bus_number TEXT,
  room_code TEXT,
  roommate_names TEXT,
  emergency_contact TEXT,
  meetup_note TEXT,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (pilgrim_id) REFERENCES pilgrims(id)
);

CREATE TABLE IF NOT EXISTS funnel_events (
  id TEXT PRIMARY KEY,
  session_hash TEXT NOT NULL,
  event_name TEXT NOT NULL,
  departure_code TEXT,
  path TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS backup_logs (
  id TEXT PRIMARY KEY,
  r2_key TEXT NOT NULL,
  tables_exported INTEGER NOT NULL,
  size_bytes INTEGER NOT NULL,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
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

CREATE INDEX IF NOT EXISTS idx_departures_status ON departures(status, start_date_solar);
CREATE INDEX IF NOT EXISTS idx_webhook_tx ON payment_webhook_events(external_tx_id);
CREATE INDEX IF NOT EXISTS idx_funnel_event_time ON funnel_events(event_name, created_at);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON schedule_subscribers(status, subscribed_at);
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
