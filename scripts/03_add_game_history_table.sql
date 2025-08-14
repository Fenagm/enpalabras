-- Create game_history table to sync game history between players
CREATE TABLE IF NOT EXISTS game_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  room_id UUID REFERENCES game_rooms(id) ON DELETE CASCADE,
  turn_number INTEGER NOT NULL,
  player_number INTEGER NOT NULL,
  player_name VARCHAR(50) NOT NULL,
  category_name VARCHAR(100) NOT NULL,
  category_color VARCHAR(7) NOT NULL,
  question TEXT NOT NULL,
  card_id UUID REFERENCES cards(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_game_history_room ON game_history(room_id);
CREATE INDEX IF NOT EXISTS idx_game_history_turn ON game_history(room_id, turn_number);

-- Add turn_count to game_rooms table
ALTER TABLE game_rooms ADD COLUMN IF NOT EXISTS turn_count INTEGER DEFAULT 1;
