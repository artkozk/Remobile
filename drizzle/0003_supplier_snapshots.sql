CREATE TABLE IF NOT EXISTS remobile_supplier_snapshots (
    model TEXT NOT NULL,
    component TEXT NOT NULL,
    supplier_id TEXT NOT NULL,
    last_requested_at INTEGER,
    checked_at INTEGER,
    data TEXT,
    PRIMARY KEY (model, component, supplier_id)
);
