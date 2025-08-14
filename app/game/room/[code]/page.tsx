import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import GameRoom from "@/components/game-room"

interface PageProps {
  params: {
    code: string
  }
}

export default async function RoomPage({ params }: PageProps) {
  const supabase = createClient()

  // Verify room exists
  const { data: roomData, error } = await supabase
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
    .eq("room_code", params.code.toUpperCase())
    .single()

  if (error || !roomData) {
    notFound()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50">
      <GameRoom initialRoomData={roomData} />
    </div>
  )
}
