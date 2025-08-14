import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import CreateRoomForm from "@/components/create-room-form"
import JoinRoomForm from "@/components/join-room-form"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function GamePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Link href="/">
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Volver al Inicio
            </Button>
          </Link>
        </div>

        <div className="max-w-2xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Juego de Cartas</h1>
            <p className="text-gray-600">Crea una nueva sala o únete a una existente para comenzar a jugar</p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Configurar Partida</CardTitle>
              <CardDescription>Elige si quieres crear una nueva sala o unirte a una existente</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="create" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="create">Crear Sala</TabsTrigger>
                  <TabsTrigger value="join">Unirse a Sala</TabsTrigger>
                </TabsList>

                <TabsContent value="create" className="space-y-4">
                  <div className="text-center py-4">
                    <h3 className="text-lg font-semibold mb-2">Crear Nueva Sala</h3>
                    <p className="text-gray-600 text-sm mb-6">Crea una sala y comparte el código con tu amigo</p>
                  </div>
                  <CreateRoomForm />
                </TabsContent>

                <TabsContent value="join" className="space-y-4">
                  <div className="text-center py-4">
                    <h3 className="text-lg font-semibold mb-2">Unirse a Sala</h3>
                    <p className="text-gray-600 text-sm mb-6">Ingresa el código de la sala para unirte</p>
                  </div>
                  <JoinRoomForm />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
