"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { supabase } from "@/lib/supabase/client"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"
import GameWheel from "@/components/game-wheel"
import { ArrowLeft, Users, History, Pause, Trophy, Clock, Bell, Wifi, WifiOff } from "lucide-react"
import Link from "next/link"

interface Player {
  id: string
  player_name: string
  player_number: number
  is_admin: boolean
}

interface RoomData {
  id: string
  room_code: string
  status: string
  current_player_turn: number
  turn_count: number
  room_players: Player[]
}

interface Category {
  id: string
  name: string
  color: string
  shortName: string
}

interface GameHistory {
  id: string
  turn_number: number
  player_name: string
  category_name: string
  question: string
  category_color: string
  created_at: string
}

interface GameState {
  id: string
  room_id: string
  current_card_id: string | null
  wheel_result: string | null
  last_spin_by: number | null
  current_question: string | null
  current_category_color: string | null
}

interface GamePlayProps {
  initialRoomData: RoomData
}

export default function GamePlay({ initialRoomData }: GamePlayProps) {
  const [roomData, setRoomData] = useState<RoomData>(initialRoomData)
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null)
  const [currentCard, setCurrentCard] = useState<any>(null)
  const [isLoadingCard, setIsLoadingCard] = useState(false)
  const [gameHistory, setGameHistory] = useState<GameHistory[]>([])
  const [gameState, setGameState] = useState<GameState | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [showExitDialog, setShowExitDialog] = useState(false)
  const [isConnected, setIsConnected] = useState(true)
  const [notifications, setNotifications] = useState<string[]>([])
  const { toast } = useToast()
  const router = useRouter()

  useEffect(() => {
    // Load initial game state and history
    loadGameState()
    loadGameHistory()

    // Subscribe to real-time changes
    const gameChannel = supabase
      .channel(`game-${roomData.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "game_rooms",
          filter: `id=eq.${roomData.id}`,
        },
        (payload) => {
          handleRoomUpdate(payload)
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "game_state",
          filter: `room_id=eq.${roomData.id}`,
        },
        (payload) => {
          handleGameStateUpdate(payload)
        },
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "game_history",
          filter: `room_id=eq.${roomData.id}`,
        },
        (payload) => {
          handleHistoryUpdate(payload)
        },
      )
      .subscribe((status) => {
        setIsConnected(status === "SUBSCRIBED")
      })

    return () => {
      supabase.removeChannel(gameChannel)
    }
  }, [roomData.id])

  const loadGameState = async () => {
    const { data, error } = await supabase.from("game_state").select("*").eq("room_id", roomData.id).single()

    if (data && !error) {
      setGameState(data)
      if (data.current_card_id && data.wheel_result) {
        const { data: cardData } = await supabase.from("cards").select("*").eq("id", data.current_card_id).single()

        if (cardData) {
          setCurrentCard(cardData)
          setSelectedCategory({
            id: "temp",
            name: data.wheel_result,
            color: data.current_category_color || "#6B7280",
            shortName: data.wheel_result.toUpperCase(),
          })
        }
      }
    }
  }

  const loadGameHistory = async () => {
    const { data, error } = await supabase
      .from("game_history")
      .select("*")
      .eq("room_id", roomData.id)
      .order("turn_number", { ascending: true })

    if (data && !error) {
      setGameHistory(data)
    }
  }

  const handleRoomUpdate = async (payload: any) => {
    if (payload.eventType === "UPDATE") {
      const updatedRoom = payload.new
      setRoomData((prev) => ({
        ...prev,
        current_player_turn: updatedRoom.current_player_turn,
        turn_count: updatedRoom.turn_count,
        status: updatedRoom.status,
      }))

      const currentPlayer = roomData.room_players.find((p) => p.player_number === updatedRoom.current_player_turn)
      if (currentPlayer && updatedRoom.current_player_turn !== roomData.current_player_turn) {
        addNotification(`Es el turno de ${currentPlayer.player_name}`)
      }
    }
  }

  const handleGameStateUpdate = async (payload: any) => {
    if (payload.eventType === "UPDATE" || payload.eventType === "INSERT") {
      const newGameState = payload.new
      setGameState(newGameState)

      if (newGameState.last_spin_by !== getCurrentPlayerNumber() && newGameState.wheel_result) {
        const spinningPlayer = roomData.room_players.find((p) => p.player_number === newGameState.last_spin_by)
        addNotification(`${spinningPlayer?.player_name} giró la ruleta: ${newGameState.wheel_result}`)
      }
    }
  }

  const handleHistoryUpdate = (payload: any) => {
    if (payload.eventType === "INSERT") {
      const newHistoryEntry = payload.new
      setGameHistory((prev) => [...prev, newHistoryEntry])

      if (newHistoryEntry.player_name !== getCurrentPlayer()?.player_name) {
        addNotification(`${newHistoryEntry.player_name} respondió una pregunta de ${newHistoryEntry.category_name}`)
      }
    }
  }

  const addNotification = (message: string) => {
    setNotifications((prev) => [...prev, message])
    toast({
      title: "Actualización del juego",
      description: message,
    })
    setTimeout(() => {
      setNotifications((prev) => prev.filter((n) => n !== message))
    }, 5000)
  }

  const handleWheelResult = async (category: Category) => {
    const currentPlayer = getCurrentPlayer()
    if (!currentPlayer) {
      toast({
        title: "Error",
        description: "No se pudo identificar el jugador actual",
        variant: "destructive",
      })
      return
    }

    setSelectedCategory(category)
    setIsLoadingCard(true)

    try {
      // Get a random card from the selected category
      const { data: cards, error } = await supabase.from("cards").select("*").eq("category_id", category.id)

      if (error || !cards || cards.length === 0) {
        toast({
          title: "Error",
          description: "No se encontraron cartas para esta categoría",
          variant: "destructive",
        })
        return
      }

      // Select random card
      const randomCard = cards[Math.floor(Math.random() * cards.length)]
      setCurrentCard(randomCard)

      await supabase.from("game_history").insert({
        room_id: roomData.id,
        turn_number: roomData.turn_count || 1,
        player_number: currentPlayer.player_number,
        player_name: currentPlayer.player_name,
        category_name: category.name,
        category_color: category.color,
        question: randomCard.question,
        card_id: randomCard.id,
      })

      await supabase.from("game_state").upsert({
        room_id: roomData.id,
        current_card_id: randomCard.id,
        wheel_result: category.name,
        last_spin_by: roomData.current_player_turn,
        current_question: randomCard.question,
        current_category_color: category.color,
      })

      setTimeout(async () => {
        await nextTurn()
      }, 3000) // Wait 3 seconds to let player read the question
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al cargar la carta",
        variant: "destructive",
      })
    } finally {
      setIsLoadingCard(false)
    }
  }

  const nextTurn = async () => {
    const nextPlayer = roomData.current_player_turn === 1 ? 2 : 1
    const newTurnCount = (roomData.turn_count || 1) + 1

    const { error: roomError } = await supabase
      .from("game_rooms")
      .update({
        current_player_turn: nextPlayer,
        turn_count: newTurnCount,
      })
      .eq("id", roomData.id)

    const { error: stateError } = await supabase
      .from("game_state")
      .update({
        current_card_id: null,
        wheel_result: null,
        current_question: null,
        current_category_color: null,
      })
      .eq("room_id", roomData.id)

    if (roomError || stateError) {
      toast({
        title: "Error",
        description: "Error al cambiar turno",
        variant: "destructive",
      })
    } else {
      setSelectedCategory(null)
      setCurrentCard(null)
      setGameState(null)
    }
  }

  const getCurrentPlayer = () => {
    return roomData.room_players.find((p) => p.player_number === roomData.current_player_turn)
  }

  const getCurrentPlayerNumber = () => {
    return roomData.current_player_turn
  }

  const getOtherPlayer = () => {
    return roomData.room_players.find((p) => p.player_number !== roomData.current_player_turn)
  }

  const getPlayerStats = (playerNumber: number) => {
    return gameHistory.filter(
      (h) => h.player_name === roomData.room_players.find((p) => p.player_number === playerNumber)?.player_name,
    ).length
  }

  const endGame = async () => {
    const { error } = await supabase.from("game_rooms").update({ status: "finished" }).eq("id", roomData.id)

    if (error) {
      toast({
        title: "Error",
        description: "Error al terminar el juego",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Juego terminado",
        description: "¡Gracias por jugar!",
      })
      router.push(`/game/room/${roomData.room_code}`)
    }
  }

  const canCurrentUserSpin = () => {
    // For now, we'll assume the first player in the list is the current user
    // In a real app, you'd have user authentication to determine this
    const currentUser = roomData.room_players[0] // This should be determined by actual user session
    return currentUser?.player_number === roomData.current_player_turn
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex justify-between items-center">
        <Link href={`/game/room/${roomData.room_code}`}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Volver a Sala
          </Button>
        </Link>

        <div className="flex items-center gap-4">
          <Badge variant="outline">Sala: {roomData.room_code}</Badge>
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Turno {roomData.turn_count || 1}
          </Badge>

          <Badge variant={isConnected ? "default" : "destructive"}>
            {isConnected ? <Wifi className="h-3 w-3 mr-1" /> : <WifiOff className="h-3 w-3 mr-1" />}
            {isConnected ? "Conectado" : "Desconectado"}
          </Badge>

          <Dialog open={showHistory} onOpenChange={setShowHistory}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <History className="h-4 w-4 mr-2" />
                Historial ({gameHistory.length})
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Historial del Juego</DialogTitle>
                <DialogDescription>Preguntas respondidas durante esta partida</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                {gameHistory.length === 0 ? (
                  <p className="text-gray-500 text-center py-8">No hay historial aún</p>
                ) : (
                  gameHistory.map((entry) => (
                    <Card key={entry.id} className="border-l-4" style={{ borderLeftColor: entry.category_color }}>
                      <CardContent className="pt-4">
                        <div className="flex justify-between items-start mb-2">
                          <Badge variant="outline">Turno {entry.turn_number}</Badge>
                          <Badge variant="secondary">{entry.player_name}</Badge>
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.category_color }} />
                            <span className="font-medium text-sm">{entry.category_name}</span>
                          </div>
                          <p className="text-gray-700 text-sm">{entry.question}</p>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showExitDialog} onOpenChange={setShowExitDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Pause className="h-4 w-4 mr-2" />
                Salir
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>¿Terminar el juego?</DialogTitle>
                <DialogDescription>
                  ¿Estás seguro de que quieres terminar esta partida? Esta acción no se puede deshacer.
                </DialogDescription>
              </DialogHeader>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowExitDialog(false)}>
                  Cancelar
                </Button>
                <Button variant="destructive" onClick={endGame}>
                  Terminar Juego
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {notifications.length > 0 && (
        <div className="mb-4 space-y-2">
          {notifications.slice(-3).map((notification, index) => (
            <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-3 flex items-center gap-2">
              <Bell className="h-4 w-4 text-blue-600" />
              <span className="text-sm text-blue-800">{notification}</span>
            </div>
          ))}
        </div>
      )}

      <div className="max-w-4xl mx-auto space-y-8">
        {/* Players Status */}
        <div className="grid md:grid-cols-2 gap-4">
          {roomData.room_players.map((player) => (
            <Card
              key={player.id}
              className={`transition-all duration-300 ${
                player.player_number === roomData.current_player_turn ? "ring-2 ring-blue-500 bg-blue-50" : "bg-gray-50"
              }`}
            >
              <CardContent className="pt-4">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-3 h-3 rounded-full ${
                        player.player_number === roomData.current_player_turn
                          ? "bg-green-500 animate-pulse"
                          : "bg-gray-300"
                      }`}
                    />
                    <div>
                      <p className="font-semibold">{player.player_name}</p>
                      <p className="text-sm text-gray-600">Jugador {player.player_number}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1">
                      <Trophy className="h-4 w-4 text-yellow-500" />
                      <span className="font-bold">{getPlayerStats(player.player_number)}</span>
                    </div>
                    <p className="text-xs text-gray-500">preguntas</p>
                  </div>
                </div>
                {player.player_number === roomData.current_player_turn && (
                  <Badge className="mt-2 bg-blue-600">Es tu turno</Badge>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Current Turn Info */}
        <Card className="border-2 border-dashed border-blue-300 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-center flex items-center justify-center gap-2">
              <Users className="h-5 w-5" />
              Turno de {getCurrentPlayer()?.player_name}
            </CardTitle>
            <CardDescription className="text-center">
              {currentCard ? "Responde la pregunta y pasa el turno" : "Gira la ruleta para obtener una pregunta"}
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Game Wheel */}
        {!currentCard && (
          <div className="flex justify-center">
            <GameWheel
              onResult={handleWheelResult}
              disabled={isLoadingCard || !canCurrentUserSpin()}
              currentPlayer={getCurrentPlayer()?.player_name}
              canSpin={canCurrentUserSpin()}
            />
          </div>
        )}

        {/* Current Card */}
        {currentCard && selectedCategory && (
          <Card className="max-w-2xl mx-auto border-2 border-solid" style={{ borderColor: selectedCategory.color }}>
            <CardHeader>
              <div className="flex items-center justify-center gap-3 mb-4">
                <div className="w-6 h-6 rounded-full" style={{ backgroundColor: selectedCategory.color }} />
                <CardTitle>{selectedCategory.name}</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-center space-y-6">
                <div className="bg-white p-6 rounded-lg border-2 border-gray-200 shadow-sm">
                  <p className="text-lg text-gray-900 leading-relaxed font-medium">{currentCard.question}</p>
                </div>

                <div className="space-y-3">
                  <p className="text-sm text-gray-600">
                    <strong>{getCurrentPlayer()?.player_name}</strong>, responde la pregunta.
                  </p>
                  <p className="text-xs text-gray-500">
                    El turno cambiará automáticamente a <strong>{getOtherPlayer()?.player_name}</strong> en unos
                    segundos...
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Loading State */}
        {isLoadingCard && (
          <Card className="max-w-md mx-auto">
            <CardContent className="pt-6">
              <div className="text-center space-y-3">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="text-gray-600">Cargando pregunta...</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Game Stats */}
        {gameHistory.length > 0 && (
          <Card className="bg-gray-50">
            <CardHeader>
              <CardTitle className="text-center text-lg">Estadísticas del Juego</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold text-blue-600">{gameHistory.length}</p>
                  <p className="text-sm text-gray-600">Preguntas totales</p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-green-600">{roomData.turn_count || 1}</p>
                  <p className="text-sm text-gray-600">Turnos jugados</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
