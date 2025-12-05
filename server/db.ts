import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, games, players, questions, rounds } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Game operations
export async function createGame(difficulty: string, category: string, maxRounds: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");

  const code = Math.random().toString(36).substring(2, 8).toUpperCase();
  await db.insert(games).values({
    code,
    difficulty: difficulty as "easy" | "medium" | "hard",
    category,
    maxRounds,
    status: "waiting",
  });
  
  const game = await db.select().from(games).where(eq(games.code, code)).limit(1);
  return { id: game[0]?.id, code };
}

export async function getGameByCode(code: string) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(games).where(eq(games.code, code)).limit(1);
  return result[0];
}

export async function getGameById(gameId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(games).where(eq(games.id, gameId)).limit(1);
  return result[0];
}

export async function addPlayerToGame(gameId: number, userId: number, name: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(players).values({
    gameId,
    userId,
    name,
    score: 0,
    roundsWon: 0,
  });
  
  const player = await db.select().from(players).where(eq(players.gameId, gameId)).limit(1);
  return player[0]?.id;
}

export async function getGamePlayers(gameId: number) {
  const db = await getDb();
  if (!db) return [];
  
  return await db.select().from(players).where(eq(players.gameId, gameId));
}

export async function updateGameStatus(gameId: number, status: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(games).set({ status: status as "waiting" | "active" | "completed" }).where(eq(games.id, gameId));
}

export async function updateGameRound(gameId: number, roundNumber: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(games).set({ currentRound: roundNumber }).where(eq(games.id, gameId));
}

// Question operations
export async function saveQuestion(gameId: number, roundNumber: number, question: string, correctAnswer: string, difficulty: string, category: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(questions).values({
    gameId,
    roundNumber,
    question,
    correctAnswer,
    difficulty: difficulty as "easy" | "medium" | "hard",
    category,
  });
  
  const q = await db.select().from(questions).where(eq(questions.gameId, gameId)).orderBy(desc(questions.createdAt)).limit(1);
  return q[0]?.id;
}

export async function getLatestQuestion(gameId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(questions).where(eq(questions.gameId, gameId)).orderBy(desc(questions.createdAt)).limit(1);
  return result[0];
}

// Round operations
export async function createRound(gameId: number, roundNumber: number, questionId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.insert(rounds).values({
    gameId,
    roundNumber,
    questionId,
    status: "waiting",
  });
  
  const round = await db.select().from(rounds).where(eq(rounds.gameId, gameId)).orderBy(desc(rounds.roundNumber)).limit(1);
  return round[0]?.id;
}

export async function getCurrentRound(gameId: number) {
  const db = await getDb();
  if (!db) return undefined;
  
  const result = await db.select().from(rounds).where(eq(rounds.gameId, gameId)).orderBy(desc(rounds.roundNumber)).limit(1);
  return result[0];
}

export async function recordBuzz(roundId: number, playerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(rounds).set({ buzzedPlayerId: playerId, status: "buzzed" }).where(eq(rounds.id, roundId));
}

export async function submitAnswer(roundId: number, playerId: number, isCorrect: boolean) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  await db.update(rounds).set({ answeredPlayerId: playerId, isCorrect: isCorrect ? 1 : -1, status: "answered" }).where(eq(rounds.id, roundId));
}

export async function updatePlayerScore(playerId: number, points: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const player = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  if (player[0]) {
    await db.update(players).set({ score: player[0].score + points }).where(eq(players.id, playerId));
  }
}

export async function updatePlayerRoundsWon(playerId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const player = await db.select().from(players).where(eq(players.id, playerId)).limit(1);
  if (player[0]) {
    await db.update(players).set({ roundsWon: player[0].roundsWon + 1 }).where(eq(players.id, playerId));
  }
}
