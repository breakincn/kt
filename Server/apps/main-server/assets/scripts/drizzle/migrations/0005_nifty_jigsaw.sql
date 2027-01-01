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

ALTER TABLE `users` ADD `isTenantOwner` boolean DEFAULT false NOT NULL;
CREATE INDEX `idx_audit_logs_tenant_created_at` ON `audit_logs` (`tenantId`,`createdAt`);
CREATE INDEX `idx_audit_logs_actor_created_at` ON `audit_logs` (`actorUserId`,`createdAt`);
CREATE INDEX `idx_sub_accounts_tenant_status` ON `tenant_sub_accounts` (`tenantId`,`status`);
ALTER TABLE `tenant_sub_accounts` ADD CONSTRAINT `tenant_sub_accounts_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE cascade ON UPDATE no action;
ALTER TABLE `tenant_sub_accounts` ADD CONSTRAINT `tenant_sub_accounts_tenantId_tenants_id_fk` FOREIGN KEY (`tenantId`) REFERENCES `tenants`(`id`) ON DELETE cascade ON UPDATE no action;

-- 存量租户管理员回填为主账号；漏回填会让现有后台账号被子账号权限拦住
UPDATE `users` SET `isTenantOwner` = true WHERE `role` = 'tenantAdmin';
