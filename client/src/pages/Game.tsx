import { useEffect, useState, useRef } from "react";
import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Zap, Copy, Check } from "lucide-react";

export default function Game() {
  const { gameId } = useParams<{ gameId: string }>();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const gameIdNum = parseInt(gameId || "0");

  const [gameState, setGameState] = useState<any>(null);
  const [answer, setAnswer] = useState("");
  const [buzzed, setBuzzed] = useState(false);
  const [answered, setAnswered] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [copied, setCopied] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Queries and mutations
  const gameStateQuery = trpc.game.getState.useQuery(
    { gameId: gameIdNum },
    { enabled: !!gameIdNum, refetchInterval: 2000 }
  );

  const startRoundMutation = trpc.game.startRound.useMutation();
  const buzzMutation = trpc.game.buzz.useMutation();
  const submitAnswerMutation = trpc.game.submitAnswer.useMutation();

  useEffect(() => {
    if (gameStateQuery.data) {
      setGameState(gameStateQuery.data);
    }
  }, [gameStateQuery.data]);

  const handleStartRound = async () => {
    try {
      const result = await startRoundMutation.mutateAsync({ gameId: gameIdNum });
      setShowAnswer(false);
      setBuzzed(false);
      setAnswered(false);
      setAnswer("");
      toast.success("Round started!");
    } catch (error: any) {
      toast.error(error.message || "Failed to start round");
    }
  };

  const handleBuzz = async () => {
    if (!gameState?.currentRoundState?.id) {
      toast.error("No active round");
      return;
    }

    try {
      await buzzMutation.mutateAsync({
        gameId: gameIdNum,
        roundId: gameState.currentRoundState.id,
      });
      setBuzzed(true);
      toast.success("You buzzed in!");
    } catch (error: any) {
      toast.error(error.message || "Failed to buzz");
    }
  };

  const handleSubmitAnswer = async () => {
    if (!answer.trim()) {
      toast.error("Please enter an answer");
      return;
    }

    try {
      const result = await submitAnswerMutation.mutateAsync({
        gameId: gameIdNum,
        roundId: gameState.currentRoundState.id,
        answer: answer.trim(),
      });

      setShowAnswer(true);
      setAnswered(true);

      if (result.gameComplete) {
        toast.success(`Game Over! ${result.winner?.name} wins!`);
      } else if (result.isCorrect) {
        toast.success("Correct!");
      } else {
        toast.error("Incorrect!");
      }
    } catch (error: any) {
      toast.error(error.message || "Failed to submit answer");
    }
  };

  const copyGameCode = () => {
    if (gameState?.code) {
      navigator.clipboard.writeText(gameState.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!gameState) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-green-50 flex items-center justify-center">
        <Card className="p-8">
          <div className="animate-spin">
            <Zap className="w-8 h-8 text-purple-600" />
          </div>
          <p className="mt-4 text-gray-600">Loading game...</p>
        </Card>
      </div>
    );
  }

  const currentPlayer = gameState.players?.find((p: any) => p.id === user?.id);
  const opponent = gameState.players?.find((p: any) => p.id !== user?.id);
  const isWaitingForPlayers = gameState.status === "waiting" && gameState.players.length < 2;
  const isGameComplete = gameState.status === "completed";

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-green-50 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-purple-600 to-green-600 p-2 rounded-full">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-green-600 bg-clip-text text-transparent">
              Buzz-In Trivia
            </h1>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLocation("/")}
          >
            Leave Game
          </Button>
        </div>

        {/* Game Info */}
        <div className="grid md:grid-cols-3 gap-4 mb-6">
          <Card className="p-4 bg-white">
            <p className="text-sm text-gray-600">Game Code</p>
            <div className="flex items-center gap-2 mt-2">
              <p className="text-2xl font-bold font-mono text-purple-600">{gameState.code}</p>
              <Button
                size="sm"
                variant="ghost"
                onClick={copyGameCode}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </Card>

          <Card className="p-4 bg-white">
            <p className="text-sm text-gray-600">Category</p>
            <p className="text-lg font-semibold text-green-600 mt-2 capitalize">
              {gameState.category}
            </p>
          </Card>

          <Card className="p-4 bg-white">
            <p className="text-sm text-gray-600">Round</p>
            <p className="text-lg font-semibold text-purple-600 mt-2">
              {gameState.currentRound} / {gameState.maxRounds}
            </p>
          </Card>
        </div>

        {/* Waiting for Players */}
        {isWaitingForPlayers && (
          <Card className="p-8 text-center border-2 border-purple-200 mb-6">
            <div className="mb-4">
              <Zap className="w-12 h-12 text-purple-600 mx-auto animate-bounce" />
            </div>
            <h2 className="text-2xl font-bold text-purple-600 mb-2">Waiting for Player 2</h2>
            <p className="text-gray-600 mb-4">Share this code with your friend:</p>
            <div className="bg-purple-100 p-4 rounded-lg mb-4">
              <p className="text-4xl font-bold font-mono text-purple-600">{gameState.code}</p>
            </div>
            <p className="text-sm text-gray-500">Players joined: {gameState.players.length}/2</p>
          </Card>
        )}

        {/* Scoreboard */}
        {!isWaitingForPlayers && (
          <div className="grid md:grid-cols-2 gap-4 mb-6">
            {/* Current Player */}
            <Card className={`p-6 border-2 ${currentPlayer ? "border-purple-400 bg-purple-50" : "border-gray-200"}`}>
              <p className="text-sm text-gray-600">You</p>
              <p className="text-2xl font-bold text-purple-600 mt-1">{currentPlayer?.name}</p>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Score:</span>
                  <span className="font-semibold">{currentPlayer?.score}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Rounds Won:</span>
                  <span className="font-semibold">{currentPlayer?.roundsWon}</span>
                </div>
              </div>
            </Card>

            {/* Opponent */}
            <Card className={`p-6 border-2 ${opponent ? "border-green-400 bg-green-50" : "border-gray-200"}`}>
              <p className="text-sm text-gray-600">Opponent</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{opponent?.name || "Waiting..."}</p>
              {opponent && (
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Score:</span>
                    <span className="font-semibold">{opponent.score}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Rounds Won:</span>
                    <span className="font-semibold">{opponent.roundsWon}</span>
                  </div>
                </div>
              )}
            </Card>
          </div>
        )}

        {/* Question Display */}
        {!isWaitingForPlayers && gameState.question && (
          <Card className="p-8 mb-6 border-2 border-yellow-200 bg-yellow-50">
            <p className="text-sm text-gray-600 mb-2">Question</p>
            <h2 className="text-2xl font-bold text-gray-800 mb-6">
              {gameState.question.text}
            </h2>

            {/* Buzz Button */}
            {!buzzed && gameState.currentRoundState?.status === "waiting" && (
              <Button
                onClick={handleBuzz}
                disabled={buzzMutation.isPending}
                className="w-full h-24 text-2xl font-bold bg-gradient-to-r from-purple-600 to-green-600 hover:from-purple-700 hover:to-green-700 text-white rounded-lg"
              >
                {buzzMutation.isPending ? "Buzzing..." : "BUZZ IN!"}
              </Button>
            )}

            {/* Buzzed - Show Answer Input */}
            {buzzed && !answered && gameState.currentRoundState?.buzzedPlayerId === currentPlayer?.id && (
              <div className="space-y-4">
                <p className="text-lg font-semibold text-green-600">You buzzed in! Enter your answer:</p>
                <div className="flex gap-3">
                  <Input
                    placeholder="Your answer..."
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && handleSubmitAnswer()}
                    className="text-lg"
                  />
                  <Button
                    onClick={handleSubmitAnswer}
                    disabled={submitAnswerMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    {submitAnswerMutation.isPending ? "Submitting..." : "Submit"}
                  </Button>
                </div>
              </div>
            )}

            {/* Someone else buzzed */}
            {buzzed && gameState.currentRoundState?.buzzedPlayerId !== currentPlayer?.id && !answered && (
              <p className="text-lg font-semibold text-orange-600">
                {gameState.players.find((p: any) => p.id === gameState.currentRoundState.buzzedPlayerId)?.name} is answering...
              </p>
            )}

            {/* Show Answer */}
            {showAnswer && (
              <div className="space-y-4 mt-6 p-4 bg-white rounded-lg border-2 border-gray-200">
                <div>
                  <p className="text-sm text-gray-600">Correct Answer:</p>
                  <p className="text-xl font-bold text-green-600">{gameState.question.correctAnswer}</p>
                </div>
                {submitAnswerMutation.data && (
                  <div className={`p-4 rounded-lg ${submitAnswerMutation.data.isCorrect ? "bg-green-100" : "bg-red-100"}`}>
                    <p className={`font-semibold ${submitAnswerMutation.data.isCorrect ? "text-green-700" : "text-red-700"}`}>
                      {submitAnswerMutation.data.isCorrect ? "✓ Correct!" : "✗ Incorrect"}
                    </p>
                  </div>
                )}
                {!isGameComplete && (
                  <Button
                    onClick={handleStartRound}
                    disabled={startRoundMutation.isPending}
                    className="w-full bg-purple-600 hover:bg-purple-700"
                  >
                    {startRoundMutation.isPending ? "Starting..." : "Next Round"}
                  </Button>
                )}
              </div>
            )}
          </Card>
        )}

        {/* Start First Round Button */}
        {!isWaitingForPlayers && !gameState.question && !isGameComplete && (
          <Card className="p-8 text-center border-2 border-purple-200">
            <h2 className="text-2xl font-bold text-purple-600 mb-4">Ready to play?</h2>
            <Button
              onClick={handleStartRound}
              disabled={startRoundMutation.isPending}
              size="lg"
              className="bg-gradient-to-r from-purple-600 to-green-600 hover:from-purple-700 hover:to-green-700"
            >
              {startRoundMutation.isPending ? "Starting..." : "Start Round 1"}
            </Button>
          </Card>
        )}

        {/* Game Complete */}
        {isGameComplete && (
          <Card className="p-8 text-center border-2 border-green-400 bg-green-50">
            <div className="mb-4">
              <Zap className="w-16 h-16 text-green-600 mx-auto" />
            </div>
            <h2 className="text-3xl font-bold text-green-600 mb-2">Game Over!</h2>
            <div className="space-y-4 mt-6">
              {gameState.players.map((p: any) => (
                <div key={p.id} className={`p-4 rounded-lg ${p.roundsWon === gameState.maxRounds ? "bg-yellow-100 border-2 border-yellow-400" : ""}`}>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-gray-600">Rounds Won: {p.roundsWon} | Score: {p.score}</p>
                </div>
              ))}
            </div>
            <Button
              onClick={() => setLocation("/")}
              size="lg"
              className="w-full mt-6 bg-purple-600 hover:bg-purple-700"
            >
              Play Again
            </Button>
          </Card>
        )}
      </div>
    </div>
  );
}
