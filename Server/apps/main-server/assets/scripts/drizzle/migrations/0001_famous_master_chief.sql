CREATE TABLE `officiating_audit_logs` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`publicationId` varchar(40),
	`battleId` varchar(40),
	`entityType` varchar(40) NOT NULL,
	`entityId` varchar(40) NOT NULL,
	`action` varchar(64) NOT NULL,
	`actorUserId` varchar(40) NOT NULL,
	`reason` varchar(500),
	`payloadJson` json,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `officiating_audit_logs_id` PRIMARY KEY(`id`)
);

CREATE TABLE `officiating_battle_results` (
	`id` varchar(40) NOT NULL,
	`publicationId` varchar(40) NOT NULL,
	`battleId` varchar(40) NOT NULL,
	`version` int NOT NULL,
	`status` enum('confirmed','locked','superseded') NOT NULL DEFAULT 'confirmed',
	`resultJson` json NOT NULL,
	`blockersJson` json NOT NULL,
	`sourceCardIds` json NOT NULL,
	`createdBy` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`confirmedBy` varchar(40) NOT NULL,
	`confirmedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`lockedBy` varchar(40),
	`lockedAt` timestamp NULL DEFAULT NULL,
	CONSTRAINT `officiating_battle_results_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_battle_results_battleId_version_unique` UNIQUE(`battleId`,`version`)
);

CREATE TABLE `officiating_publications` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`eventId` varchar(40) NOT NULL,
	`phaseId` varchar(40) NOT NULL,
	`groupId` varchar(40) NOT NULL,
	`battleId` varchar(40) NOT NULL,
	`battleSnapshot` json NOT NULL,
	`ruleConfig` json NOT NULL,
	`ruleSource` varchar(32) NOT NULL,
	`ruleConfigId` varchar(40),
	`ruleHash` varchar(64) NOT NULL,
	`fingerprint` varchar(64) NOT NULL,
	`status` enum('draft','published','cancelled') NOT NULL DEFAULT 'draft',
	`version` int NOT NULL DEFAULT 1,
	`createdBy` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	`publishedAt` timestamp NULL DEFAULT NULL,
	`cancelledAt` timestamp NULL DEFAULT NULL,
	`firstSubmittedAt` timestamp NULL DEFAULT NULL,
	CONSTRAINT `officiating_publications_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_publications_battleId_unique` UNIQUE(`battleId`)
);

CREATE TABLE `officiating_ranking_snapshots` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`phaseId` varchar(40) NOT NULL,
	`groupId` varchar(40) NOT NULL,
	`scopeKey` varchar(128) NOT NULL,
	`version` int NOT NULL,
	`status` enum('confirmed','locked','superseded') NOT NULL DEFAULT 'confirmed',
	`rowsJson` json NOT NULL,
	`blockersJson` json NOT NULL,
	`sourceResultVersions` json NOT NULL,
	`hash` varchar(64) NOT NULL,
	`createdBy` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`confirmedBy` varchar(40) NOT NULL,
	`confirmedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`lockedBy` varchar(40),
	`lockedAt` timestamp NULL DEFAULT NULL,
	CONSTRAINT `officiating_ranking_snapshots_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_ranking_snapshots_scopeKey_version_unique` UNIQUE(`scopeKey`,`version`)
);

CREATE TABLE `officiating_rule_configs` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`eventId` varchar(40) NOT NULL,
	`phaseId` varchar(40),
	`name` varchar(255) NOT NULL,
	`config` json NOT NULL,
	`version` int NOT NULL,
	`createdBy` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `officiating_rule_configs_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_rule_configs_tenantId_eventId_version_unique` UNIQUE(`tenantId`,`eventId`,`version`)
);

CREATE TABLE `officiating_score_cards` (
	`id` varchar(40) NOT NULL,
	`taskId` varchar(40) NOT NULL,
	`publicationId` varchar(40) NOT NULL,
	`battleId` varchar(40) NOT NULL,
	`roundId` varchar(40) NOT NULL,
	`revision` int NOT NULL,
	`status` enum('submitted','returned') NOT NULL DEFAULT 'submitted',
	`inputJson` json NOT NULL,
	`computedJson` json NOT NULL,
	`idempotencyKey` varchar(100) NOT NULL,
	`submittedByUserId` varchar(40) NOT NULL,
	`submittedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`returnedByUserId` varchar(40),
	`returnedAt` timestamp NULL DEFAULT NULL,
	`returnReason` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `officiating_score_cards_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_score_cards_taskId_revision_unique` UNIQUE(`taskId`,`revision`),
	CONSTRAINT `officiating_score_cards_taskId_idempotencyKey_unique` UNIQUE(`taskId`,`idempotencyKey`)
);

CREATE TABLE `officiating_tasks` (
	`id` varchar(40) NOT NULL,
	`publicationId` varchar(40) NOT NULL,
	`battleId` varchar(40) NOT NULL,
	`officialId` varchar(40) NOT NULL,
	`refereeId` varchar(40) NOT NULL,
	`userId` varchar(40) NOT NULL,
	`judgeName` varchar(255) NOT NULL,
	`status` enum('pending','submitted','absent') NOT NULL DEFAULT 'pending',
	`currentRevision` int NOT NULL DEFAULT 0,
	`isAbsent` boolean NOT NULL DEFAULT false,
	`absenceReason` varchar(500),
	`absentByUserId` varchar(40),
	`absentAt` timestamp NULL DEFAULT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `officiating_tasks_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_tasks_publicationId_officialId_unique` UNIQUE(`publicationId`,`officialId`)
);

ALTER TABLE `officiating_battle_results` ADD CONSTRAINT `officiating_battle_results_publicationId_fk` FOREIGN KEY (`publicationId`) REFERENCES `officiating_publications`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_publications` ADD CONSTRAINT `officiating_publications_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_publications` ADD CONSTRAINT `officiating_publications_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_publications` ADD CONSTRAINT `officiating_publications_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_publications` ADD CONSTRAINT `officiating_publications_phaseId_phases_id_fk` FOREIGN KEY (`phaseId`) REFERENCES `phases`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_publications` ADD CONSTRAINT `officiating_publications_groupId_groups_id_fk` FOREIGN KEY (`groupId`) REFERENCES `groups`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_publications` ADD CONSTRAINT `officiating_publications_battleId_battles_id_fk` FOREIGN KEY (`battleId`) REFERENCES `battles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_rule_configs` ADD CONSTRAINT `officiating_rule_configs_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_rule_configs` ADD CONSTRAINT `officiating_rule_configs_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_rule_configs` ADD CONSTRAINT `officiating_rule_configs_phaseId_phases_id_fk` FOREIGN KEY (`phaseId`) REFERENCES `phases`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_score_cards` ADD CONSTRAINT `officiating_score_cards_taskId_officiating_tasks_id_fk` FOREIGN KEY (`taskId`) REFERENCES `officiating_tasks`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_score_cards` ADD CONSTRAINT `officiating_score_cards_publicationId_fk` FOREIGN KEY (`publicationId`) REFERENCES `officiating_publications`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_tasks` ADD CONSTRAINT `officiating_tasks_publicationId_officiating_publications_id_fk` FOREIGN KEY (`publicationId`) REFERENCES `officiating_publications`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_tasks` ADD CONSTRAINT `officiating_tasks_battleId_battles_id_fk` FOREIGN KEY (`battleId`) REFERENCES `battles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_tasks` ADD CONSTRAINT `officiating_tasks_officialId_officials_id_fk` FOREIGN KEY (`officialId`) REFERENCES `officials`(`id`) ON DELETE restrict ON UPDATE no action;
ALTER TABLE `officiating_tasks` ADD CONSTRAINT `officiating_tasks_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE restrict ON UPDATE no action;