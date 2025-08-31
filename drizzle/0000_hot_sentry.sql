CREATE TABLE `file_uploads` (
	`id` text PRIMARY KEY NOT NULL,
	`fileName` text NOT NULL,
	`originalName` text NOT NULL,
	`filePath` text NOT NULL,
	`size` integer NOT NULL,
	`mimeType` text NOT NULL,
	`purpose` text DEFAULT 'voice' NOT NULL,
	`status` text DEFAULT 'uploaded' NOT NULL,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updatedAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `models` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`fishAudioId` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`type` text DEFAULT 'tts' NOT NULL,
	`visibility` text DEFAULT 'private' NOT NULL,
	`trainMode` text DEFAULT 'fast' NOT NULL,
	`enhanceAudioQuality` integer DEFAULT true NOT NULL,
	`language` text,
	`tags` text,
	`authorId` text,
	`coverImagePath` text,
	`voiceFilesCount` integer DEFAULT 0 NOT NULL,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updatedAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `models_fishAudioId_unique` ON `models` (`fishAudioId`);--> statement-breakpoint
CREATE TABLE `settings` (
	`id` text PRIMARY KEY NOT NULL,
	`apiKey` text NOT NULL,
	`isValid` integer DEFAULT false NOT NULL,
	`lastValidatedAt` text,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updatedAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE TABLE `tts_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`modelId` text,
	`text` text NOT NULL,
	`format` text DEFAULT 'mp3' NOT NULL,
	`mp3Bitrate` integer DEFAULT 128 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`outputPath` text,
	`duration` real,
	`normalize` integer DEFAULT true NOT NULL,
	`latency` text DEFAULT 'normal' NOT NULL,
	`temperature` real DEFAULT 0.7 NOT NULL,
	`topP` real DEFAULT 0.7 NOT NULL,
	`chunkLength` integer DEFAULT 200 NOT NULL,
	`errorMessage` text,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updatedAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`completedAt` text
);
--> statement-breakpoint
CREATE TABLE `voice_files` (
	`id` text PRIMARY KEY NOT NULL,
	`modelId` text NOT NULL,
	`fileName` text NOT NULL,
	`filePath` text NOT NULL,
	`text` text,
	`duration` real,
	`size` integer,
	`mimeType` text,
	`createdAt` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
