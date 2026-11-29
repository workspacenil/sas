export type Position = 'BASE' | 'ALER' | 'PIVOT';
export type SlotKey = 'BASE' | 'ALER_1' | 'ALER_2' | 'PIVOT_1' | 'PIVOT_2' | 'SIXTH';
export type InjuryStatus = 'fit' | 'doubt' | 'injured' | 'out';

export interface LeagueSettings {
  id: number;
  league_name: string;
  season: string;
  initial_budget: number;
  max_changes_per_round: number;
  victory_bonus_pct: number;
  market_open: number;
  club_logo_url: string;
}

export interface User {
  id: number;
  username: string;
  display_name: string;
  team_name: string;
  role: 'admin' | 'user';
  avatar_url: string;
  budget_remaining: number;
  total_points: number;
  last_round_points: number;
  changes_used_this_round: number;
  squad_locked: number;
  captain_player_id: number | null;
  created_at: string;
}

export interface PlayerLastStats {
  player_id: number;
  fantasy_points: number;
  points: number;
  rebounds: number;
  assists: number;
  played: number;
}

export interface Player {
  id: number;
  name: string;
  surname: string;
  age: number;
  category: string;
  jersey_number: number;
  position: Position;
  height_cm: number;
  photo_url: string;
  price: number;
  previous_price: number;
  initial_price: number;
  status: InjuryStatus;
  injury_note: string;
  avg_points: number;
  total_points: number;
  games_played: number;
  active: number;
  last_stats?: PlayerLastStats | null;
}

export interface RosterItem extends Player {
  slot: SlotKey;
  player_id: number;
  bought_price: number;
}

export interface Round {
  id: number;
  round_number: number;
  title: string;
  match_date: string;
  match_time: string;
  match_location: string;
  sas_score: number | null;
  opponent_score: number | null;
  team_won: number;
  status: 'open' | 'live' | 'closed';
  closed_at: string | null;
}

export interface PlayerHistoryItem {
  round_id: number;
  round_number: number;
  title: string;
  match_date: string;
  sas_score: number | null;
  opponent_score: number | null;
  team_won: number;
  played: number;
  points: number;
  rebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  fouls_drawn: number;
  missed_shots: number;
  turnovers: number;
  fouls_committed: number;
  manual_valuation: number | null;
  base_valuation: number;
  fantasy_points: number;
  price_before: number;
  price_after: number;
}

export interface RoundStatRow {
  player_id: number;
  name: string;
  surname: string;
  jersey_number: number;
  position: Position;
  category: string;
  photo_url: string;
  price: number;
  status: InjuryStatus;
  played: number | null;
  points: number | null;
  rebounds: number | null;
  assists: number | null;
  steals: number | null;
  blocks: number | null;
  fouls_drawn: number | null;
  missed_shots: number | null;
  turnovers: number | null;
  fouls_committed: number | null;
  manual_valuation: number | null;
  base_valuation: number | null;
  fantasy_points: number | null;
  price_before: number | null;
  price_after: number | null;
}

export interface ManagerRanking {
  id: number;
  username: string;
  display_name: string;
  team_name: string;
  avatar_url: string;
  role: string;
  total_points: number;
  last_round_points: number;
  budget_remaining: number;
  squad_value: number;
  team_value: number;
  squad_count: number;
  captain_player_id: number | null;
}

export interface BootstrapResponse {
  settings: LeagueSettings;
  market_lock: { locked: boolean; reason: string };
  user: User | null;
  roster: RosterItem[];
  players: Player[];
  rounds: Round[];
}
