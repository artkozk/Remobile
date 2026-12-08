CREATE INDEX `legacy_kind_run_sort` ON `remobile_legacy` (`kind`,`run_id`,`sort_at`);--> statement-breakpoint
CREATE INDEX `legacy_run` ON `remobile_legacy` (`run_id`);