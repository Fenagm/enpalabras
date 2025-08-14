import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import GamePlay from "@/components/game-play"

interface PageProps {
  params: {
    code: string
  }
}

export default async function PlayPage({ params }: PageProps) {
  const supabase = createClient()

  // Verify room exists and is in playing state
  const { data: roomData, error } = await supabase
    .from("game_rooms")
    .select(`
      id,
      room_code,
      status,
      current_player_turn,
      room_players (
        id,
        player_name,
        player_number,
        is_admin
      )
    `)
    .eq("room_code", params.code.toUpperCase())
    .single()

  if (error || !roomData) {
    notFound()
  }

  if (roomData.status !== "playing") {
    notFound()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50">
      <GamePlay initialRoomData={roomData} />
    </div>
  )
}
