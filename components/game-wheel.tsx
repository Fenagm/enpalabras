"use client"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { RotateCcw } from "lucide-react"

interface Category {
  id: string
  name: string
  color: string
  shortName: string
}

const categories: Category[] = [
  { id: "1", name: "Relaciones Mágicas", color: "#4A90E2", shortName: "RELACIONES MÁGICAS" },
  { id: "2", name: "Mi Mundo", color: "#F5A623", shortName: "MI MUNDO" },
  { id: "3", name: "Mar de Emociones", color: "#D0021B", shortName: "MAR DE EMOCIONES" },
  { id: "4", name: "Caja de Sorpresas", color: "#7ED321", shortName: "CAJA DE SORPRESAS" },
  { id: "5", name: "Misiones Especiales", color: "#9013FE", shortName: "MISIONES ESPECIALES" },
]

interface GameWheelProps {
  onResult?: (category: Category) => void
  disabled?: boolean
  currentPlayer?: string
  canSpin?: boolean // Add canSpin prop
}

export default function GameWheel({ onResult, disabled = false, currentPlayer, canSpin = true }: GameWheelProps) {
  const [isSpinning, setIsSpinning] = useState(false)
  const [result, setResult] = useState<Category | null>(null)
  const [rotation, setRotation] = useState(0)
  const wheelRef = useRef<HTMLDivElement>(null)

  const spinWheel = () => {
    if (isSpinning || disabled || !canSpin) return

    setIsSpinning(true)
    setResult(null)

    // Generate random rotation (multiple full rotations + random angle)
    const minSpins = 3
    const maxSpins = 6
    const spins = Math.random() * (maxSpins - minSpins) + minSpins
    const finalAngle = Math.random() * 360
    const totalRotation = rotation + spins * 360 + finalAngle

    setRotation(totalRotation)

    // Calculate which category was selected
    // Each category takes up 72 degrees (360/5)
    const normalizedAngle = (360 - (totalRotation % 360)) % 360
    const categoryIndex = Math.floor(normalizedAngle / 72)
    const selectedCategory = categories[categoryIndex]

    // Wait for animation to complete
    setTimeout(() => {
      setIsSpinning(false)
      setResult(selectedCategory)
      onResult?.(selectedCategory)
    }, 3000)
  }

  const resetWheel = () => {
    setRotation(0)
    setResult(null)
  }

  return (
    <div className="flex flex-col items-center space-y-6">
      <div className="relative">
        {/* Wheel Container */}
        <div className="relative w-80 h-80">
          {/* Pointer */}
          <div className="absolute top-0 left-1/2 transform -translate-x-1/2 -translate-y-2 z-10">
            <div className="w-0 h-0 border-l-4 border-r-4 border-b-8 border-l-transparent border-r-transparent border-b-gray-800"></div>
          </div>

          {/* Wheel */}
          <div
            ref={wheelRef}
            className="w-full h-full rounded-full border-8 border-gray-800 relative overflow-hidden transition-transform duration-3000 ease-out"
            style={{
              transform: `rotate(${rotation}deg)`,
              transitionTimingFunction: isSpinning ? "cubic-bezier(0.23, 1, 0.32, 1)" : "ease-out",
            }}
          >
            {/* SVG Wheel Sections */}
            <svg className="w-full h-full" viewBox="0 0 200 200">
              {categories.map((category, index) => {
                const angle = (360 / categories.length) * index
                const nextAngle = (360 / categories.length) * (index + 1)

                // Calculate path for each section
                const startAngleRad = (angle * Math.PI) / 180
                const endAngleRad = (nextAngle * Math.PI) / 180

                const x1 = 100 + 90 * Math.cos(startAngleRad)
                const y1 = 100 + 90 * Math.sin(startAngleRad)
                const x2 = 100 + 90 * Math.cos(endAngleRad)
                const y2 = 100 + 90 * Math.sin(endAngleRad)

                const largeArcFlag = nextAngle - angle > 180 ? 1 : 0

                const pathData = [`M 100 100`, `L ${x1} ${y1}`, `A 90 90 0 ${largeArcFlag} 1 ${x2} ${y2}`, `Z`].join(
                  " ",
                )

                // Calculate text position
                const textAngle = (angle + nextAngle) / 2
                const textAngleRad = (textAngle * Math.PI) / 180
                const textX = 100 + 60 * Math.cos(textAngleRad)
                const textY = 100 + 60 * Math.sin(textAngleRad)

                return (
                  <g key={category.id}>
                    <path d={pathData} fill={category.color} stroke="#ffffff" strokeWidth="2" />
                    <text
                      x={textX}
                      y={textY}
                      fill="white"
                      fontSize="8"
                      fontWeight="bold"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${textAngle}, ${textX}, ${textY})`}
                    >
                      <tspan x={textX} dy="-4">
                        {category.shortName.split(" ")[0]}
                      </tspan>
                      <tspan x={textX} dy="8">
                        {category.shortName.split(" ").slice(1).join(" ")}
                      </tspan>
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center space-y-4">
        {currentPlayer && (
          <Badge variant="outline" className="text-sm">
            Turno de: {currentPlayer}
          </Badge>
        )}

        {!canSpin && (
          <Badge variant="secondary" className="text-sm bg-gray-100 text-gray-600">
            Espera tu turno
          </Badge>
        )}

        <div className="flex gap-3">
          <Button
            onClick={spinWheel}
            disabled={isSpinning || disabled || !canSpin}
            size="lg"
            className={`px-8 py-3 ${
              canSpin
                ? "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700 text-white"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
          >
            {isSpinning ? "Girando..." : canSpin ? "¡Girar Ruleta!" : "No es tu turno"}
          </Button>

          {!isSpinning && rotation > 0 && canSpin && (
            <Button onClick={resetWheel} variant="outline" size="lg">
              <RotateCcw className="h-4 w-4 mr-2" />
              Reiniciar
            </Button>
          )}
        </div>
      </div>

      {/* Result Display */}
      {result && !isSpinning && (
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="text-center space-y-3">
              <div className="w-8 h-8 rounded-full mx-auto" style={{ backgroundColor: result.color }} />
              <h3 className="text-xl font-bold text-gray-900">{result.name}</h3>
              <p className="text-gray-600">¡Es hora de una pregunta de esta categoría!</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Category Legend */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2 w-full max-w-2xl">
        {categories.map((category) => (
          <div key={category.id} className="flex items-center space-x-2 text-xs">
            <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: category.color }} />
            <span className="text-gray-700 truncate">{category.name}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
