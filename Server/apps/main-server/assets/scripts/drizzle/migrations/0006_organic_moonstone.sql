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

ALTER TABLE `board_displays` ADD CONSTRAINT `board_displays_boardId_boards_id_fk` FOREIGN KEY (`boardId`) REFERENCES `boards`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `board_displays` ADD CONSTRAINT `board_displays_matchId_matches_id_fk` FOREIGN KEY (`matchId`) REFERENCES `matches`(`id`) ON DELETE cascade ON UPDATE no action;