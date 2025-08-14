"use client"

interface PlayerAvatarProps {
  name: string
  isActive?: boolean
  playerNumber: number
  questionsAnswered?: number
}

export default function PlayerAvatar({
  name,
  isActive = false,
  playerNumber,
  questionsAnswered = 0,
}: PlayerAvatarProps) {
  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2)
  }

  const getAvatarColor = (playerNumber: number) => {
    return playerNumber === 1 ? "bg-blue-500" : "bg-purple-500"
  }

  return (
    <div
      className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-300 ${
        isActive ? "bg-green-50 border-2 border-green-300" : "bg-gray-50"
      }`}
    >
      <div
        className={`relative w-12 h-12 rounded-full ${getAvatarColor(playerNumber)} flex items-center justify-center text-white font-bold`}
      >
        {getInitials(name)}
        {isActive && (
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full animate-pulse border-2 border-white" />
        )}
      </div>
      <div className="flex-1">
        <p className="font-semibold text-gray-900">{name}</p>
        <p className="text-sm text-gray-600">Jugador {playerNumber}</p>
        <div className="flex items-center gap-1 mt-1">
          <span className="text-xs text-gray-500">{questionsAnswered} preguntas</span>
        </div>
      </div>
      {isActive && <div className="text-green-600 font-semibold text-sm">Tu turno</div>}
    </div>
  )
}
