CREATE TABLE `remobile_imports` (
	`id` text PRIMARY KEY NOT NULL,
	`kind` text NOT NULL,
	`expected` integer NOT NULL,
	`completed` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `remobile_legacy` (
	`id` text PRIMARY KEY NOT NULL,
	`run_id` text NOT NULL,
	`kind` text NOT NULL,
	`location` text NOT NULL,
	`external_id` text NOT NULL,
	`sort_at` text NOT NULL,
	`search_text` text NOT NULL,
	`data` text NOT NULL
);
