import { createClient, isSupabaseConfigured } from "@/lib/supabase/server"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { Settings, Play } from "lucide-react"

export default async function Home() {
  if (!isSupabaseConfigured) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-bold text-gray-900">Juego de Cartas</CardTitle>
            <CardDescription>Conecta Supabase para comenzar</CardDescription>
          </CardHeader>
        </Card>
      </div>
    )
  }

  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Juego de Cartas en Línea</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Un juego interactivo para dos jugadores con ruleta de categorías y preguntas divertidas
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Play className="h-6 w-6 text-green-600" />
                Jugar
              </CardTitle>
              <CardDescription>Únete a una partida o crea una nueva sala para jugar con un amigo</CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/game">
                <Button className="w-full bg-green-600 hover:bg-green-700">Comenzar Juego</Button>
              </Link>
            </CardContent>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-6 w-6 text-blue-600" />
                Administración
              </CardTitle>
              <CardDescription>Gestiona las cartas y categorías del juego</CardDescription>
            </CardHeader>
            <CardContent>
              {user ? (
                <Link href="/admin">
                  <Button className="w-full bg-blue-600 hover:bg-blue-700">Panel de Admin</Button>
                </Link>
              ) : (
                <Link href="/auth/login">
                  <Button variant="outline" className="w-full bg-transparent">
                    Iniciar Sesión
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="mt-16 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-8">Categorías del Juego</h2>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 max-w-4xl mx-auto">
            <div className="bg-blue-500 text-white p-4 rounded-lg">
              <h3 className="font-semibold text-sm">Relaciones Mágicas</h3>
            </div>
            <div className="bg-orange-500 text-white p-4 rounded-lg">
              <h3 className="font-semibold text-sm">Mi Mundo</h3>
            </div>
            <div className="bg-red-500 text-white p-4 rounded-lg">
              <h3 className="font-semibold text-sm">Mar de Emociones</h3>
            </div>
            <div className="bg-green-500 text-white p-4 rounded-lg">
              <h3 className="font-semibold text-sm">Caja de Sorpresas</h3>
            </div>
            <div className="bg-purple-500 text-white p-4 rounded-lg">
              <h3 className="font-semibold text-sm">Misiones Especiales</h3>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
