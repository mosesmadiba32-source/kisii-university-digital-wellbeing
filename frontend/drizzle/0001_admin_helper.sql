CREATE TABLE `request_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`request_id` text NOT NULL,
	`sender` text NOT NULL,
	`sender_id` text,
	`body_cipher` text NOT NULL,
	`created_at` integer DEFAULT (unixepoch() * 1000) NOT NULL,
	FOREIGN KEY (`request_id`) REFERENCES `support_requests`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`sender_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `messages_request_idx` ON `request_messages` (`request_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `audit_log` ADD `area` text;--> statement-breakpoint
ALTER TABLE `audit_log` ADD `label` text;--> statement-breakpoint
ALTER TABLE `audit_log` ADD `before` text;--> statement-breakpoint
ALTER TABLE `audit_log` ADD `after` text;--> statement-breakpoint
CREATE INDEX `audit_area_idx` ON `audit_log` (`area`,`created_at`);--> statement-breakpoint
ALTER TABLE `staff_invites` ADD `helper_type` text;--> statement-breakpoint
ALTER TABLE `staff_invites` ADD `display_name` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `staff_invites` ADD `invited_by` text;--> statement-breakpoint
ALTER TABLE `staff_invites` ADD `expires_at` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `staff_invites` ADD `accepted_at` integer;--> statement-breakpoint
ALTER TABLE `subscribers` ADD `status` text DEFAULT 'SUBSCRIBED' NOT NULL;--> statement-breakpoint
ALTER TABLE `subscribers` ADD `source` text DEFAULT 'Home page' NOT NULL;--> statement-breakpoint
ALTER TABLE `subscribers` ADD `token` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `subscribers` ADD `unsubscribed_at` integer;--> statement-breakpoint
ALTER TABLE `support_requests` ADD `ref_no` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `support_requests` ADD `helper_id` text REFERENCES users(id);--> statement-breakpoint
ALTER TABLE `support_requests` ADD `assigned_at` integer;--> statement-breakpoint
ALTER TABLE `support_requests` ADD `first_reply_at` integer;--> statement-breakpoint
ALTER TABLE `support_requests` ADD `closed_at` integer;--> statement-breakpoint
ALTER TABLE `support_requests` ADD `session_at` integer;--> statement-breakpoint
ALTER TABLE `support_requests` ADD `session_note` text;--> statement-breakpoint
CREATE INDEX `requests_helper_idx` ON `support_requests` (`helper_id`,`status`);--> statement-breakpoint
UPDATE `support_requests` SET `ref_no` = 1000 + rowid WHERE `ref_no` = 0;--> statement-breakpoint
UPDATE `support_requests` SET `status` = 'IN_PROGRESS' WHERE `status` = 'SCHEDULED';--> statement-breakpoint
UPDATE `subscribers` SET `token` = lower(hex(randomblob(16))) WHERE `token` = '';--> statement-breakpoint
CREATE UNIQUE INDEX `requests_ref_uq` ON `support_requests` (`ref_no`);--> statement-breakpoint
ALTER TABLE `users` ADD `display_name` text;--> statement-breakpoint
ALTER TABLE `users` ADD `helper_type` text;--> statement-breakpoint
ALTER TABLE `users` ADD `photo_url` text;--> statement-breakpoint
ALTER TABLE `users` ADD `availability` text DEFAULT 'OFFLINE' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `blocked_at` integer;--> statement-breakpoint
ALTER TABLE `users` ADD `blocked_reason` text;