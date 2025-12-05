import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import { z } from "zod";
import { invokeLLM } from "./_core/llm";
import * as db from "./db";

const QUESTION_CATEGORIES = ["general", "science", "history", "sports", "literature", "geography", "arts", "technology"];

async function generateQuestion(difficulty: string, category: string): Promise<{ question: string; answer: string }> {
  const categoryPrompt = category === "general" ? "general knowledge" : category;
  const difficultyDescriptions = {
    easy: "simple and well-known facts",
    medium: "general knowledge requiring some thinking",
    hard: "complex questions needing deeper knowledge"
  };

  const prompt = `Generate a trivia question about ${categoryPrompt} with ${difficultyDescriptions[difficulty as keyof typeof difficultyDescriptions] || "medium difficulty"}. 
  
  Return ONLY valid JSON in this exact format (no markdown, no extra text):
  {"question": "Your question here?", "answer": "The correct answer"}`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: "system", content: "You are a trivia question generator. Always respond with valid JSON only." } as any,
        { role: "user", content: prompt } as any
      ],
    });

    const content = response.choices[0]?.message.content;
    if (!content) throw new Error("No response from LLM");
    
    const contentStr = typeof content === 'string' ? content : '';
    const parsed = JSON.parse(contentStr);
    return { question: parsed.question, answer: parsed.answer };
  } catch (error) {
    console.error("LLM generation error:", error);
    throw new Error("Failed to generate question");
  }
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  game: router({
    create: protectedProcedure
      .input(z.object({
        playerName: z.string().min(1),
        difficulty: z.enum(["easy", "medium", "hard"]),
        category: z.enum(QUESTION_CATEGORIES as [string, ...string[]]),
        maxRounds: z.number().min(1).max(10),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user) throw new Error("Not authenticated");
        const game = await db.createGame(input.difficulty, input.category, input.maxRounds);
        if (!game.id) throw new Error("Failed to create game");
        
        await db.addPlayerToGame(game.id, ctx.user.id, input.playerName);
        
        return {
          gameId: game.id,
          code: game.code,
          status: "waiting",
        };
      }),

    join: protectedProcedure
      .input(z.object({
        code: z.string().length(6),
        playerName: z.string().min(1),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user) throw new Error("Not authenticated");
        const game = await db.getGameByCode(input.code);
        if (!game) throw new Error("Game not found");
        if (game.status !== "waiting") throw new Error("Game already started");

        const existingPlayers = await db.getGamePlayers(game.id);
        if (existingPlayers.length >= 2) throw new Error("Game is full");

        await db.addPlayerToGame(game.id, ctx.user.id, input.playerName);
        
        // If both players joined, start the game
        const updatedPlayers = await db.getGamePlayers(game.id);
        if (updatedPlayers.length === 2) {
          await db.updateGameStatus(game.id, "active");
        }

        return {
          gameId: game.id,
          status: game.status === "waiting" && updatedPlayers.length === 2 ? "active" : "waiting",
        };
      }),

    getState: publicProcedure
      .input(z.object({ gameId: z.number() }))
      .query(async ({ input }) => {
        const game = await db.getGameById(input.gameId);
        if (!game) throw new Error("Game not found");

        const gamePlayers = await db.getGamePlayers(input.gameId);
        const currentRound = await db.getCurrentRound(input.gameId);
        const latestQuestion = await db.getLatestQuestion(input.gameId);

        return {
          gameId: game.id,
          code: game.code,
          status: game.status,
          difficulty: game.difficulty,
          category: game.category,
          maxRounds: game.maxRounds,
          currentRound: game.currentRound,
          players: gamePlayers.map(p => ({
            id: p.id,
            name: p.name,
            score: p.score,
            roundsWon: p.roundsWon,
          })),
          currentRoundState: currentRound ? {
            id: currentRound.id,
            status: currentRound.status,
            buzzedPlayerId: currentRound.buzzedPlayerId,
            answeredPlayerId: currentRound.answeredPlayerId,
            isCorrect: currentRound.isCorrect,
          } : null,
          question: latestQuestion ? {
            id: latestQuestion.id,
            text: latestQuestion.question,
            correctAnswer: latestQuestion.correctAnswer,
          } : null,
        };
      }),

    startRound: protectedProcedure
      .input(z.object({ gameId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user) throw new Error("Not authenticated");
        const game = await db.getGameById(input.gameId);
        if (!game) throw new Error("Game not found");
        if (game.status !== "active") throw new Error("Game is not active");

        const nextRound = game.currentRound + 1;
        if (nextRound > game.maxRounds) throw new Error("Game is complete");

        // Generate question using AI
        const { question, answer } = await generateQuestion(game.difficulty, game.category);
        
        // Save question to database
        const questionId = await db.saveQuestion(
          input.gameId,
          nextRound,
          question,
          answer,
          game.difficulty,
          game.category
        );

        if (!questionId) throw new Error("Failed to save question");

        // Create round
        const roundId = await db.createRound(input.gameId, nextRound, questionId);
        
        // Update game round
        await db.updateGameRound(input.gameId, nextRound);

        return {
          roundId,
          roundNumber: nextRound,
          question,
        };
      }),

    buzz: protectedProcedure
      .input(z.object({ gameId: z.number(), roundId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user) throw new Error("Not authenticated");
        const currentRound = await db.getCurrentRound(input.gameId);
        if (!currentRound) throw new Error("No active round");
        if (currentRound.status !== "waiting") throw new Error("Round already buzzed");

        const gamePlayers = await db.getGamePlayers(input.gameId);
        const currentPlayer = gamePlayers.find(p => p.userId === ctx.user.id);
        if (!currentPlayer) throw new Error("Player not in game");

        await db.recordBuzz(input.roundId, currentPlayer.id);

        return {
          buzzedPlayerId: currentPlayer.id,
          status: "buzzed",
        };
      }),

    submitAnswer: protectedProcedure
      .input(z.object({ 
        gameId: z.number(), 
        roundId: z.number(),
        answer: z.string(),
      }))
      .mutation(async ({ input, ctx }) => {
        if (!ctx.user) throw new Error("Not authenticated");
        const currentRound = await db.getCurrentRound(input.gameId);
        if (!currentRound) throw new Error("No active round");
        if (currentRound.status !== "buzzed") throw new Error("No one has buzzed yet");

        const question = await db.getLatestQuestion(input.gameId);
        if (!question) throw new Error("Question not found");

        const gamePlayers = await db.getGamePlayers(input.gameId);
        const currentPlayer = gamePlayers.find(p => p.userId === ctx.user.id);
        if (!currentPlayer) throw new Error("Player not in game");

        const isCorrect = input.answer.toLowerCase().trim() === question.correctAnswer.toLowerCase().trim();

        await db.submitAnswer(input.roundId, currentPlayer.id, isCorrect);

        if (isCorrect) {
          await db.updatePlayerScore(currentPlayer.id, 10);
          const buzzedPlayer = gamePlayers.find(p => p.id === currentRound.buzzedPlayerId);
          if (buzzedPlayer?.id === currentPlayer.id) {
            await db.updatePlayerRoundsWon(currentPlayer.id);
          }
        }

        // Check if game is complete
        const game = await db.getGameById(input.gameId);
        const updatedPlayers = await db.getGamePlayers(input.gameId);
        
        let gameComplete = false;
        let winner = null;

        if (game && updatedPlayers.length > 0) {
          const maxRoundsWon = Math.max(...updatedPlayers.map(p => p.roundsWon));
          if (maxRoundsWon >= game.maxRounds) {
            gameComplete = true;
            winner = updatedPlayers.find(p => p.roundsWon === maxRoundsWon);
            await db.updateGameStatus(input.gameId, "completed");
          }
        }

        return {
          isCorrect,
          correctAnswer: question.correctAnswer,
          gameComplete,
          winner: winner ? { id: winner.id, name: winner.name, score: winner.score } : null,
        };
      }),
  }),
});

export type AppRouter = typeof appRouter;
