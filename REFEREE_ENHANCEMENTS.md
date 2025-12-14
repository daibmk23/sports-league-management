# Referee Dashboard Enhancements

## Completed Features ✅

### 1. Today's Match Highlighting
- **Yellow Background**: All of today's matches have a yellow background (`bg-yellow-50`) with a yellow left border
- **TODAY Badge**: A yellow badge appears in the date column for today's matches
- **Visual Distinction**: Easy to spot which matches are happening today at a glance

### 2. Restricted Match Management
- **Manage Button**: Only enabled (green color) for today's matches
- **Past/Future Matches**: Show a disabled "View" button (grey) instead of "Manage"
- **Logic**: `canManage = isTodayMatch && status !== 'completed'`
- This ensures referees can only manage matches happening on the current system date

### 3. Full Squad Access for Substitutions
- **Backend Enhancement**: `get_match_details()` now returns ALL players from both teams
- **Player Information**: Each player includes:
  - `player_ID`
  - `user_name`
  - `position`
  - `jersey_number`
  - `team_name` (so you know which team they're on)
  - `is_injured` (to see if player is injured)
  - `is_suspended` (to see if player is suspended)
- **Substitution Support**: When recording events, the dropdown shows all squad members, not just the 11 starting players
- **Team Identification**: Each player's team name is shown in parentheses: `#7 - John Doe (Team A)`

### 4. System Date Integration
- Dashboard fetches the current system date from the admin API
- All date comparisons use the centralized system date
- No more hardcoded dates or client-side date issues

## Technical Implementation

### Backend Changes
File: `sports_league_be/api/models/referee_model.py`
- Lines 130-157: Added queries for `home_squad` and `away_squad`
- Combined all players into `all_players` array
- Response includes: `match`, `home_lineup`, `away_lineup`, `home_squad`, `away_squad`, `players`, `events`

### Frontend Changes
File: `sports_league_fe/src/app/dashboard/referee/page.tsx`
- Added `systemDate` state variable (line 56)
- `loadData()` fetches system date from admin API (lines 86-88)
- Added `isToday()` helper function (lines 116-125)
- Updated match filters to use `isToday()` (lines 127-129)
- Enhanced All Matches table rendering (lines 374-409):
  - Yellow highlight for today's matches
  - TODAY badge display
  - Conditional button enabling/disabling
  - Green "Manage" vs grey "View" buttons

## How to Use

1. **Navigate to All Matches**: Go to the referee dashboard and click "All Matches" tab
2. **Identify Today's Matches**: Look for the yellow-highlighted rows with "TODAY" badges
3. **Manage a Match**: Click the green "Manage" button on a today's match
4. **Record Events**: Click "Record Event" button
5. **Select Players**: The player dropdown now shows ALL players from both teams, including substitutes
6. **Make Substitutions**: You can select any player from either team's full squad

## Testing Checklist

- [ ] Login as referee
- [ ] Check that today's matches have yellow background
- [ ] Verify "TODAY" badge appears on current date matches
- [ ] Confirm Manage button is enabled only for today's matches
- [ ] Click Manage on a today's match
- [ ] Click Record Event
- [ ] Verify dropdown shows more than 11 players (full squads from both teams)
- [ ] Verify each player shows team name in parentheses
- [ ] Record a substitution using a bench player
- [ ] Finalize the match

## Notes

- The system uses a centralized date managed by the admin
- Only today's non-completed matches can be managed
- All squad players are available for event recording, supporting substitutions and other events
- Player status (injured/suspended) is included in the data for referee awareness
