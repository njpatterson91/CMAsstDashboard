// Auth Types
export interface User {
  id?: number;
  email: string;
  role: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  token: string | null;
}

// Youth Types
export interface Youth {
  id: number;
  first_name: string;
  last_name: string;
  date_of_birth?: string;
  date_of_arrival?: string;
  jsw_id?: number;
  case_manager_id?: number;
  therapist_id?: number;
  security_level?: string;
  photo_path?: string;
  date_created: string;
  date_modified: string;
}

// Staff Types
export interface Staff {
  id: number;
  first_name: string;
  last_name: string;
  position: string;
  phone?: string;
  email?: string;
  date_created: string;
  date_modified: string;
}

export interface JSW {
  id: number;
  first_name: string;
  last_name: string;
  phone?: string;
  date_created: string;
  date_modified: string;
}

// Writeup Types
export interface Writeup {
  id: number;
  youth_id?: number;
  pdf_filename?: string;
  writeup_number?: number;
  incident_date?: string;
  incident_time?: string;
  incident_location?: string;
  incident_description?: string;
  youth_statement?: string;
  staff_name?: string;
  staff_signature?: string;
  supervisor_notes?: string;
  status: string;
  date_created: string;
  date_modified: string;
}

// Visitation Types
export interface Visitation {
  id: number;
  youth_id: number;
  visitor_name: string;
  visit_date: string;
  duration_minutes?: number;
  date_created: string;
  date_modified: string;
}

// Room Assignment Types
export interface RoomAssignment {
  id: number;
  youth_id: number;
  dorm: string;
  pod: number;
  room_number: number;
  assignment_date: string;
  date_created: string;
  date_modified: string;
}

// SIR Types
export interface SIR {
  id: number;
  youth_id: number;
  title: string;
  description?: string;
  severity?: string;
  status: string;
  date_created: string;
  date_modified: string;
}
