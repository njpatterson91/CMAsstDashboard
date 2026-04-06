# TODO 06 — Complete React Query Migration

## Status: COMPLETE
**Completed:** 2026-02-21

**Priority:** HIGH (eliminates 60% of boilerplate)  
**Estimated effort:** 2-3 hours

## Current State

- React Query hooks exist for: Youth, Writeups, Notes, Visitations, Staff
- ~20 pages still use direct `apiClient` + `useState`/`useEffect` pattern
- Some pages ignore existing hooks entirely

## Tasks — New Query Hooks Needed

- [x] Create `hooks/queries/useRoomAssignments.ts`
- [x] Create `hooks/queries/useSIRs.ts`
- [x] Create `hooks/queries/useApprovedVisitors.ts`

## Tasks — New Mutation Hooks Needed

- [x] Create `hooks/mutations/useStaffMutations.ts`
- [x] Create `hooks/mutations/useVisitationMutations.ts`
- [x] Create `hooks/mutations/useSIRMutations.ts`
- [x] Create `hooks/mutations/useRoomAssignmentMutations.ts`
- [x] Create `hooks/mutations/useApprovedVisitorMutations.ts`

## Tasks — Migrate Pages

- [x] Migrate `StaffManagement.tsx` to React Query
- [x] Migrate `JSWManagement.tsx` to React Query
- [x] Migrate `ContractorManagement.tsx` to React Query
- [x] Migrate `Notes.tsx` to React Query
- [x] Migrate `Visitations.tsx` to React Query
- [x] Migrate `SIRs.tsx` to React Query
- [x] Migrate `DormAssignments.tsx` to React Query
- [x] Migrate `ApprovedVisitors.tsx` to React Query
- [x] Migrate `WriteupQueue.tsx` to React Query
- [x] Migrate `YouthProfile.tsx` to React Query

**Lines saved:** ~800-1,000
