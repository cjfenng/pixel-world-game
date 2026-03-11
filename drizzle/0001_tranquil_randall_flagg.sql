CREATE TABLE `conversation_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`npcId` varchar(64) NOT NULL,
	`playerName` varchar(64) NOT NULL,
	`role` enum('player','npc') NOT NULL,
	`content` text NOT NULL,
	`gameTime` varchar(32),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conversation_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `npc_daily_plans` (
	`id` int AUTO_INCREMENT NOT NULL,
	`npcId` varchar(64) NOT NULL,
	`gameDate` varchar(32) NOT NULL,
	`plan` json NOT NULL,
	`generatedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `npc_daily_plans_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `npc_memories` (
	`id` int AUTO_INCREMENT NOT NULL,
	`npcId` varchar(64) NOT NULL,
	`type` enum('observation','conversation','reflection','plan') NOT NULL,
	`content` text NOT NULL,
	`importance` int NOT NULL DEFAULT 5,
	`relatedEntities` json,
	`gameTime` varchar(32),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `npc_memories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `npc_profiles` (
	`id` varchar(64) NOT NULL,
	`name` varchar(64) NOT NULL,
	`age` int NOT NULL,
	`personality` text NOT NULL,
	`occupation` text NOT NULL,
	`backstory` text NOT NULL,
	`currentGoal` text NOT NULL,
	`homeLocation` varchar(128) NOT NULL,
	`dailyRoutine` text NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `npc_profiles_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `npc_states` (
	`npcId` varchar(64) NOT NULL,
	`currentAction` text NOT NULL DEFAULT ('idle'),
	`currentLocation` varchar(128) NOT NULL DEFAULT 'home',
	`currentEmotion` varchar(64) NOT NULL DEFAULT 'neutral',
	`currentThought` text,
	`tileX` int NOT NULL DEFAULT 0,
	`tileY` int NOT NULL DEFAULT 0,
	`gameTime` varchar(32) NOT NULL DEFAULT '06:00',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `npc_states_npcId` PRIMARY KEY(`npcId`)
);
