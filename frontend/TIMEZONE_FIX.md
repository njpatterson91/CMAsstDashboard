# Timezone Fix Documentation

## Problem
The backend stores all datetime fields in UTC (SQLite's default). When FastAPI serializes these to JSON, they're returned as ISO strings like `"2026-02-19T15:30:00"` without timezone indicators.

When JavaScript's `new Date()` parses these strings, it treats them as **local time** instead of UTC, causing a 5-hour offset for Eastern Time users (UTC-5).

## Solution
Created `frontend/src/utils/dateUtils.ts` with timezone-aware parsing and formatting functions:

### Functions Available

```typescript
import { formatDate, formatDateTime, formatDateCustom, formatTime, parseApiDate } from '../utils/dateUtils';

// Format a date only (e.g., "2/19/2026")
formatDate(dateString)

// Format date and time (e.g., "2/19/2026, 3:30:00 PM")
formatDateTime(dateString)

// Format with custom options
formatDateCustom(dateString, { weekday: 'long', year: 'numeric', month: 'short', day: 'numeric' })

// Format time only (e.g., "3:30 PM")
formatTime(dateString)

// Parse API date string to Date object (for custom formatting)
parseApiDate(dateString)
```

### How It Works
1. When parsing API dates, the utility checks if timezone info is present
2. If missing (which is typical from our backend), it appends 'Z' to mark it as UTC
3. JavaScript then correctly converts UTC to local timezone for display
4. For date-only fields (YYYY-MM-DD), treats them as local dates at midnight

### Usage Examples

**Before (incorrect timezone):**
```typescript
{new Date(assignment.assignment_date).toLocaleDateString()}
{new Date(note.date_created).toLocaleString()}
```

**After (correct timezone):**
```typescript
{formatDate(assignment.assignment_date)}
{formatDateTime(note.date_created)}
```

## Files Fixed
- ✅ `YouthProfile.tsx` - Room History, Profile Notes, Writeups, SIRs, Visitations

## Files That Still Need Fixing
To fully resolve timezone issues across the project, apply these utilities to:

- `WriteupQueue.tsx` - incident dates
- `Writeups.tsx` - incident dates, hearing dates, created dates
- `YouthTracking.tsx` - all date displays
- `Visitations.tsx` - visit dates
- `Notes.tsx` - note timestamps
- `WriteupAnalytics.tsx` - date groupings
- `components/writeups/WriteupTable.tsx` - incident dates
- `components/youth/YouthTable.tsx` - DOB, arrival dates

## Backend Consideration (Future)
While frontend fixes solve the display issue, for a more robust solution consider:
1. Configuring FastAPI to include timezone info in JSON responses
2. Using Pydantic's `json_encoders` to add 'Z' suffix to datetime fields
3. Setting SQLAlchemy to use timezone-aware datetime columns

This would prevent the issue at the source rather than patching it in the frontend.
