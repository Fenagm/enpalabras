"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Plus, Edit, Trash2, Save } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface Category {
  id: string
  name: string
  description: string
  color: string
}

interface CardItem {
  id: string
  category_id: string
  question: string
}

export default function CategoriesManager() {
  const [categories, setCategories] = useState<Category[]>([])
  const [cards, setCards] = useState<CardItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>("")
  const [isAddingCard, setIsAddingCard] = useState(false)
  const [editingCard, setEditingCard] = useState<CardItem | null>(null)
  const [newQuestion, setNewQuestion] = useState("")
  const { toast } = useToast()

  useEffect(() => {
    fetchCategories()
    fetchCards()
  }, [])

  const fetchCategories = async () => {
    const { data, error } = await supabase.from("categories").select("*").order("name")

    if (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar las categorías",
        variant: "destructive",
      })
    } else {
      setCategories(data || [])
      if (data && data.length > 0 && !selectedCategory) {
        setSelectedCategory(data[0].id)
      }
    }
  }

  const fetchCards = async () => {
    const { data, error } = await supabase.from("cards").select("*").order("created_at")

    if (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar las cartas",
        variant: "destructive",
      })
    } else {
      setCards(data || [])
    }
  }

  const addCard = async () => {
    if (!newQuestion.trim() || !selectedCategory) return

    const { error } = await supabase.from("cards").insert([
      {
        category_id: selectedCategory,
        question: newQuestion.trim(),
      },
    ])

    if (error) {
      toast({
        title: "Error",
        description: "No se pudo agregar la carta",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Éxito",
        description: "Carta agregada correctamente",
      })
      setNewQuestion("")
      setIsAddingCard(false)
      fetchCards()
    }
  }

  const updateCard = async (cardId: string, question: string) => {
    const { error } = await supabase.from("cards").update({ question: question.trim() }).eq("id", cardId)

    if (error) {
      toast({
        title: "Error",
        description: "No se pudo actualizar la carta",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Éxito",
        description: "Carta actualizada correctamente",
      })
      setEditingCard(null)
      fetchCards()
    }
  }

  const deleteCard = async (cardId: string) => {
    const { error } = await supabase.from("cards").delete().eq("id", cardId)

    if (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar la carta",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Éxito",
        description: "Carta eliminada correctamente",
      })
      fetchCards()
    }
  }

  const getCategoryCards = (categoryId: string) => {
    return cards.filter((card) => card.category_id === categoryId)
  }

  const getCategoryName = (categoryId: string) => {
    const category = categories.find((cat) => cat.id === categoryId)
    return category?.name || ""
  }

  const getCategoryColor = (categoryId: string) => {
    const category = categories.find((cat) => cat.id === categoryId)
    return category?.color || "#6B7280"
  }

  return (
    <div className="space-y-6">
      <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
        <TabsList className="grid w-full grid-cols-5">
          {categories.map((category) => (
            <TabsTrigger key={category.id} value={category.id} className="text-xs">
              {category.name}
            </TabsTrigger>
          ))}
        </TabsList>

        {categories.map((category) => (
          <TabsContent key={category.id} value={category.id} className="space-y-4">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="text-lg font-semibold flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full" style={{ backgroundColor: category.color }} />
                  {category.name}
                </h3>
                <p className="text-gray-600 text-sm">{category.description}</p>
              </div>
              <Dialog open={isAddingCard} onOpenChange={setIsAddingCard}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Agregar Carta
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Agregar Nueva Carta</DialogTitle>
                    <DialogDescription>Agrega una nueva pregunta a la categoría "{category.name}"</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="question">Pregunta</Label>
                      <Textarea
                        id="question"
                        value={newQuestion}
                        onChange={(e) => setNewQuestion(e.target.value)}
                        placeholder="Escribe la pregunta aquí..."
                        rows={3}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsAddingCard(false)}>
                      Cancelar
                    </Button>
                    <Button onClick={addCard} disabled={!newQuestion.trim()}>
                      Agregar Carta
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {getCategoryCards(category.id).map((card) => (
                <Card key={card.id} className="relative">
                  <CardContent className="pt-4">
                    {editingCard?.id === card.id ? (
                      <div className="space-y-3">
                        <Textarea
                          value={editingCard.question}
                          onChange={(e) => setEditingCard({ ...editingCard, question: e.target.value })}
                          rows={3}
                        />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={() => updateCard(card.id, editingCard.question)}>
                            <Save className="h-4 w-4 mr-1" />
                            Guardar
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingCard(null)}>
                            Cancelar
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex justify-between items-start">
                        <p className="text-gray-900 flex-1 pr-4">{card.question}</p>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline" onClick={() => setEditingCard(card)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => deleteCard(card.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}

              {getCategoryCards(category.id).length === 0 && (
                <Card className="border-dashed">
                  <CardContent className="pt-8 pb-8 text-center">
                    <p className="text-gray-500">No hay cartas en esta categoría</p>
                    <p className="text-sm text-gray-400 mt-1">Haz clic en "Agregar Carta" para comenzar</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  )
}
