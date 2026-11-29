export const SLOTS = ['BASE', 'ALER_1', 'ALER_2', 'PIVOT_1', 'PIVOT_2', 'SIXTH'];

export const SLOT_POSITION_MAP = {
  BASE: 'BASE',
  ALER_1: 'ALER',
  ALER_2: 'ALER',
  PIVOT_1: 'PIVOT',
  PIVOT_2: 'PIVOT',
  SIXTH: 'ANY',
};

export function computeBaseValuation(stats) {
  if (!stats.played) return 0;
  if (stats.manual_valuation !== null && stats.manual_valuation !== undefined && stats.manual_valuation !== '') {
    return Number(stats.manual_valuation);
  }
  const positive =
    Number(stats.points || 0) +
    Number(stats.rebounds || 0) +
    Number(stats.assists || 0) +
    Number(stats.steals || 0) +
    Number(stats.blocks || 0) +
    Number(stats.fouls_drawn || 0);
  const negative =
    Number(stats.missed_shots || 0) +
    Number(stats.turnovers || 0) +
    Number(stats.fouls_committed || 0);
  return positive - negative;
}

export function computeFantasyPoints(baseValuation, played, teamWon, victoryBonusPct = 20) {
  if (!played) return 0;
  let pts = Number(baseValuation || 0);
  if (teamWon && pts > 0) {
    pts = pts * (1 + Number(victoryBonusPct) / 100);
  }
  return Math.round(pts * 10) / 10;
}

export function computeBrokerNewPrice(currentPrice, fantasyPoints, played) {
  if (!played) return currentPrice;
  const expectedValuation = currentPrice / 25000;
  const diff = fantasyPoints - expectedValuation;
  const pct = Math.max(-0.15, Math.min(0.15, diff * 0.018));
  const raw = currentPrice * (1 + pct);
  const rounded = Math.round(raw / 1000) * 1000;
  return Math.max(75000, Math.min(900000, rounded));
}

export function canSlotAcceptPosition(slot, position) {
  const req = SLOT_POSITION_MAP[slot];
  if (!req) return false;
  if (req === 'ANY') return true;
  return req === position;
}

export function findAutofillPicks(emptySlots, candidatePlayers, budget) {
  // Put specific positional slots before SIXTH so we don't accidentally consume a needed Base/Pivot
  const ordered = [...emptySlots].sort((a, b) => (a === 'SIXTH' ? 1 : b === 'SIXTH' ? -1 : 0));
  const pool = [...candidatePlayers].sort(() => Math.random() - 0.5);

  function solve(idx, remainingBudget, usedIds) {
    if (idx >= ordered.length) return [];
    const slot = ordered[idx];
    const fits = pool.filter((p) => !usedIds.has(p.id) && canSlotAcceptPosition(slot, p.position) && p.price <= remainingBudget);
    // Try affordable options (randomized first, fallback cheapest-first if tight)
    for (const p of fits) {
      usedIds.add(p.id);
      const rest = solve(idx + 1, remainingBudget - p.price, usedIds);
      if (rest !== null) {
        return [{ slot, player: p }, ...rest];
      }
      usedIds.delete(p.id);
    }
    return null;
  }

  return solve(0, budget, new Set());
}
