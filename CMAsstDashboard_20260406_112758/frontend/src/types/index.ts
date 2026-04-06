// ============================================================
// Centralized Type Definitions — Single Source of Truth
// ============================================================

// ---- Auth Types ----

export interface User {
  id?: number;
  email: string;
  role: string;
  full_name?: string;
  is_active?: boolean;
  disabled_features?: string[];
  enabled_features?: string[];
  created_at?: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void> | void;
  token: string | null;
  hasFeature: (featureKey: string) => boolean;
}

export interface FeatureInfo {
  key: string;
  label: string;
}

// ---- Youth Types ----

export interface Youth {
  id: number;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  date_of_arrival?: string;
  release_date?: string | null;
  jsw_id?: number;
  case_manager_id?: number;
  therapist_id?: number;
  security_level?: string;
  photo_path?: string;
  current_phase?: string;
  phase?: string;
  date_off_red?: string;
  phase_freeze?: boolean;
  phase_freeze_date?: string;
  points?: number;
  total_points?: number;
  status?: number; // 0 = active, 1 = dismissed
  date_created?: string;
  date_modified?: string;
}

/** Extended youth with nested staff relations (used by PendingApproval) */
export interface YouthWithRelations extends Youth {
  jsw: StaffSummary | null;
  case_manager: StaffSummary | null;
  therapist: StaffSummary | null;
}

export interface CreateYouthData {
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  date_of_arrival?: string;
  release_date?: string | null;
  jsw_id?: number | null;
  case_manager_id?: number | null;
  therapist_id?: number | null;
  security_level?: string;
  current_phase?: string;
  status?: number;
}

export interface UpdateYouthData extends Partial<CreateYouthData> {
  id: number;
}

// ---- Staff Types ----

/** Minimal staff reference used in nested relationships */
export interface StaffSummary {
  id: number;
  first_name: string;
  last_name: string;
}

export interface Staff {
  id: number;
  first_name: string;
  last_name: string;
  position: string;
  phone?: string;
  email?: string;
  hire_date?: string;
  status?: string;
  date_created?: string;
  date_modified?: string;
}

export interface CreateStaffData {
  first_name: string;
  last_name: string;
  position: string;
  phone?: string;
  email?: string;
}

export interface UpdateStaffData extends Partial<CreateStaffData> {
  id: number;
}

// ---- JSW Types ----

export interface JSW {
  id: number;
  first_name: string;
  last_name: string;
  phone?: string;
  date_created?: string;
  date_modified?: string;
}

export interface CreateJSWData {
  first_name: string;
  last_name: string;
  phone?: string;
}

export interface UpdateJSWData extends Partial<CreateJSWData> {
  id: number;
}

// ---- Contractor Types ----

export interface Contractor {
  id: number;
  first_name: string;
  last_name: string;
  company?: string;
  position?: string;
  phone?: string;
  email?: string;
  date_created?: string;
  date_modified?: string;
}

export interface CreateContractorData {
  first_name: string;
  last_name: string;
  company?: string;
  position?: string;
  phone?: string;
  email?: string;
}

export interface UpdateContractorData extends Partial<CreateContractorData> {
  id: number;
}

// ---- Writeup Types ----

export interface OffenseCategory {
  id: number;
  category_name: string;
  category_type: string;
  points: number;
  description?: string;
}

export interface ResidentResponse {
  id: number;
  response_type: string;
  description?: string;
}

export interface DisciplinaryBoardOutcome {
  id: number;
  outcome_type: string;
  description?: string;
}

export interface Writeup {
  id: number;
  youth_id: number;
  pdf_filename?: string;
  writeup_number?: number;
  offense_category_id?: number;
  offense_category_name?: string;
  incident_date?: string;
  incident_time?: string;
  incident_location?: string;
  incident_description?: string;
  youth_statement?: string;
  issuing_staff_id?: number;
  issuing_staff_name?: string;
  resident_response_id?: number;
  board_outcome_id?: number;
  board_hearing_conducted?: boolean;
  board_hearing_date?: string;
  board_notes?: string;
  supervisor_notes?: string;
  status: string;
  date_created: string;
  date_modified?: string;
  youth_name?: string;
}

export interface WriteupDetail extends Writeup {
  offense_category?: OffenseCategory;
  issuing_staff?: StaffSummary;
  resident_response?: ResidentResponse;
  board_outcome?: DisciplinaryBoardOutcome;
}

export interface CreateWriteupData {
  youth_id: number;
  offense_category_id: number;
  incident_date: string;
  incident_time?: string;
  incident_location: string;
  incident_description?: string;
  youth_statement?: string;
  issuing_staff_id?: number;
  issuing_staff_name?: string;
  resident_response_id?: number;
  board_hearing_conducted?: boolean;
  board_hearing_date?: string;
  board_notes?: string;
  status?: string;
  board_outcome_id?: number;
}

export interface UpdateWriteupData extends Partial<CreateWriteupData> {
  id: number;
}

// ---- Note Types ----

export type NoteCategory =
  | 'general'
  | 'case_note'
  | 'incident'
  | 'follow_up'
  | 'medical'
  | 'behavioral'
  | 'task'
  | 'meeting'
  | 'quick_note'

export type NotePriority = 'low' | 'medium' | 'high' | 'urgent'
export type NoteStatus = 'active' | 'completed' | 'cancelled'

export interface UserSummary {
  id: number;
  full_name: string;
  email: string;
}

export interface Note {
  id: number;
  title: string;
  content: string | null;
  start_date: string;
  end_date: string | null;
  all_day: boolean;
  category: NoteCategory | null;
  priority: NotePriority;
  entity_type: string | null;
  entity_id: number | null;
  status: NoteStatus;
  is_pinned: boolean;
  completed_at: string | null;
  created_by_user_id: number | null;
  created_at: string;
  updated_at: string;
  created_by?: UserSummary | null;
}

export interface CreateNoteData {
  title: string;
  content?: string;
  start_date: string;
  end_date?: string | null;
  all_day?: boolean;
  category?: NoteCategory | null;
  priority?: NotePriority;
  entity_type?: string | null;
  entity_id?: number | null;
  status?: NoteStatus;
  is_pinned?: boolean;
}

export interface UpdateNoteData extends Partial<CreateNoteData> {
  id: number;
}

// ---- Visitation Types ----

export interface Visitation {
  id: number;
  youth_id: number;
  visitor_name?: string;
  visit_date: string;
  visit_time?: string;
  duration_minutes?: number;
  relationship?: string;
  approved?: boolean;
  approved_by?: number;
  approval_date?: string;
  approved_visitor_id?: number;
  notes?: string;
  date_created?: string;
  date_modified?: string;
}

export interface CreateVisitationData {
  youth_id: number;
  visitor_name?: string;
  visit_date: string;
  visit_time?: string;
  duration_minutes?: number;
  approved_visitor_id?: number;
  notes?: string;
}

export interface UpdateVisitationData extends Partial<CreateVisitationData> {
  id: number;
}

export interface ScheduledVisitor {
  approved_visitor_id?: number;
  visitor_name: string;
  relation?: string;
  tempId?: string;
}

// ---- Approved Visitor Types ----

export interface ApprovedVisitor {
  id: number;
  youth_id: number;
  first_name: string;
  last_name: string;
  relation_to_youth: string;
  phone?: string;
  notes?: string;
  is_active: boolean;
  date_created?: string;
  date_modified?: string;
}

export interface CreateApprovedVisitorData {
  youth_id: number;
  first_name: string;
  last_name: string;
  relation_to_youth: string;
  phone?: string;
  notes?: string;
  is_active?: boolean;
}

export interface UpdateApprovedVisitorData extends Partial<CreateApprovedVisitorData> {
  id: number;
}

// ---- Visitor Pending Approval Types ----

export interface PendingVisitor {
  id: number;
  first_name: string;
  last_name: string;
  relation_to_youth: string;
  phone: string | null;
  notes: string | null;
  status: string;
  youth_id: number;
  approval_date: string | null;
  approved_by_id: number | null;
}

// ---- Room Assignment Types ----

export interface RoomAssignment {
  id: number;
  youth_id: number;
  dorm: string;
  pod: number;
  room_number: number;
  assignment_date?: string;
  date_created?: string;
  date_modified?: string;
}

export interface CreateRoomAssignmentData {
  youth_id: number;
  dorm: string;
  pod: number;
  room_number: number;
  assignment_date?: string;
}

export interface UpdateRoomAssignmentData extends Partial<CreateRoomAssignmentData> {
  id: number;
}

export interface DormOccupancy {
  dorm: string;
  total_rooms: number;
  occupied_rooms: number;
  available_rooms: number;
}

// ---- SIR Types ----

export interface SIR {
  id: number;
  youth_id: number;
  offense_category_id: number;
  offense_category_name?: string;
  title?: string;
  description?: string;
  status: string;
  date_created?: string;
  date_modified?: string;
}

export interface CreateSIRData {
  youth_id: number;
  offense_category_id: number;
  title?: string;
  description?: string;
  status?: string;
}

export interface UpdateSIRData extends Partial<CreateSIRData> {
  id: number;
}

// ---- Phase Timeline Types ----

export interface PhaseRecord {
  youth_name: string;
  security_type: string;
  points_lost: number;
  points_received: number;
  points_possible: number;
  percent: number;
  phase: string | null;
  date_off_red: string | null;
  week_start: string | null;
  week_end: string | null;
  source_file: string;
  title: string;
  running_received: number;
  running_lost: number;
}

export interface PhaseTimelineData {
  records: PhaseRecord[];
  youth_names: string[];
  security_types: string[];
}

// ---- Point Totals Types ----

export interface PointTotal {
  youth_id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  security_level: string | null;
  total_points: number;
}

// ---- DBoard Upload Types ----

export interface UploadedFile {
  filename: string;
  page_count: number;
  temp_path: string;
  matched_writeup_id?: number;
}

export interface PendingWriteup {
  id: number;
  youth_id: number | null;
  youth_name: string;
  offense_category_name: string;
  incident_date: string | null;
  incident_location: string | null;
  status: string;
  current_pdf: string | null;
}

// ---- UI Helper Types ----

export interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

// ---- Spreadsheet Types (re-export) ----
export type {
  ColumnType, ColumnConfig, ConditionalFormattingRule,
  Spreadsheet, SpreadsheetColumn, SpreadsheetGroup,
  SpreadsheetRow, SpreadsheetCell, CellComment,
  RowWithCells, SpreadsheetDetail,
  CreateSpreadsheetData, UpdateSpreadsheetData,
  CreateColumnData, UpdateColumnData,
  CreateGroupData, UpdateGroupData,
  CreateRowData, CellUpdateData, BulkCellUpdateData,
  CreateCommentData, ReorderData,
  WSPresenceUser, WSMessageType, WSMessage,
  SpreadsheetRowData,
} from './spreadsheet'

// ---- Knowledge Base Types ----

export type KBArticleStatus = 'draft' | 'published' | 'archived'
export type KBVisibility = 'all' | 'admin_only'

export interface KBTagSummary {
  id: number;
  name: string;
  slug: string;
}

export interface KBCategorySummary {
  id: number;
  name: string;
  slug: string;
  icon?: string;
}

export interface KBCategory {
  id: number;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  sort_order: number;
  parent_id?: number;
  created_at: string;
  updated_at: string;
}

export interface KBTag {
  id: number;
  name: string;
  slug: string;
  created_at: string;
}

export interface KBArticle {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  content: string;
  content_format: string;
  category_id?: number;
  status: KBArticleStatus;
  visibility: KBVisibility;
  is_featured: boolean;
  is_pinned: boolean;
  view_count: number;
  helpful_count: number;
  not_helpful_count: number;
  created_by_user_id?: number;
  updated_by_user_id?: number;
  created_at: string;
  updated_at: string;
  published_at?: string;
  tags: KBTagSummary[];
  category?: KBCategorySummary;
  created_by?: UserSummary;
  updated_by?: UserSummary;
}

export interface KBArticleListItem {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  status: KBArticleStatus;
  visibility: KBVisibility;
  is_featured: boolean;
  is_pinned: boolean;
  view_count: number;
  category_id?: number;
  created_by_user_id?: number;
  created_at: string;
  updated_at: string;
  published_at?: string;
  tags: KBTagSummary[];
  category?: KBCategorySummary;
  created_by?: UserSummary;
}

export interface CreateKBArticleData {
  title: string;
  summary?: string;
  content: string;
  slug?: string;
  category_id?: number;
  status?: KBArticleStatus;
  visibility?: KBVisibility;
  is_featured?: boolean;
  is_pinned?: boolean;
  tag_ids?: number[];
}

export interface UpdateKBArticleData {
  title?: string;
  summary?: string;
  content?: string;
  slug?: string;
  category_id?: number;
  status?: KBArticleStatus;
  visibility?: KBVisibility;
  is_featured?: boolean;
  is_pinned?: boolean;
  tag_ids?: number[];
}

export interface KBArticleListResponse {
  items: KBArticleListItem[];
  total: number;
  skip: number;
  limit: number;
}

export interface KBSearchHit {
  id: number;
  title: string;
  slug: string;
  summary?: string;
  snippet?: string;
  status: string;
  tags: string[];
  category_name?: string;
  updated_at?: string;
}

export interface KBSearchResponse {
  hits: KBSearchHit[];
  total: number;
  query: string;
  processing_time_ms?: number;
}

export interface CreateKBCategoryData {
  name: string;
  slug?: string;
  description?: string;
  icon?: string;
  sort_order?: number;
  parent_id?: number;
}

export interface CreateKBTagData {
  name: string;
  slug?: string;
}
