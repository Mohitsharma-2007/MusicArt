import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://vlkhwmzpiarariqixwqb.supabase.co';
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZsa2h3bXpwaWFyYXJpcWl4d3FiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU2MDA0NDEsImV4cCI6MjEwMTE3NjQ0MX0.-6iZv1ZuZiRh37xAuIp_Pcc_J936hMPCBhgOYVjNWTQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface SongRecord {
  id?: string;
  title: string;
  artist: string;
  album?: string;
  cover_url?: string;
  youtube_url?: string;
  youtube_id?: string;
  audio_url?: string;
  mood: string;
  thoughts?: string;
  ai_art_description?: string;
  genre?: string;
  duration_seconds?: number;
  synced_lyrics?: Array<{ time: number; text: string }>;
  created_at?: string;
}
