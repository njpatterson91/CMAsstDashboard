# TODO 02 — Consolidate & Complete TypeScript Types

## Status: COMPLETE
**Completed:** 2026-02-21

**Priority:** HIGH (foundation for all other refactors)  
**Estimated effort:** 30 minutes

## Problems

1. Types defined in 4+ locations: `types/index.ts`, hook files, individual pages, `pdfGenerator.ts`
2. `api.ts` has 20+ methods with `data: any` parameter
3. ~126 `any` usages across codebase
4. Type mismatches between hook types and page types (e.g., `note_type` vs `category`)

## Tasks

- [x] Consolidate all interfaces into `types/index.ts` — single source of truth
- [x] Add missing types: `Note`, `Contractor`, `ApprovedVisitor`, `PointTotal`, `PhaseEntry`, `AuditEntry`
- [x] Add API request/response types (e.g., `CreateYouthData`, `UpdateWriteupData`)
- [x] Type all `api.ts` methods — replace `any` with proper types
- [x] Remove duplicate interfaces from hooks, pages, and utils
- [x] Fix type mismatches between hooks and pages

**Lines saved:** ~100 (net, after adding proper types)
