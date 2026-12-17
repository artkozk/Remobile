-- Health metadata is separate from cached offers, orders and employee accounts.
CREATE TABLE IF NOT EXISTS remobile_smart48_status (
  scope TEXT PRIMARY KEY,
  checked_at INTEGER NOT NULL,
  success_at INTEGER,
  outcome TEXT NOT NULL CHECK(outcome IN ('verified','auth_error','unavailable','no_prices'))
);
