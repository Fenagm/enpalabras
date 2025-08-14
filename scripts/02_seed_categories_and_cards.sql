-- Insert the 5 game categories based on the image
INSERT INTO categories (name, description, color) VALUES
('Relaciones Mágicas', 'Para pensar los vínculos', '#4A90E2'),
('Mi Mundo', 'Para conversar sobre cómo perciben y piensan el mundo', '#F5A623'),
('Mar de Emociones', 'Para navegar en el mundo emocional', '#D0021B'),
('Caja de Sorpresas', 'Para descubrir curiosidades y un popurrí de temáticas', '#7ED321'),
('Misiones Especiales', 'Para descomprimir y ponerse en movimiento', '#9013FE')
ON CONFLICT DO NOTHING;

-- Insert sample cards for each category
WITH category_ids AS (
  SELECT id, name FROM categories
)
INSERT INTO cards (category_id, question) 
SELECT 
  c.id,
  CASE 
    WHEN c.name = 'Relaciones Mágicas' THEN unnest(ARRAY[
      '¿Qué es lo que más te gusta de las personas que te cuidan?',
      '¿Cómo le explicarías a un extraterrestre qué es el amor?',
      '¿Qué harías si pudieras hacer que tus jugadores hablaran, qué les preguntarías sobre vos?',
      'Si fueras un/a detective de emociones, ¿cómo descubrirías qué una persona está triste?',
      '¿Qué pistas buscarías?'
    ])
    WHEN c.name = 'Mi Mundo' THEN unnest(ARRAY[
      '¿Cómo le explicarías a un extraterrestre qué es el amor?',
      'Si pudieras crear una nueva regla para el mundo, ¿cuál sería?',
      '¿Qué tres cosas cambiarías del mundo para hacerlo mejor?',
      'Si fueras el/la alcalde/sa de tu ciudad, ¿qué sería lo primero que harías?',
      '¿Cómo crees que sería el mundo si los animales pudieran hablar?'
    ])
    WHEN c.name = 'Mar de Emociones' THEN unnest(ARRAY[
      'Si fueras un/a detective de emociones, ¿cómo descubrirías qué una persona está triste?',
      '¿Qué pistas buscarías?',
      '¿Cuál es tu forma favorita de demostrar cariño?',
      'Actúa como un/a jugador y los demás tienen que adivinar quién es',
      '¿Qué te hace sentir más valiente?'
    ])
    WHEN c.name = 'Caja de Sorpresas' THEN unnest(ARRAY[
      'Si pudieras hacer que tus jugadores hablaran, ¿qué les preguntarías sobre vos?',
      '¿Por qué?',
      '¿Cuál es el lugar más raro donde has encontrado algo perdido?',
      'Si fueras invisible por un día, ¿qué harías?',
      '¿Qué superpoder te gustaría tener y por qué?'
    ])
    WHEN c.name = 'Misiones Especiales' THEN unnest(ARRAY[
      'Actúa como un/a jugador y los demás tienen que adivinar quién es',
      'Haz una cara graciosa y mantén la por 10 segundos',
      'Imita el sonido de tu animal favorito',
      'Baila tu canción favorita por 30 segundos',
      'Cuenta un chiste que te haga reír'
    ])
  END
FROM category_ids c
ON CONFLICT DO NOTHING;
