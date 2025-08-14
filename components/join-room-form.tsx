"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { supabase } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { Loader2 } from "lucide-react"

export default function JoinRoomForm() {
  const [playerName, setPlayerName] = useState("")
  const [roomCode, setRoomCode] = useState("")
  const [isJoining, setIsJoining] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const joinRoom = async () => {
    if (!playerName.trim() || !roomCode.trim()) {
      toast({
        title: "Error",
        description: "Por favor completa todos los campos",
        variant: "destructive",
      })
      return
    }

    setIsJoining(true)

    try {
      // Check if room exists and has space
      const { data: roomData, error: roomError } = await supabase
        .from("game_rooms")
        .select(`
          id,
          status,
          room_players (
            player_number
          )
        `)
        .eq("room_code", roomCode.toUpperCase())
        .single()

      if (roomError || !roomData) {
        throw new Error("Sala no encontrada")
      }

      if (roomData.status !== "waiting") {
        throw new Error("La sala ya está en juego o ha terminado")
      }

      if (roomData.room_players.length >= 2) {
        throw new Error("La sala está llena")
      }

      // Determine player number
      const existingPlayerNumbers = roomData.room_players.map((p) => p.player_number)
      const playerNumber = existingPlayerNumbers.includes(1) ? 2 : 1

      // Add player to room
      const { error: playerError } = await supabase.from("room_players").insert([
        {
          room_id: roomData.id,
          player_name: playerName.trim(),
          player_number: playerNumber,
          is_admin: false,
        },
      ])

      if (playerError) {
        throw playerError
      }

      toast({
        title: "¡Unido a la sala!",
        description: `Te has unido como Jugador ${playerNumber}`,
      })

      router.push(`/game/room/${roomCode.toUpperCase()}`)
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "No se pudo unir a la sala",
        variant: "destructive",
      })
    } finally {
      setIsJoining(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="joinPlayerName">Tu Nombre</Label>
        <Input
          id="joinPlayerName"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          placeholder="Ingresa tu nombre"
          maxLength={50}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="joinRoomCode">Código de Sala</Label>
        <Input
          id="joinRoomCode"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          placeholder="Ej: ABC123"
          maxLength={6}
          className="uppercase tracking-wider text-center text-lg font-mono"
        />
      </div>

      <Button
        onClick={joinRoom}
        disabled={isJoining || !playerName.trim() || !roomCode.trim()}
        className="w-full bg-blue-600 hover:bg-blue-700"
      >
        {isJoining ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Uniéndose...
          </>
        ) : (
          "Unirse a Sala"
        )}
      </Button>
    </div>
  )
}
