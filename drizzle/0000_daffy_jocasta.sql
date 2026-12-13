CREATE TABLE `households` (
	`id` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`change_id` text NOT NULL,
	`data` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `members` (
	`account` text NOT NULL,
	`home` text NOT NULL,
	`slot` text NOT NULL,
	PRIMARY KEY(`account`, `home`),
	FOREIGN KEY (`home`) REFERENCES `households`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `unique_slot` ON `members` (`home`,`slot`);