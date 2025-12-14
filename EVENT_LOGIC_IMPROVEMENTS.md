# Event Management Logic Improvements

## ✅ Implemented Features

### 1. Minute Range Validation (0-90)
**Implementation**: Frontend validation in `handleAddEvent()`
- Events must be between minute 0 and 90
- Input field shows "Minute (0-90)" label
- HTML input has `min="0"` and `max="90"` attributes
- Error message: "Event minute must be between 0 and 90"

### 2. Chronological Order Enforcement
**Implementation**: Events must be added in order
- System checks last event's minute before adding new event
- New event minute must be >= last event minute
- Error message: "Events must be in chronological order. Last event was at minute X"
- Prevents backdating events

### 3. Delete Only Last Event
**Implementation**: Pending events can only be deleted from the end
- Only the last pending event shows an enabled "Remove" button
- Earlier events show disabled "Locked" button with tooltip
- Maintains chronological integrity
- Ensures events are removed in reverse order

### 4. Active Player Tracking
**New Function**: `getActivePlayers()`

**Logic**:
1. **Initial State**: All lineup players are active
2. **Substitution Out**: Player becomes inactive, cannot create events
3. **Substitution In**: Player becomes active, can create events
4. **Red Card**: Player becomes inactive immediately
5. **Injury**: Player becomes inactive immediately

**Validation**:
- Event creation checks if player is in `activePlayerIds` set
- Error message: "This player is not currently active in the match"

### 5. Card Limit Enforcement
**New Function**: `getPlayerCards(playerId)`

**Rules**:
- Maximum 1 yellow card per player per match
- Maximum 1 red card per player per match
- Validation runs before adding yellow/red card events

**Error Messages**:
- "Player already has a yellow card in this match"
- "Player already has a red card in this match"

### 6. Red Card & Injury Consequences
**Implementation**: Integrated with active player tracking
- Red-carded players removed from `activePlayerIds`
- Injured players removed from `activePlayerIds`
- Both added to `inactivePlayers` set
- Cannot create any future events

### 7. Prominent Finalize Button
**New UI**: Large green card at top of match control

**Features**:
- Only appears when `pendingEvents.length > 0`
- Green background (bg-green-50, border-green-500)
- Large button with CheckCircle icon
- Shows count: "X pending event(s) will be saved"
- Size: `px-8 py-6 text-lg` (much larger than before)

**Location**: Top of match control section, above match info card

## Technical Implementation

### Frontend Changes
**File**: `sports_league_fe/src/app/dashboard/referee/page.tsx`

**New Helper Functions**:
```typescript
getActivePlayers(): { activePlayerIds: Set<string>, inactivePlayers: Set<string> }
// Tracks which players can currently create events based on:
// - Initial lineup
// - Substitutions (in/out)
// - Red cards
// - Injuries

getPlayerCards(playerId: string): { yellowCards: number, redCards: number }
// Counts cards for a specific player in current match
```

**Enhanced Validation in `handleAddEvent()`**:
1. Minute range check (0-90)
2. Chronological order check
3. Active player check
4. Card limit check
5. Substitution player availability check

**UI Changes**:
- Finalize button moved to prominent green card at top
- Pending events table shows "Locked" button for non-last events
- Minute input updated to show (0-90) range

### Backend Changes
**File**: `sports_league_be/api/models/referee_model.py`

**Enhanced `get_match_details()`**:
- Added `in_lineup` field to player data
- Uses LEFT JOIN with `match_lineup` table
- Returns 1 if player in lineup, 0 otherwise
- Frontend uses this to initialize active player tracking

**SQL Query Update**:
```sql
SELECT p.player_ID, u.user_name, p.position, p.jersey_number,
       t.name as team_name, p.is_injured, p.is_suspended,
       IF(ml.player_ID IS NOT NULL, 1, 0) as in_lineup
FROM player p
LEFT JOIN match_lineup ml ON ml.player_ID = p.player_ID AND ml.match_ID = %s
```

## User Flow

### Adding Events
1. Click "Record Event" button
2. Select event type
3. Select player (only active players shown)
4. Enter minute (0-90, must be >= last event minute)
5. Add description (optional)
6. Click "Add Event" → Event added to pending list

### Substitution Flow
1. Select "Substitution" event type
2. Select "Player Out" (must be active)
3. Select "Player In" from same team (only non-active shown)
4. Player Out immediately becomes inactive
5. Player In immediately becomes active

### Finalizing Match
1. Add all events chronologically
2. Review pending events list
3. Delete last event if needed (using Remove button)
4. When ready, click large green "Finalize Match" button at top
5. All pending events saved to database
6. Match score calculated from goals
7. Points awarded (3 for win, 1 for draw, 0 for loss)

## Validation Error Messages

| Error | Message |
|-------|---------|
| Minute out of range | "Event minute must be between 0 and 90" |
| Out of order | "Events must be in chronological order. Last event was at minute X" |
| Inactive player | "This player is not currently active in the match" |
| Duplicate yellow | "Player already has a yellow card in this match" |
| Duplicate red | "Player already has a red card in this match" |
| Sub player active | "The substitute player is already active in the match" |
| Sub player inactive | "This player has already been substituted out or is inactive" |

## Testing Checklist

- [ ] Add event with minute < 0 → Should show error
- [ ] Add event with minute > 90 → Should show error
- [ ] Add event minute 30, then minute 20 → Should show error
- [ ] Add event minute 30, then minute 35 → Should succeed
- [ ] Try to delete middle event in pending list → Button disabled
- [ ] Delete last pending event → Should succeed
- [ ] Add substitution, try to create event with substituted-out player → Should show error
- [ ] Add substitution, create event with substituted-in player → Should succeed
- [ ] Give player yellow card twice → Second should show error
- [ ] Give player red card, try to create event with that player → Should show error
- [ ] Record injury, try to create event with injured player → Should show error
- [ ] Finalize match button visible when pending events exist
- [ ] Finalize match saves all events and calculates score correctly

## Notes

- All validation happens client-side before adding to pending list
- Backend validation still needed as secondary check
- Player state changes (sub in/out, red card, injury) take effect immediately in pending events
- Chronological order enforced strictly - no backdating allowed
- Only lineup players can create events initially
- Substitutes become eligible only after being subbed in
