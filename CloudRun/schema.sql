SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS `arena_schemas`;
CREATE TABLE `arena_schemas` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`referees` json NOT NULL,
	CONSTRAINT `arena_schemas_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `arenas`;
CREATE TABLE `arenas` (
	`id` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`unitId` varchar(40),
	`status` enum('free','ready','busy') NOT NULL,
	CONSTRAINT `arenas_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `battles`;
CREATE TABLE `battles` (
	`id` varchar(40) NOT NULL,
	`status` enum('new','ready','running','finished') NOT NULL,
	`index` int NOT NULL,
	`type` enum('solo','versus') NOT NULL,
	`summaries` json NOT NULL,
	`groupId` varchar(40) NOT NULL,
	`phaseId` varchar(40) NOT NULL,
	`phaseAlias` enum('selection','qualification','roundRobin','top64','top32','top16','quarterFinal','semiFinal','bronze','golden') NOT NULL,
	`startFrom` timestamp NULL DEFAULT NULL,
	`endAt` timestamp NULL DEFAULT NULL,
	CONSTRAINT `battles_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `boards`;
CREATE TABLE `boards` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`code` varchar(255) NOT NULL,
	`arenaId` varchar(40) NOT NULL,
	CONSTRAINT `boards_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `board_displays`;
CREATE TABLE `board_displays` (
	`boardId` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`category` enum('live','general') NOT NULL DEFAULT 'live',
	`kind` enum('standby','welcome','runningOrder','liveBattle','scoreSheet','ranking') NOT NULL DEFAULT 'standby',
	`params` json NOT NULL,
	`revision` int NOT NULL DEFAULT 1,
	`updatedBy` varchar(40),
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `board_displays_boardId` PRIMARY KEY(`boardId`)
);

DROP TABLE IF EXISTS `breakers`;
CREATE TABLE `breakers` (
	`id` varchar(40) NOT NULL,
	`type` enum('bye','toBeDetermined','hasBeenDetermined') NOT NULL,
	`groupMemberId` varchar(40),
	`battleId` varchar(40) NOT NULL,
	`color` enum('red','blue','toBeDetermined','none'),
	CONSTRAINT `breakers_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `cyphers`;
CREATE TABLE `cyphers` (
	`id` varchar(40) NOT NULL,
	`index` int NOT NULL,
	`arenaId` varchar(40) NOT NULL,
	`boards` json NOT NULL,
	`referees` json NOT NULL,
	`finishedBattleSets` json NOT NULL,
	`runningBattleSets` json NOT NULL,
	`pendingBattleSets` json NOT NULL,
	CONSTRAINT `cyphers_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `formats`;
CREATE TABLE `formats` (
	`id` varchar(40) NOT NULL,
	`eventId` varchar(40) NOT NULL,
	`status` enum('new','ready','running','finished') NOT NULL,
	CONSTRAINT `formats_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `grade_schemas`;
CREATE TABLE `grade_schemas` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`type` enum('percentage','vote') NOT NULL,
	`dimensions` json NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	CONSTRAINT `grade_schemas_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `gradings`;
CREATE TABLE `gradings` (
	`id` varchar(40) NOT NULL,
	`refereeId` varchar(40) NOT NULL,
	`roundId` varchar(40) NOT NULL,
	`ratings` json NOT NULL,
	CONSTRAINT `gradings_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `group_members`;
CREATE TABLE `group_members` (
	`id` varchar(40) NOT NULL,
	`groupId` varchar(40) NOT NULL,
	`participantId` varchar(40) NOT NULL,
	`standing` int,
	`score` int,
	`round` int,
	`vote` int,
	CONSTRAINT `group_members_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `groups`;
CREATE TABLE `groups` (
	`id` varchar(40) NOT NULL,
	`index` int NOT NULL,
	`phaseId` varchar(40) NOT NULL,
	CONSTRAINT `groups_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `participants`;
CREATE TABLE `participants` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`bibNo` varchar(255) NOT NULL,
	`isExempt` boolean NOT NULL,
	`initialRank` int,
	`type` enum('individual','team') NOT NULL,
	`representId` varchar(40) NOT NULL,
	`athletes` json NOT NULL,
	`eventId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `participants_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `phases`;
CREATE TABLE `phases` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`status` enum('new','ready','running','finished') NOT NULL,
	`index` int NOT NULL,
	`type` enum('selection','qualification','roundRobin','knockout','sevenToSmoke','countryBattle','soloStandings') NOT NULL,
	`schema` json NOT NULL,
	`alias` json NOT NULL,
	`formatId` varchar(40) NOT NULL,
	`eventId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `phases_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `referees`;
CREATE TABLE `referees` (
	`id` varchar(40) NOT NULL,
	`officialId` varchar(40) NOT NULL,
	`index` int NOT NULL,
	`name` varchar(40) NOT NULL,
	`avatar` varchar(40) NOT NULL,
	`battleId` varchar(40) NOT NULL,
	CONSTRAINT `referees_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `rounds`;
CREATE TABLE `rounds` (
	`id` varchar(40) NOT NULL,
	`index` int NOT NULL,
	`battleId` varchar(40) NOT NULL,
	`summaries` json NOT NULL,
	CONSTRAINT `rounds_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `schedules`;
CREATE TABLE `schedules` (
	`id` varchar(40) NOT NULL,
	`status` enum('new','ready','running','finished') NOT NULL,
	`matchId` varchar(40) NOT NULL,
	CONSTRAINT `schedules_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `sections`;
CREATE TABLE `sections` (
	`id` varchar(40) NOT NULL,
	`index` int NOT NULL,
	`phaseId` varchar(40) NOT NULL,
	`unitId` varchar(40) NOT NULL,
	`cypher` int NOT NULL,
	`alias` varchar(255) NOT NULL,
	CONSTRAINT `sections_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `units`;
CREATE TABLE `units` (
	`id` varchar(40) NOT NULL,
	`index` int NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`scheduleId` varchar(40) NOT NULL,
	`expectedStartFrom` timestamp NULL DEFAULT NULL,
	`expectedEndAt` timestamp NULL DEFAULT NULL,
	`actualStartFrom` timestamp NULL DEFAULT NULL,
	`actualEndAt` timestamp NULL DEFAULT NULL,
	`status` enum('new','ready','running','finished') NOT NULL,
	`arenaSchema` json,
	`tenantId` varchar(40) NOT NULL,
	CONSTRAINT `units_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `activities`;
CREATE TABLE `activities` (
	`id` varchar(40) NOT NULL,
	`maxNumOfApps` int NOT NULL,
	`requirement` json NOT NULL,
	`registrationStartFrom` datetime NOT NULL,
	`registrationEndAt` datetime NOT NULL,
	`checkInStartFrom` datetime,
	`checkInEndAt` datetime,
	`inputFields` json NOT NULL,
	`uploadFields` json NOT NULL,
	`payment` json NOT NULL,
	`remark` longtext,
	`eventId` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	CONSTRAINT `activities_id` PRIMARY KEY(`id`),
	CONSTRAINT `activities_eventId_unique` UNIQUE(`eventId`)
);

DROP TABLE IF EXISTS `applications`;
CREATE TABLE `applications` (
	`id` varchar(40) NOT NULL,
	`state` enum('approved','rejected','pending','noShow','checkedIn') NOT NULL,
	`bibNo` varchar(255),
	`userId` varchar(40),
	`activityId` varchar(40) NOT NULL,
	`type` enum('personal','group') NOT NULL,
	`representId` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`phone` varchar(255) NOT NULL,
	`profiles` json NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `applications_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `cards`;
CREATE TABLE `cards` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255),
	`phone` varchar(255),
	`idCard` varchar(255),
	`idCardPhoto` json,
	`insurance` json,
	`emergency` varchar(255),
	`userId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `cards_id` PRIMARY KEY(`id`),
	CONSTRAINT `cards_userId_unique` UNIQUE(`userId`)
);

DROP TABLE IF EXISTS `athletes`;
CREATE TABLE `athletes` (
	`id` varchar(40) NOT NULL,
	`nickname` varchar(255),
	`clubName` varchar(255),
	`country` varchar(255),
	`artPhotoPath` varchar(255),
	`userId` varchar(40),
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `athletes_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `events`;
CREATE TABLE `events` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`type` enum('single','crew') NOT NULL,
	`style` enum('breaking','locking','popping','routing') NOT NULL,
	`status` enum('new','running','finished') NOT NULL DEFAULT 'new',
	`bibNoSpec` json NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `events_id` PRIMARY KEY(`id`),
	CONSTRAINT `events_name_matchId_unique` UNIQUE(`name`,`matchId`)
);

DROP TABLE IF EXISTS `introductions`;
CREATE TABLE `introductions` (
	`content` longtext NOT NULL,
	`type` enum('match','season','official') NOT NULL,
	`ownerId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `introductions_type_ownerId_unique` UNIQUE(`type`,`ownerId`)
);

DROP TABLE IF EXISTS `matches`;
CREATE TABLE `matches` (
	`id` varchar(40) NOT NULL,
	`location` json,
	`name` varchar(255) NOT NULL,
	`status` enum('new','running','finished') NOT NULL DEFAULT 'new',
	`visualPath` varchar(255),
	`competitionStartFrom` datetime NOT NULL,
	`competitionEndAt` datetime NOT NULL,
	`seasonId` varchar(40),
	`tenantId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `matches_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `moments`;
CREATE TABLE `moments` (
	`id` varchar(40) NOT NULL,
	`path` varchar(255) NOT NULL,
	`description` varchar(255),
	`matchId` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `moments_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `officials`;
CREATE TABLE `officials` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`title` varchar(255),
	`country` varchar(255) NOT NULL,
	`functionType` enum('dj','mc','judge','headJudge','chair','callRoomOfficial','checkInOfficial') NOT NULL,
	`avatarPath` varchar(255),
	`matchId` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`userId` varchar(40),
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `officials_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `seasons`;
CREATE TABLE `seasons` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`logoPath` varchar(255),
	`visualPath` varchar(255),
	`startFrom` datetime,
	`endAt` datetime,
	`tenantId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `seasons_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `team_members`;
CREATE TABLE `team_members` (
	`id` varchar(40) NOT NULL,
	`teamId` varchar(40) NOT NULL,
	`athleteId` varchar(40) NOT NULL,
	`userId` varchar(40) NOT NULL,
	`isOwner` boolean NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `team_members_id` PRIMARY KEY(`id`),
	CONSTRAINT `team_members_teamId_athleteId_unique` UNIQUE(`teamId`,`athleteId`),
	CONSTRAINT `team_members_teamId_athleteId_userId_unique` UNIQUE(`teamId`,`athleteId`,`userId`)
);

DROP TABLE IF EXISTS `teams`;
CREATE TABLE `teams` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` varchar(255) NOT NULL,
	`logoPath` varchar(255) NOT NULL,
	`clubName` varchar(255),
	`country` varchar(255),
	`userId` varchar(40),
	`invite` json,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `teams_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `code_passports`;
CREATE TABLE `code_passports` (
	`code` varchar(255) NOT NULL,
	`userId` varchar(40) NOT NULL,
	CONSTRAINT `code_passports_code_unique` UNIQUE(`code`),
	CONSTRAINT `code_passports_userId_unique` UNIQUE(`userId`)
);

DROP TABLE IF EXISTS `normal_passports`;
CREATE TABLE `normal_passports` (
	`username` varchar(255) NOT NULL,
	`email` varchar(255),
	`phone` varchar(255),
	`password` varchar(255) NOT NULL,
	`userId` varchar(40) NOT NULL,
	CONSTRAINT `normal_passports_username_unique` UNIQUE(`username`),
	CONSTRAINT `normal_passports_email_unique` UNIQUE(`email`),
	CONSTRAINT `normal_passports_phone_unique` UNIQUE(`phone`),
	CONSTRAINT `normal_passports_userId_unique` UNIQUE(`userId`)
);

DROP TABLE IF EXISTS `refresh_tokens`;
CREATE TABLE `refresh_tokens` (
	`token` varchar(500) NOT NULL,
	`platform` enum('web','mobileApp','wechatMiniProgram') NOT NULL,
	`userId` varchar(40) NOT NULL,
	CONSTRAINT `refresh_tokens_token_unique` UNIQUE(`token`),
	CONSTRAINT `refresh_tokens_userId_unique` UNIQUE(`userId`),
	CONSTRAINT `refresh_tokens_platform_userId_unique` UNIQUE(`platform`,`userId`)
);

DROP TABLE IF EXISTS `tenants`;
CREATE TABLE `tenants` (
	`id` varchar(40) NOT NULL,
	`name` varchar(255) NOT NULL,
	`phone` varchar(255),
	`avatarPath` varchar(255),
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tenants_id` PRIMARY KEY(`id`),
	CONSTRAINT `tenants_name_unique` UNIQUE(`name`)
);

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
	`id` varchar(40) NOT NULL,
	`nickname` varchar(255),
	`role` enum('admin','judge','headJudge','chair','player','tenantAdmin','callRoomOfficial','checkInOfficial') NOT NULL,
	`avatarPath` varchar(255),
	`isBlocked` boolean NOT NULL DEFAULT false,
	`isTenantOwner` boolean NOT NULL DEFAULT false,
	`tenantId` varchar(40),
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`)
);

DROP TABLE IF EXISTS `wechat_passports`;
CREATE TABLE `wechat_passports` (
	`openId` varchar(255) NOT NULL,
	`unionId` varchar(255),
	`sessionKey` varchar(255) NOT NULL,
	`userId` varchar(40) NOT NULL,
	CONSTRAINT `wechat_passports_openId_unique` UNIQUE(`openId`),
	CONSTRAINT `wechat_passports_unionId_unique` UNIQUE(`unionId`),
	CONSTRAINT `wechat_passports_sessionKey_unique` UNIQUE(`sessionKey`),
	CONSTRAINT `wechat_passports_userId_unique` UNIQUE(`userId`)
);

DROP TABLE IF EXISTS `tenant_sub_accounts`;
CREATE TABLE `tenant_sub_accounts` (
	`userId` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`subRole` enum('eventOps','enrollOps','scheduleOps','viewer') NOT NULL,
	`status` enum('active','disabled') NOT NULL DEFAULT 'active',
	`createdByUserId` varchar(40) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	`updatedAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `tenant_sub_accounts_userId` PRIMARY KEY(`userId`)
);
CREATE INDEX `idx_sub_accounts_tenant_status` ON `tenant_sub_accounts` (`tenantId`,`status`);

DROP TABLE IF EXISTS `audit_logs`;
CREATE TABLE `audit_logs` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`actorUserId` varchar(40) NOT NULL,
	`action` varchar(64) NOT NULL,
	`entityType` varchar(40),
	`entityId` varchar(40),
	`method` varchar(16) NOT NULL,
	`path` varchar(255) NOT NULL,
	`statusCode` int NOT NULL,
	`payloadJson` json,
	`ip` varchar(64),
	`createdAt` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
CREATE INDEX `idx_audit_logs_tenant_created_at` ON `audit_logs` (`tenantId`,`createdAt`);
CREATE INDEX `idx_audit_logs_actor_created_at` ON `audit_logs` (`actorUserId`,`createdAt`);

ALTER TABLE `arena_schemas` ADD CONSTRAINT `arena_schemas_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `arenas` ADD CONSTRAINT `arenas_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `arenas` ADD CONSTRAINT `arenas_unitId_units_id_fk` FOREIGN KEY (`unitId`) REFERENCES `units`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `battles` ADD CONSTRAINT `battles_groupId_groups_id_fk` FOREIGN KEY (`groupId`) REFERENCES `groups`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `battles` ADD CONSTRAINT `battles_phaseId_phases_id_fk` FOREIGN KEY (`phaseId`) REFERENCES `phases`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `boards` ADD CONSTRAINT `boards_arenaId_arenas_id_fk` FOREIGN KEY (`arenaId`) REFERENCES `arenas`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `board_displays` ADD CONSTRAINT `board_displays_boardId_boards_id_fk` FOREIGN KEY (`boardId`) REFERENCES `boards`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `board_displays` ADD CONSTRAINT `board_displays_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `breakers` ADD CONSTRAINT `breakers_battleId_battles_id_fk` FOREIGN KEY (`battleId`) REFERENCES `battles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `cyphers` ADD CONSTRAINT `cyphers_arenaId_arenas_id_fk` FOREIGN KEY (`arenaId`) REFERENCES `arenas`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `formats` ADD CONSTRAINT `formats_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `gradings` ADD CONSTRAINT `gradings_roundId_rounds_id_fk` FOREIGN KEY (`roundId`) REFERENCES `rounds`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `group_members` ADD CONSTRAINT `group_members_groupId_groups_id_fk` FOREIGN KEY (`groupId`) REFERENCES `groups`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `group_members` ADD CONSTRAINT `group_members_participantId_participants_id_fk` FOREIGN KEY (`participantId`) REFERENCES `participants`(`id`) ON DELETE no action ON UPDATE no action;
ALTER TABLE `groups` ADD CONSTRAINT `groups_phaseId_phases_id_fk` FOREIGN KEY (`phaseId`) REFERENCES `phases`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `participants` ADD CONSTRAINT `participants_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `phases` ADD CONSTRAINT `phases_formatId_formats_id_fk` FOREIGN KEY (`formatId`) REFERENCES `formats`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `phases` ADD CONSTRAINT `phases_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `referees` ADD CONSTRAINT `referees_battleId_battles_id_fk` FOREIGN KEY (`battleId`) REFERENCES `battles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `rounds` ADD CONSTRAINT `rounds_battleId_battles_id_fk` FOREIGN KEY (`battleId`) REFERENCES `battles`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `schedules` ADD CONSTRAINT `schedules_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `sections` ADD CONSTRAINT `sections_phaseId_phases_id_fk` FOREIGN KEY (`phaseId`) REFERENCES `phases`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `sections` ADD CONSTRAINT `sections_unitId_units_id_fk` FOREIGN KEY (`unitId`) REFERENCES `units`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `units` ADD CONSTRAINT `units_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `units` ADD CONSTRAINT `units_scheduleId_schedules_id_fk` FOREIGN KEY (`scheduleId`) REFERENCES `schedules`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `activities` ADD CONSTRAINT `activities_eventId_events_id_fk` FOREIGN KEY (`eventId`) REFERENCES `events`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `activities` ADD CONSTRAINT `activities_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `applications` ADD CONSTRAINT `applications_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `applications` ADD CONSTRAINT `applications_activityId_activities_id_fk` FOREIGN KEY (`activityId`) REFERENCES `activities`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `cards` ADD CONSTRAINT `cards_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `athletes` ADD CONSTRAINT `athletes_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;
ALTER TABLE `events` ADD CONSTRAINT `events_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `events` ADD CONSTRAINT `events_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `matches` ADD CONSTRAINT `matches_seasonId_seasons_id_fk` FOREIGN KEY (`seasonId`) REFERENCES `seasons`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `matches` ADD CONSTRAINT `matches_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `moments` ADD CONSTRAINT `moments_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `moments` ADD CONSTRAINT `moments_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officials` ADD CONSTRAINT `officials_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officials` ADD CONSTRAINT `officials_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officials` ADD CONSTRAINT `officials_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;
ALTER TABLE `seasons` ADD CONSTRAINT `seasons_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `team_members` ADD CONSTRAINT `team_members_teamId_teams_id_fk` FOREIGN KEY (`teamId`) REFERENCES `teams`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `team_members` ADD CONSTRAINT `team_members_athleteId_athletes_id_fk` FOREIGN KEY (`athleteId`) REFERENCES `athletes`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `team_members` ADD CONSTRAINT `team_members_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `teams` ADD CONSTRAINT `teams_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;
ALTER TABLE `code_passports` ADD CONSTRAINT `code_passports_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `normal_passports` ADD CONSTRAINT `normal_passports_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `refresh_tokens` ADD CONSTRAINT `refresh_tokens_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `users` ADD CONSTRAINT `users_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `wechat_passports` ADD CONSTRAINT `wechat_passports_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `tenant_sub_accounts` ADD CONSTRAINT `tenant_sub_accounts_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `tenant_sub_accounts` ADD CONSTRAINT `tenant_sub_accounts_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;

DROP TABLE IF EXISTS `officiating_advancement_applications`;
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

DROP TABLE IF EXISTS `officiating_advancement_mappings`;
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

DROP TABLE IF EXISTS `officiating_audit_logs`;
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

DROP TABLE IF EXISTS `officiating_battle_results`;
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

DROP TABLE IF EXISTS `officiating_correction_cases`;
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

DROP TABLE IF EXISTS `officiating_publications`;
CREATE TABLE `officiating_publications` (
	`id` varchar(40) NOT NULL,
	`tenantId` varchar(40) NOT NULL,
	`matchId` varchar(40) NOT NULL,
	`eventId` varchar(40) NOT NULL,
	`phaseId` varchar(40) NOT NULL,
	`groupId` varchar(40) NOT NULL,
	`battleId` varchar(40) NOT NULL,
	`battleSnapshot` json NOT NULL,
	`judgeOfficialIds` json NOT NULL,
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

DROP TABLE IF EXISTS `officiating_ranking_snapshots`;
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

DROP TABLE IF EXISTS `officiating_rule_configs`;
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

DROP TABLE IF EXISTS `officiating_score_cards`;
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

DROP TABLE IF EXISTS `officiating_tasks`;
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
ALTER TABLE `officiating_correction_cases` ADD CONSTRAINT `officiating_correction_cases_publicationId_fk` FOREIGN KEY (`publicationId`) REFERENCES `officiating_publications`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `officiating_correction_cases` ADD CONSTRAINT `officiating_correction_cases_taskId_officiating_tasks_id_fk` FOREIGN KEY (`taskId`) REFERENCES `officiating_tasks`(`id`) ON DELETE cascade ON UPDATE no action;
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

SET FOREIGN_KEY_CHECKS = 1;
