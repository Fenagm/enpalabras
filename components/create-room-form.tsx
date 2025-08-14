"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent } from "@/components/ui/card"
import { supabase } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useToast } from "@/hooks/use-toast"
import { Loader2, Copy, Check } from "lucide-react"

export default function CreateRoomForm() {
  const [playerName, setPlayerName] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [roomCode, setRoomCode] = useState("")
  const [roomCreated, setRoomCreated] = useState(false)
  const [copied, setCopied] = useState(false)
  const router = useRouter()
  const { toast } = useToast()

  const generateRoomCode = () => {
    return Math.random().toString(36).substring(2, 8).toUpperCase()
  }

  const createRoom = async () => {
    if (!playerName.trim()) {
      toast({
        title: "Error",
        description: "Por favor ingresa tu nombre",
        variant: "destructive",
      })
      return
    }

    setIsCreating(true)
    const code = generateRoomCode()

    try {
      // Create the room
      const { data: roomData, error: roomError } = await supabase
        .from("game_rooms")
        .insert([
          {
            room_code: code,
            status: "waiting",
            current_player_turn: 1,
          },
        ])
        .select()
        .single()

      if (roomError) {
        throw roomError
      }

      // Add the creator as player 1
      const { error: playerError } = await supabase.from("room_players").insert([
        {
          room_id: roomData.id,
          player_name: playerName.trim(),
          player_number: 1,
          is_admin: true,
        },
      ])

      if (playerError) {
        throw playerError
      }

      setRoomCode(code)
      setRoomCreated(true)

      toast({
        title: "¡Sala creada!",
        description: `Código de sala: ${code}`,
      })
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "No se pudo crear la sala",
        variant: "destructive",
      })
    } finally {
      setIsCreating(false)
    }
  }

  const copyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomCode)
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

  const enterRoom = () => {
    router.push(`/game/room/${roomCode}`)
  }

  if (roomCreated) {
    return (
      <div className="space-y-6">
        <Card className="bg-green-50 border-green-200">
          <CardContent className="pt-6">
            <div className="text-center space-y-4">
              <div>
                <h3 className="text-lg font-semibold text-green-800 mb-2">¡Sala Creada!</h3>
                <p className="text-green-700 text-sm">Comparte este código con tu amigo:</p>
              </div>

              <div className="bg-white p-4 rounded-lg border-2 border-green-300">
                <div className="text-3xl font-bold text-green-800 tracking-wider">{roomCode}</div>
              </div>

              <div className="flex gap-2 justify-center">
                <Button onClick={copyRoomCode} variant="outline" size="sm">
                  {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                  {copied ? "¡Copiado!" : "Copiar Código"}
                </Button>
                <Button onClick={enterRoom} className="bg-green-600 hover:bg-green-700">
                  Entrar a la Sala
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="playerName">Tu Nombre</Label>
        <Input
          id="playerName"
          value={playerName}
          onChange={(e) => setPlayerName(e.target.value)}
          placeholder="Ingresa tu nombre"
          maxLength={50}
        />
      </div>

      <Button
        onClick={createRoom}
        disabled={isCreating || !playerName.trim()}
        className="w-full bg-green-600 hover:bg-green-700"
      >
        {isCreating ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Creando Sala...
          </>
        ) : (
          "Crear Sala"
        )}
      </Button>
    </div>
  )
}
