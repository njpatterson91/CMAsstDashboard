# Frontend Refactor Plan

## Current State Management Analysis

### What We Currently Use
1. **React Context API** (minimal usage)
   - `ThemeContext` - Theme mode (light/dark)
   - `AuthContext` - User authentication state
   
2. **Local Component State** (heavy usage)
   - Every component uses `useState` extensively
   - Each component manages:
     - Loading states
     - Error states
     - Success messages
     - Form data
     - Fetched data (youth, staff, writeups, etc.)
   
3. **Direct API Calls**
   - `apiClient` service with Axios
   - No caching layer
   - No request deduplication
   - No optimistic updates

### Pain Points Identified

#### 1. **Data Fetching Issues**
- ❌ Same data fetched multiple times (youth list, staff list, etc.)
- ❌ No caching - fresh API call on every component mount
- ❌ Components don't share data
- ❌ Network waterfalling - sequential fetches instead of parallel

**Example:**
```tsx
// YouthTracking.tsx fetches youth
useEffect(() => {
  apiClient.get('/youth/')
}, [])

// Writeups.tsx also fetches youth
useEffect(() => {
  apiClient.get('/youth/')
}, [])

// Visitations.tsx also fetches youth
useEffect(() => {
  apiClient.get('/youth/')
}, [])
```

#### 2. **Repeated Patterns**
Every component has this boilerplate:
```tsx
const [data, setData] = useState([])
const [loading, setLoading] = useState(false)
const [error, setError] = useState('')

const fetchData = async () => {
  setLoading(true)
  try {
    const response = await apiClient.get('/endpoint')
    setData(response.data)
  } catch (err) {
    setError(getErrorMessage(err))
  } finally {
    setLoading(false)
  }
}

useEffect(() => {
  fetchData()
}, [])
```

#### 3. **No Stale Data Management**
- Data never auto-refreshes
- Manual refresh buttons everywhere
- No background refetching
- Data can become stale

#### 4. **Poor Loading States**
- Each component shows its own spinner
- No coordinated loading states
- Can show multiple spinners simultaneously
- No skeleton screens

#### 5. **Mutation Management**
- After create/update/delete, components manually refetch
- No optimistic updates
- Slow user experience
- Risk of showing stale data

#### 6. **No Request Deduplication**
- Multiple components mounting at once = duplicate requests
- Wastes bandwidth
- Slower page loads

#### 7. **Code Duplication**
- Same data fetching logic in 20+ files
- Same error handling patterns everywhere
- Same loading state management repeated

## Recommended Refactor Strategy

### Phase 1: Add TanStack Query (React Query) ✅ RECOMMENDED

**Why React Query?**
- ✅ Already using `@tanstack/react-table` - same ecosystem
- ✅ Automatic caching and request deduplication
- ✅ Background refetching
- ✅ Optimistic updates
- ✅ Automatic loading/error states
- ✅ DevTools for debugging
- ✅ Small bundle size (~13kb)
- ✅ No migration needed - can add incrementally

**What it solves:**
- ✅ Eliminates 80% of useState/useEffect boilerplate
- ✅ Automatic caching - fetch once, use everywhere
- ✅ Smart refetching on window focus, reconnect
- ✅ Built-in error handling
- ✅ Request deduplication
- ✅ Pagination & infinite scroll support
- ✅ Optimistic updates

**Before (current):**
```tsx
const [youth, setYouth] = useState([])
const [loading, setLoading] = useState(false)
const [error, setError] = useState('')

useEffect(() => {
  const fetchYouth = async () => {
    setLoading(true)
    try {
      const response = await apiClient.get('/youth/')
      setYouth(response.data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }
  fetchYouth()
}, [])
```

**After (with React Query):**
```tsx
const { data: youth, isLoading, error } = useQuery({
  queryKey: ['youth'],
  queryFn: () => apiClient.get('/youth/').then(res => res.data)
})
```

### Phase 2: Organize Custom Hooks

Create specialized hooks for common patterns:

```tsx
// hooks/useYouth.ts
export const useYouth = (id?: number) => {
  return useQuery({
    queryKey: id ? ['youth', id] : ['youth'],
    queryFn: () => id 
      ? apiClient.get(`/youth/${id}`).then(res => res.data)
      : apiClient.get('/youth/').then(res => res.data)
  })
}

// hooks/useStaff.ts
export const useStaff = () => {
  return useQuery({
    queryKey: ['staff'],
    queryFn: () => apiClient.get('/staff/').then(res => res.data)
  })
}

// hooks/useWriteups.ts
export const useWriteups = (filters?: WriteupFilters) => {
  return useQuery({
    queryKey: ['writeups', filters],
    queryFn: () => apiClient.get('/writeups/', { params: filters }).then(res => res.data)
  })
}
```

### Phase 3: Mutation Helpers

Create mutation hooks for create/update/delete:

```tsx
// hooks/useCreateYouth.ts
export const useCreateYouth = () => {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (data) => apiClient.post('/youth/', data),
    onSuccess: () => {
      // Invalidate and refetch youth list
      queryClient.invalidateQueries({ queryKey: ['youth'] })
    }
  })
}

// Usage in component:
const createYouth = useCreateYouth()

const handleSubmit = async (data) => {
  await createYouth.mutateAsync(data)
  // No need to manually refetch - React Query does it
}
```

### Phase 4: Global State for UI

Keep React Context for:
- Theme mode (already good)
- Auth state (already good)
- Add: Global UI state (modals, sidebars, etc.)

```tsx
// context/UIContext.tsx
interface UIState {
  sidebarOpen: boolean
  activeModal: string | null
  notifications: Notification[]
}
```

### Phase 5: Form Management

Keep using `react-hook-form` - it's already good:
- ✅ Already using it
- ✅ Works well with React Query
- ✅ No changes needed

## Implementation Plan

### Step 1: Install Dependencies
```bash
npm install @tanstack/react-query @tanstack/react-query-devtools
```

### Step 2: Setup Query Client
```tsx
// src/main.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      cacheTime: 1000 * 60 * 30, // 30 minutes
      refetchOnWindowFocus: true,
      retry: 1,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </React.StrictMode>,
)
```

### Step 3: Create Query Hooks (Incremental)

Start with most-used endpoints:
1. ✅ Youth endpoints
2. ✅ Staff endpoints  
3. ✅ Writeups endpoints
4. ✅ Visitations endpoints
5. ✅ Notes endpoints

### Step 4: Migrate Components (One at a time)

Priority order:
1. **High traffic pages first:**
   - Dashboard
   - YouthTracking
   - Writeups
   - WriteupQueue

2. **Then supporting pages:**
   - Visitations
   - Notes
   - StaffManagement

3. **Finally less-used pages:**
   - Reports
   - Admin panels
   - Analytics

### Step 5: Add Optimistic Updates

For mutations that need instant feedback:
```tsx
const updateYouth = useMutation({
  mutationFn: (data) => apiClient.put(`/youth/${data.id}`, data),
  onMutate: async (newData) => {
    // Cancel outgoing refetches
    await queryClient.cancelQueries({ queryKey: ['youth', newData.id] })
    
    // Snapshot previous value
    const previous = queryClient.getQueryData(['youth', newData.id])
    
    // Optimistically update
    queryClient.setQueryData(['youth', newData.id], newData)
    
    return { previous }
  },
  onError: (err, newData, context) => {
    // Rollback on error
    queryClient.setQueryData(['youth', newData.id], context.previous)
  },
  onSettled: (data, error, variables) => {
    // Refetch after error or success
    queryClient.invalidateQueries({ queryKey: ['youth', variables.id] })
  },
})
```

## Benefits After Refactor

### Performance
- 🚀 50-70% reduction in API calls
- 🚀 Instant data on navigation (cache)
- 🚀 Parallel data fetching
- 🚀 Automatic request deduplication

### Developer Experience
- 🎯 80% less boilerplate code
- 🎯 Consistent patterns across codebase
- 🎯 Better TypeScript support
- 🎯 DevTools for debugging
- 🎯 Easier testing

### User Experience
- ✨ Faster page loads
- ✨ Instant UI updates (optimistic)
- ✨ Auto background refresh
- ✨ Better error recovery
- ✨ Offline support potential

### Code Quality
- 📦 Centralized data fetching logic
- 📦 Reusable hooks
- 📦 Better separation of concerns
- 📦 Easier to maintain
- 📦 Type-safe with TypeScript

## Estimated Effort

- **Phase 1 (Setup + Core hooks):** 4-6 hours
- **Phase 2 (Migrate 5 main pages):** 8-10 hours
- **Phase 3 (Migrate remaining pages):** 10-12 hours
- **Phase 4 (Optimistic updates):** 4-6 hours
- **Phase 5 (Testing & polish):** 4-6 hours

**Total:** 30-40 hours of development

## Alternative Considered: Redux Toolkit

**Why NOT Redux:**
- ❌ Overkill for this use case
- ❌ More boilerplate than React Query
- ❌ Doesn't solve data fetching patterns
- ❌ Would need RTK Query anyway (which is similar to React Query)
- ❌ Larger bundle size
- ❌ Steeper learning curve

**When to use Redux:**
- Complex state orchestration across many features
- Offline-first apps with complex sync
- Time-travel debugging requirements
- **Not needed for data fetching** (that's what React Query does)

## Next Steps

1. **Get approval on this plan**
2. **Install @tanstack/react-query**
3. **Create initial query hooks for Youth/Staff**
4. **Migrate 1-2 test pages** (WriteupQueue, Dashboard)
5. **Review & iterate**
6. **Roll out to all pages incrementally**

## Questions to Answer

1. Do you want to start with Phase 1 (React Query setup)?
2. Should we migrate all at once or incrementally?
3. Any specific pages that are highest priority?
4. Do you want DevTools included in production build?

---

**Recommendation:** Start with React Query. It's modern, lightweight, and solves 90% of your current problems with minimal migration effort.
