ALTER TABLE `npc_states` MODIFY COLUMN `currentAction` varchar(256) NOT NULL DEFAULT 'idle';--> statement-breakpoint
ALTER TABLE `npc_states` MODIFY COLUMN `currentThought` varchar(512);