CREATE TABLE `games` (
	`id` int AUTO_INCREMENT NOT NULL,
	`code` varchar(6) NOT NULL,
	`status` enum('waiting','active','completed') NOT NULL DEFAULT 'waiting',
	`difficulty` enum('easy','medium','hard') NOT NULL DEFAULT 'medium',
	`category` varchar(50) NOT NULL DEFAULT 'general',
	`maxRounds` int NOT NULL DEFAULT 5,
	`currentRound` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `games_id` PRIMARY KEY(`id`),
	CONSTRAINT `games_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `players` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gameId` int NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(100) NOT NULL,
	`score` int NOT NULL DEFAULT 0,
	`roundsWon` int NOT NULL DEFAULT 0,
	`joinedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `players_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gameId` int NOT NULL,
	`roundNumber` int NOT NULL,
	`question` text NOT NULL,
	`correctAnswer` text NOT NULL,
	`difficulty` enum('easy','medium','hard') NOT NULL,
	`category` varchar(50) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `questions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rounds` (
	`id` int AUTO_INCREMENT NOT NULL,
	`gameId` int NOT NULL,
	`roundNumber` int NOT NULL,
	`questionId` int NOT NULL,
	`buzzedPlayerId` int,
	`answeredPlayerId` int,
	`isCorrect` int DEFAULT 0,
	`status` enum('waiting','buzzed','answered','completed') NOT NULL DEFAULT 'waiting',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `rounds_id` PRIMARY KEY(`id`)
);
