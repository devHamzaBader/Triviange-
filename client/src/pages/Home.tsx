import { useState, useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { Zap } from "lucide-react";
import { toast } from "sonner";
import { getLoginUrl } from "@/const";

const DIFFICULTIES = ["easy", "medium", "hard"];
const CATEGORIES = ["general", "science", "history", "sports", "literature", "geography", "arts", "technology"];

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<"menu" | "create" | "join">("menu");
  
  // Redirect to login if not authenticated
  useEffect(() => {
    if (isAuthenticated === false) {
      window.location.href = getLoginUrl();
    }
  }, [isAuthenticated]);
  
  // Create game state
  const [playerName, setPlayerName] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [category, setCategory] = useState("general");
  const [maxRounds, setMaxRounds] = useState("5");
  
  // Show loading state while checking auth
  if (isAuthenticated === undefined || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-green-50 flex items-center justify-center">
        <Card className="p-8">
          <div className="animate-spin inline-block">
            <Zap className="w-8 h-8 text-purple-600" />
          </div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </Card>
      </div>
    );
  }
  
  // Join game state
  const [gameCode, setGameCode] = useState("");
  const [joinPlayerName, setJoinPlayerName] = useState("");

  const createGameMutation = trpc.game.create.useMutation();
  const joinGameMutation = trpc.game.join.useMutation();

  const handleCreateGame = async () => {
    if (!playerName.trim()) {
      toast.error("Please enter your name");
      return;
    }

    try {
      const result = await createGameMutation.mutateAsync({
        playerName: playerName.trim(),
        difficulty: difficulty as "easy" | "medium" | "hard",
        category: category as any,
        maxRounds: parseInt(maxRounds),
      });

      setLocation(`/game/${result.gameId}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to create game");
    }
  };

  const handleJoinGame = async () => {
    if (!gameCode.trim()) {
      toast.error("Please enter a game code");
      return;
    }
    if (!joinPlayerName.trim()) {
      toast.error("Please enter your name");
      return;
    }

    try {
      const result = await joinGameMutation.mutateAsync({
        code: gameCode.toUpperCase(),
        playerName: joinPlayerName.trim(),
      });

      setLocation(`/game/${result.gameId}`);
    } catch (error: any) {
      toast.error(error.message || "Failed to join game");
    }
  };

  // Don't render anything while redirecting
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-green-50 flex items-center justify-center">
        <Card className="p-8">
          <div className="animate-spin inline-block">
            <Zap className="w-8 h-8 text-purple-600" />
          </div>
          <p className="mt-4 text-gray-600">Redirecting...</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-green-50 p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12 pt-8">
          <div className="flex justify-center mb-4">
            <div className="bg-gradient-to-br from-purple-600 to-green-600 p-4 rounded-full">
              <Zap className="w-8 h-8 text-white" />
            </div>
          </div>
          <h1 className="text-4xl font-bold mb-2 bg-gradient-to-r from-purple-600 to-green-600 bg-clip-text text-transparent">
            Buzz-In Trivia
          </h1>
          <p className="text-gray-600">Welcome, {user?.name}!</p>
        </div>

        {/* Main Menu */}
        {mode === "menu" && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-8 hover:shadow-lg transition-shadow cursor-pointer border-2 border-purple-200 hover:border-purple-400"
              onClick={() => setMode("create")}>
              <div className="text-center">
                <div className="bg-purple-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">✨</span>
                </div>
                <h2 className="text-2xl font-bold text-purple-600 mb-2">Create Game</h2>
                <p className="text-gray-600">Start a new game and share the code with a friend</p>
              </div>
            </Card>

            <Card className="p-8 hover:shadow-lg transition-shadow cursor-pointer border-2 border-green-200 hover:border-green-400"
              onClick={() => setMode("join")}>
              <div className="text-center">
                <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <span className="text-2xl">🎮</span>
                </div>
                <h2 className="text-2xl font-bold text-green-600 mb-2">Join Game</h2>
                <p className="text-gray-600">Enter a game code to join your friend's game</p>
              </div>
            </Card>
          </div>
        )}

        {/* Create Game Form */}
        {mode === "create" && (
          <Card className="p-8 border-2 border-purple-200">
            <h2 className="text-2xl font-bold text-purple-600 mb-6">Create New Game</h2>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="playerName">Your Name</Label>
                <Input
                  id="playerName"
                  placeholder="Enter your name"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="difficulty">Difficulty</Label>
                <Select value={difficulty} onValueChange={setDifficulty}>
                  <SelectTrigger id="difficulty" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DIFFICULTIES.map(d => (
                      <SelectItem key={d} value={d} className="capitalize">
                        {d.charAt(0).toUpperCase() + d.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="category">Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger id="category" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => (
                      <SelectItem key={c} value={c} className="capitalize">
                        {c.charAt(0).toUpperCase() + c.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="maxRounds">Best of (rounds)</Label>
                <Select value={maxRounds} onValueChange={setMaxRounds}>
                  <SelectTrigger id="maxRounds" className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 3, 5, 7, 10].map(r => (
                      <SelectItem key={r} value={r.toString()}>
                        Best of {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setMode("menu")}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleCreateGame}
                  disabled={createGameMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800"
                >
                  {createGameMutation.isPending ? "Creating..." : "Create Game"}
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* Join Game Form */}
        {mode === "join" && (
          <Card className="p-8 border-2 border-green-200">
            <h2 className="text-2xl font-bold text-green-600 mb-6">Join Game</h2>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="gameCode">Game Code</Label>
                <Input
                  id="gameCode"
                  placeholder="Enter 6-letter code"
                  value={gameCode}
                  onChange={(e) => setGameCode(e.target.value.toUpperCase())}
                  maxLength={6}
                  className="mt-1 text-center text-lg tracking-widest font-mono"
                />
              </div>

              <div>
                <Label htmlFor="joinName">Your Name</Label>
                <Input
                  id="joinName"
                  placeholder="Enter your name"
                  value={joinPlayerName}
                  onChange={(e) => setJoinPlayerName(e.target.value)}
                  className="mt-1"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => setMode("menu")}
                  className="flex-1"
                >
                  Back
                </Button>
                <Button
                  onClick={handleJoinGame}
                  disabled={joinGameMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
                >
                  {joinGameMutation.isPending ? "Joining..." : "Join Game"}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
