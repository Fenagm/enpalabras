"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { supabase } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { Users, Play, Clock, Copy, Check } from "lucide-react"

interface Player {
  id: string
  player_name: string
  player_number: number
  is_admin: boolean
  joined_at: string
}

interface RoomData {
  id: string
  room_code: string
  status: string
  current_player_turn: number
  created_at: string
  room_players: Player[]
}

interface GameRoomProps {
  initialRoomData: RoomData
}

export default function GameRoom({ initialRoomData }: GameRoomProps) {
  const [roomData, setRoomData] = useState<RoomData>(initialRoomData)
  const [copied, setCopied] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  useEffect(() => {
    // Subscribe to room changes
    const channel = supabase
      .channel(`room-${roomData.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "room_players",
          filter: `room_id=eq.${roomData.id}`,
        },
        () => {
          fetchRoomData()
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "game_rooms",
          filter: `id=eq.${roomData.id}`,
        },
        () => {
          fetchRoomData()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomData.id])

  const fetchRoomData = async () => {
    const { data, error } = await supabase
      .from("game_rooms")
      .select(`
        id,
        room_code,
        status,
        current_player_turn,
        created_at,
        room_players (
          id,
          player_name,
          player_number,
          is_admin,
          joined_at
        )
      `)
      .eq("id", roomData.id)
      .single()

    if (data && !error) {
      setRoomData(data)
    }
  }

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomData.room_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
      toast({
        title: "¡Copiado!",
        description: "Código copiado al portapapeles",
      })
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo copiar el código",
        variant: "destructive",
      })
    }
  }

  const startGame = async () => {
    if (roomData.room_players.length < 2) {
      toast({
        title: "Error",
        description: "Se necesitan 2 jugadores para comenzar",
        variant: "destructive",
      })
      return
    }

    const { error } = await supabase.from("game_rooms").update({ status: "playing" }).eq("id", roomData.id)

    if (error) {
      toast({
        title: "Error",
        description: "No se pudo iniciar el juego",
        variant: "destructive",
      })
    } else {
      toast({
        title: "¡Juego iniciado!",
        description: "El juego ha comenzado",
      })
    }
  }

  const getStatusBadge = () => {
    switch (roomData.status) {
      case "waiting":
        return (
          <Badge variant="secondary">
            <Clock className="h-3 w-3 mr-1" />
            Esperando
          </Badge>
        )
      case "playing":
        return (
          <Badge variant="default">
            <Play className="h-3 w-3 mr-1" />
            Jugando
          </Badge>
        )
      case "finished":
        return <Badge variant="outline">Terminado</Badge>
      default:
        return <Badge variant="secondary">Desconocido</Badge>
    }
  }

  const canStartGame = () => {
    return (
      roomData.status === "waiting" &&
      roomData.room_players.length === 2 &&
      roomData.room_players.some((p) => p.is_admin)
    )
  }

  const isAdmin = () => {
    return roomData.room_players.some((p) => p.is_admin)
  }

  if (roomData.status === "playing") {
    router.push(`/game/play/${roomData.room_code}`)
    return null
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="flex items-center gap-2">
                  Sala de Juego
                  {getStatusBadge()}
                </CardTitle>
                <CardDescription>Código de sala: {roomData.room_code}</CardDescription>
              </div>
              <Button onClick={copyRoomCode} variant="outline" size="sm">
                {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                {copied ? "¡Copiado!" : "Copiar"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Jugadores ({roomData.room_players.length}/2)
                </h3>
                <div className="space-y-2">
                  {roomData.room_players.map((player) => (
                    <div key={player.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div>
                        <span className="font-medium">{player.player_name}</span>
                        {player.is_admin && (
                          <Badge variant="outline" className="ml-2 text-xs">
                            Admin
                          </Badge>
                        )}
                      </div>
                      <Badge variant="secondary">Jugador {player.player_number}</Badge>
                    </div>
                  ))}

                  {roomData.room_players.length < 2 && (
                    <div className="p-3 bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 text-center">
                      <span className="text-gray-500">Esperando al segundo jugador...</span>
                    </div>
                  )}
                </div>
              </div>

              {roomData.status === "waiting" && (
                <div className="pt-4 border-t">
                  {roomData.room_players.length === 2 ? (
                    <div className="text-center space-y-3">
                      <p className="text-green-700 font-medium">¡Todos los jugadores están listos!</p>
                      {isAdmin() && (
                        <Button onClick={startGame} className="bg-green-600 hover:bg-green-700">
                          <Play className="h-4 w-4 mr-2" />
                          Iniciar Juego
                        </Button>
                      )}
                      {!isAdmin() && (
                        <p className="text-gray-600 text-sm">Esperando que el administrador inicie el juego...</p>
                      )}
                    </div>
                  ) : (
                    <div className="text-center">
                      <p className="text-gray-600">Comparte el código de sala con tu amigo para que se una</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
