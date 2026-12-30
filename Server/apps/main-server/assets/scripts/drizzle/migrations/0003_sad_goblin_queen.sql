CREATE TABLE `officiating_advancement_applications` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`mappingId` varchar(40) NOT NULL,
	`sourceGroupId` varchar(40) NOT NULL,
	`sourceRank` int NOT NULL,
	`snapshotId` varchar(40) NOT NULL,
	`sourceGroupMemberId` varchar(40) NOT NULL,
	`sourceParticipantId` varchar(40),
	`sourceName` varchar(255) NOT NULL,
	`targetBattleId` varchar(40) NOT NULL,
	`targetBreakerId` varchar(40) NOT NULL,
	`appliedByUserId` varchar(40) NOT NULL,
	`appliedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `officiating_advancement_applications_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_advancement_applications_mappingId_unique` UNIQUE(`mappingId`),
	CONSTRAINT `officiating_advancement_applications_targetBreakerId_unique` UNIQUE(`targetBreakerId`)
);

CREATE TABLE `officiating_advancement_mappings` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`sourceGroupId` varchar(40) NOT NULL,
	`sourceRank` int NOT NULL,
	`targetBattleId` varchar(40) NOT NULL,
	`targetBreakerId` varchar(40) NOT NULL,
	`createdBy` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `officiating_advancement_mappings_id` PRIMARY KEY(`id`),
	CONSTRAINT `officiating_advancement_mappings_targetBreakerId_unique` UNIQUE(`targetBreakerId`),
	CONSTRAINT `officiating_advancement_mappings_sourceGroupId_sourceRank_unique` UNIQUE(`sourceGroupId`,`sourceRank`)
);

CREATE TABLE `officiating_correction_cases` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`publicationId` varchar(40) NOT NULL,
	`battleId` varchar(40) NOT NULL,
	`taskId` varchar(40) NOT NULL,
	`targetOfficialId` varchar(40) NOT NULL,
	`targetUserId` varchar(40) NOT NULL,
	`targetJudgeName` varchar(255) NOT NULL,
	`replacementOfficialId` varchar(40),
	`replacementUserId` varchar(40),
	`replacementJudgeName` varchar(255),
	`replacementRefereeId` varchar(40),
	`status` enum('requested','approved','rejected','resubmitted','applied') NOT NULL DEFAULT 'requested',
	`reason` varchar(500) NOT NULL,
	`requestedByUserId` varchar(40) NOT NULL,
	`requestedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`reviewedByUserId` varchar(40),
	`reviewedAt` timestamp NULL DEFAULT NULL,
	`reviewNote` varchar(500),
	`appliedAt` timestamp NULL DEFAULT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `officiating_correction_cases_id` PRIMARY KEY(`id`)
);

ALTER TABLE `officiating_correction_cases` ADD CONSTRAINT `officiating_correction_cases_publicationId_fk` FOREIGN KEY (`publicationId`) REFERENCES `officiating_publications`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_correction_cases` ADD CONSTRAINT `officiating_correction_cases_taskId_officiating_tasks_id_fk` FOREIGN KEY (`taskId`) REFERENCES `officiating_tasks`(`id`) ON DELETE cascade ON UPDATE no action;