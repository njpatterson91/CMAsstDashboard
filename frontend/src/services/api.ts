import axios, { AxiosInstance, AxiosError, AxiosRequestConfig } from 'axios'
import type {
  Youth, CreateYouthData,
  Staff, CreateStaffData,
  JSW, CreateJSWData,
  Contractor, CreateContractorData,
  Writeup, WriteupDetail, CreateWriteupData,
  OffenseCategory, ResidentResponse, DisciplinaryBoardOutcome,
  ApprovedVisitor, CreateApprovedVisitorData,
  Visitation, CreateVisitationData,
  SIR, CreateSIRData,
  RoomAssignment, CreateRoomAssignmentData,
  DormOccupancy,
  Note, CreateNoteData,
  User, FeatureInfo,
  Spreadsheet, SpreadsheetDetail,
  CreateSpreadsheetData, UpdateSpreadsheetData,
  CreateColumnData, UpdateColumnData,
  CreateGroupData, UpdateGroupData,
  CreateRowData, CellUpdateData, BulkCellUpdateData,
  CreateCommentData, ReorderData,
  SpreadsheetColumn, SpreadsheetGroup, SpreadsheetRow, SpreadsheetCell, CellComment,
  KBArticle, KBArticleListResponse, KBCategory, KBTag,
  CreateKBArticleData, UpdateKBArticleData,
  CreateKBCategoryData, CreateKBTagData,
  KBSearchResponse,
} from '../types'

export const API_BASE_URL = import.meta.env.VITE_API_URL || '/api'

class ApiClient {
  private client: AxiosInstance
  private isRefreshing = false
  private refreshSubscribers: Array<(token: string) => void> = []

  constructor() {
    this.client = axios.create({
      baseURL: API_BASE_URL,
    })

    // Add token to requests if available
    this.client.interceptors.request.use((config) => {
      const token = localStorage.getItem('auth_token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      
      // Set Content-Type to JSON only if not FormData
      if (!(config.data instanceof FormData)) {
        config.headers['Content-Type'] = 'application/json'
      }
      
      return config
    })

    // Handle response errors — attempt silent refresh on 401
    this.client.interceptors.response.use(
      (response) => response,
      async (error: AxiosError) => {
        const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }

        if (error.response?.status === 401 && !originalRequest._retry) {
          // Don't try to refresh if we're already on the refresh or login endpoint
          const url = originalRequest.url || ''
          if (url.includes('/auth/login') || url.includes('/auth/refresh')) {
            this.forceLogout()
            return Promise.reject(error)
          }

          if (this.isRefreshing) {
            // Another request already triggered a refresh — queue this one
            return new Promise((resolve) => {
              this.refreshSubscribers.push((newToken: string) => {
                originalRequest.headers = {
                  ...originalRequest.headers,
                  Authorization: `Bearer ${newToken}`,
                }
                resolve(this.client(originalRequest))
              })
            })
          }

          originalRequest._retry = true
          this.isRefreshing = true

          try {
            const refreshToken = localStorage.getItem('refresh_token')
            if (!refreshToken) {
              this.forceLogout()
              return Promise.reject(error)
            }

            const res = await axios.post(`${API_BASE_URL}/auth/refresh`, {
              refresh_token: refreshToken,
            })

            const { access_token, refresh_token: newRefresh } = res.data
            localStorage.setItem('auth_token', access_token)
            localStorage.setItem('refresh_token', newRefresh)

            // Notify all queued requests
            this.refreshSubscribers.forEach((cb) => cb(access_token))
            this.refreshSubscribers = []

            // Retry the original request
            originalRequest.headers = {
              ...originalRequest.headers,
              Authorization: `Bearer ${access_token}`,
            }
            return this.client(originalRequest)
          } catch {
            this.forceLogout()
            return Promise.reject(error)
          } finally {
            this.isRefreshing = false
          }
        }

        if (error.response?.status === 429) {
          const data = error.response.data as Record<string, unknown>
          const detail = (typeof data?.detail === 'string' ? data.detail : null) || 'Too many requests. Please wait and try again.'
          return Promise.reject(new Error(detail))
        }

        if (error.response?.status === 422) {
          const data = error.response.data as Record<string, unknown>
          if (Array.isArray(data?.detail)) {
            const messages = data.detail.map((e: Record<string, unknown>) => e.msg || e.message || JSON.stringify(e)).join('; ')
            return Promise.reject(new Error(messages))
          }
          if (typeof data?.detail === 'string') {
            return Promise.reject(new Error(data.detail))
          }
        }

        // For other errors, extract detail if present
        if (error.response?.data) {
          const data = error.response.data as Record<string, unknown>
          if (typeof data?.detail === 'string') {
            return Promise.reject(new Error(data.detail))
          }
        }
        return Promise.reject(error)
      }
    )
  }

  private forceLogout() {
    const hadToken = !!localStorage.getItem('auth_token')
    localStorage.removeItem('auth_token')
    localStorage.removeItem('refresh_token')
    if (hadToken) {
      sessionStorage.setItem('session_expired', '1')
      window.location.href = '/login'
    }
  }

  // Generic endpoints (for one-off calls)
  async get<T = unknown>(endpoint: string, config?: AxiosRequestConfig) {
    return this.client.get<T>(endpoint, config)
  }

  async post<T = unknown>(endpoint: string, data?: unknown, config?: AxiosRequestConfig) {
    return this.client.post<T>(endpoint, data, config)
  }

  async put<T = unknown>(endpoint: string, data?: unknown, config?: AxiosRequestConfig) {
    return this.client.put<T>(endpoint, data, config)
  }

  async delete<T = unknown>(endpoint: string) {
    return this.client.delete<T>(endpoint)
  }

  // Auth endpoints
  async login(email: string, password: string) {
    return this.client.post('/auth/login', { email, password })
  }

  async getMe() {
    return this.client.get<User>('/auth/me')
  }

  // Youth endpoints
  async listYouth() {
    return this.client.get<Youth[]>('/youth/')
  }

  async getYouth(id: number) {
    return this.client.get<Youth>(`/youth/${id}`)
  }

  async createYouth(data: CreateYouthData) {
    return this.client.post<Youth>('/youth/', data)
  }

  async updateYouth(id: number, data: Partial<CreateYouthData>) {
    return this.client.put<Youth>(`/youth/${id}`, data)
  }

  async deleteYouth(id: number) {
    return this.client.delete(`/youth/${id}`)
  }

  async uploadYouthPhoto(id: number, file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post(`/youth/${id}/photo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  }

  // Staff endpoints
  async listStaff() {
    return this.client.get<Staff[]>('/staff/')
  }

  async createStaff(data: CreateStaffData) {
    return this.client.post<Staff>('/staff/', data)
  }

  async updateStaff(id: number, data: Partial<CreateStaffData>) {
    return this.client.put<Staff>(`/staff/${id}`, data)
  }

  async deleteStaff(id: number) {
    return this.client.delete(`/staff/${id}`)
  }

  // JSW endpoints
  async listJSW() {
    return this.client.get<JSW[]>('/staff/jsw')
  }

  async createJSW(data: CreateJSWData) {
    return this.client.post<JSW>('/staff/jsw', data)
  }

  async updateJSW(id: number, data: Partial<CreateJSWData>) {
    return this.client.put<JSW>(`/staff/jsw/${id}`, data)
  }

  async deleteJSW(id: number) {
    return this.client.delete(`/staff/jsw/${id}`)
  }

  // Contractor endpoints
  async listContractors() {
    return this.client.get<Contractor[]>('/staff/contractors')
  }

  async createContractor(data: CreateContractorData) {
    return this.client.post<Contractor>('/staff/contractors', data)
  }

  async updateContractor(id: number, data: Partial<CreateContractorData>) {
    return this.client.put<Contractor>(`/staff/contractors/${id}`, data)
  }

  async deleteContractor(id: number) {
    return this.client.delete(`/staff/contractors/${id}`)
  }

  // Writeup endpoints
  async listWriteups(params?: Record<string, string | number | boolean>) {
    return this.client.get<Writeup[]>('/writeups/', { params })
  }

  async getWriteupStatusCounts() {
    return this.client.get<Record<string, number>>('/writeups/status-counts')
  }

  async getWriteup(id: number) {
    return this.client.get<WriteupDetail>(`/writeups/${id}`)
  }

  async createWriteup(data: CreateWriteupData) {
    return this.client.post<Writeup>('/writeups/', data)
  }

  async updateWriteup(id: number, data: Partial<CreateWriteupData>) {
    return this.client.put<Writeup>(`/writeups/${id}`, data)
  }

  async deleteWriteup(id: number) {
    return this.client.delete(`/writeups/${id}`)
  }

  async uploadPDF(file: File) {
    const formData = new FormData()
    formData.append('file', file)
    return this.client.post('/writeups/upload-pdf', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  }

  async getPDFPreview(filename: string) {
    return this.client.get(`/writeups/preview/${filename}`)
  }

  async splitPDF(pdf_filename: string) {
    return this.client.post('/writeups/split-pdf', { pdf_filename })
  }

  getWriteupPDFUrl(writeupId: number): string {
    const token = localStorage.getItem('auth_token')
    return `${API_BASE_URL}/writeups/pdf/${writeupId}${token ? `?token=${token}` : ''}`
  }

  async getOffenseCategories(filters?: Record<string, string | number>) {
    return this.client.get<OffenseCategory[]>('/writeups/offense-categories/', { params: filters })
  }

  async getResidentResponses() {
    return this.client.get<ResidentResponse[]>('/writeups/resident-responses/')
  }

  async getBoardOutcomes() {
    return this.client.get<DisciplinaryBoardOutcome[]>('/writeups/board-outcomes/')
  }

  // Approved Visitor endpoints
  async listApprovedVisitors(params?: Record<string, string | number | boolean>) {
    return this.client.get<ApprovedVisitor[]>('/approved-visitors/', { params })
  }

  async getApprovedVisitor(id: number) {
    return this.client.get<ApprovedVisitor>(`/approved-visitors/${id}`)
  }

  async createApprovedVisitor(data: CreateApprovedVisitorData) {
    return this.client.post<ApprovedVisitor>('/approved-visitors/', data)
  }

  async updateApprovedVisitor(id: number, data: Partial<CreateApprovedVisitorData>) {
    return this.client.put<ApprovedVisitor>(`/approved-visitors/${id}`, data)
  }

  async deleteApprovedVisitor(id: number) {
    return this.client.delete(`/approved-visitors/${id}`)
  }

  // Visitation endpoints
  async listVisitations(params?: Record<string, string | number | boolean>) {
    return this.client.get<Visitation[]>('/visitations/', { params })
  }

  async createVisitation(data: CreateVisitationData) {
    return this.client.post<Visitation>('/visitations/', data)
  }

  async updateVisitation(id: number, data: Partial<CreateVisitationData>) {
    return this.client.put<Visitation>(`/visitations/${id}`, data)
  }

  async deleteVisitation(id: number) {
    return this.client.delete(`/visitations/${id}`)
  }

  // SIR endpoints
  async listSIRs(params?: Record<string, string | number | boolean>) {
    return this.client.get<SIR[]>('/sirs/', { params })
  }

  async createSIR(data: CreateSIRData) {
    return this.client.post<SIR>('/sirs/', data)
  }

  async updateSIR(id: number, data: Partial<CreateSIRData>) {
    return this.client.put<SIR>(`/sirs/${id}`, data)
  }

  async deleteSIR(id: number) {
    return this.client.delete(`/sirs/${id}`)
  }

  // Room assignment endpoints
  async listRoomAssignments(params?: Record<string, string | number | boolean>) {
    return this.client.get<RoomAssignment[]>('/room-assignments/', { params })
  }

  async createRoomAssignment(data: CreateRoomAssignmentData) {
    return this.client.post<RoomAssignment>('/room-assignments/', data)
  }

  async updateRoomAssignment(id: number, data: Partial<CreateRoomAssignmentData>) {
    return this.client.put<RoomAssignment>(`/room-assignments/${id}`, data)
  }

  async deleteRoomAssignment(id: number) {
    return this.client.delete(`/room-assignments/${id}`)
  }

  async clearAllRoomAssignments() {
    return this.client.post('/room-assignments/clear-all')
  }

  async getDormOccupancy() {
    return this.client.get<DormOccupancy[]>('/room-assignments/dorm/occupancy')
  }

  async getDormDetail(dorm: string) {
    return this.client.get(`/room-assignments/dorm/${dorm}/occupancy`)
  }

  async getRoomAssignmentHistory(youthId: number) {
    return this.client.get<RoomAssignment[]>(`/room-assignments/youth/${youthId}/history`)
  }

  // Note endpoints
  async listNotes(params?: Record<string, string | number | boolean | undefined>) {
    return this.client.get<Note[]>('/notes/', { params })
  }

  async getNote(id: number) {
    return this.client.get<Note>(`/notes/${id}`)
  }

  async createNote(data: CreateNoteData) {
    return this.client.post<Note>('/notes/', data)
  }

  async updateNote(id: number, data: Partial<CreateNoteData>) {
    return this.client.put<Note>(`/notes/${id}`, data)
  }

  async deleteNote(id: number) {
    return this.client.delete(`/notes/${id}`)
  }

  async completeNote(id: number) {
    return this.client.post<Note>(`/notes/${id}/complete`)
  }

  async reopenNote(id: number) {
    return this.client.post<Note>(`/notes/${id}/reopen`)
  }

  async togglePinNote(id: number) {
    return this.client.post<Note>(`/notes/${id}/pin`)
  }

  // Admin endpoints
  async createUser(data: { email: string; password: string; full_name?: string; role?: string }) {
    return this.client.post<User>('/admin/users', data)
  }

  async listUsers() {
    return this.client.get<User[]>('/admin/users')
  }

  async getUser(id: number) {
    return this.client.get<User>(`/admin/users/${id}`)
  }

  async updateUser(id: number, data: { full_name?: string; role?: string; is_active?: boolean; disabled_features?: string[] }) {
    return this.client.put<User>(`/admin/users/${id}`, data)
  }

  async deleteUser(id: number) {
    return this.client.delete(`/admin/users/${id}`)
  }

  async getFeatures() {
    return this.client.get<FeatureInfo[]>('/admin/features')
  }

  // Spreadsheet endpoints
  async listSpreadsheets() {
    return this.client.get<Spreadsheet[]>('/spreadsheets/')
  }

  async getSpreadsheet(id: number) {
    return this.client.get<SpreadsheetDetail>(`/spreadsheets/${id}`)
  }

  async createSpreadsheet(data: CreateSpreadsheetData) {
    return this.client.post<Spreadsheet>('/spreadsheets/', data)
  }

  async updateSpreadsheet(id: number, data: UpdateSpreadsheetData) {
    return this.client.put<Spreadsheet>(`/spreadsheets/${id}`, data)
  }

  async deleteSpreadsheet(id: number) {
    return this.client.delete(`/spreadsheets/${id}`)
  }

  async createSpreadsheetColumn(sheetId: number, data: CreateColumnData) {
    return this.client.post<SpreadsheetColumn>(`/spreadsheets/${sheetId}/columns`, data)
  }

  async updateSpreadsheetColumn(sheetId: number, colId: number, data: UpdateColumnData) {
    return this.client.put<SpreadsheetColumn>(`/spreadsheets/${sheetId}/columns/${colId}`, data)
  }

  async deleteSpreadsheetColumn(sheetId: number, colId: number) {
    return this.client.delete(`/spreadsheets/${sheetId}/columns/${colId}`)
  }

  async reorderColumns(sheetId: number, data: ReorderData) {
    return this.client.put(`/spreadsheets/${sheetId}/columns/reorder`, data)
  }

  async createSpreadsheetGroup(sheetId: number, data: CreateGroupData) {
    return this.client.post<SpreadsheetGroup>(`/spreadsheets/${sheetId}/groups`, data)
  }

  async updateSpreadsheetGroup(sheetId: number, groupId: number, data: UpdateGroupData) {
    return this.client.put<SpreadsheetGroup>(`/spreadsheets/${sheetId}/groups/${groupId}`, data)
  }

  async deleteSpreadsheetGroup(sheetId: number, groupId: number) {
    return this.client.delete(`/spreadsheets/${sheetId}/groups/${groupId}`)
  }

  async createSpreadsheetRow(sheetId: number, data: CreateRowData) {
    return this.client.post<SpreadsheetRow>(`/spreadsheets/${sheetId}/rows`, data)
  }

  async deleteSpreadsheetRow(sheetId: number, rowId: number) {
    return this.client.delete(`/spreadsheets/${sheetId}/rows/${rowId}`)
  }

  async updateSpreadsheetRow(sheetId: number, rowId: number, data: { group_id?: number | null; position?: number }) {
    return this.client.put<SpreadsheetRow>(`/spreadsheets/${sheetId}/rows/${rowId}`, data)
  }

  async duplicateSpreadsheetRow(sheetId: number, rowId: number) {
    return this.client.post<SpreadsheetRow>(`/spreadsheets/${sheetId}/rows/${rowId}/duplicate`)
  }

  async reorderRows(sheetId: number, data: ReorderData) {
    return this.client.put(`/spreadsheets/${sheetId}/rows/reorder`, data)
  }

  async updateCell(sheetId: number, data: CellUpdateData) {
    return this.client.put<SpreadsheetCell>(`/spreadsheets/${sheetId}/cells`, data)
  }

  async bulkUpdateCells(sheetId: number, data: BulkCellUpdateData) {
    return this.client.put<SpreadsheetCell[]>(`/spreadsheets/${sheetId}/cells/bulk`, data)
  }

  async listCellComments(sheetId: number, cellId: number) {
    return this.client.get<CellComment[]>(`/spreadsheets/${sheetId}/cells/${cellId}/comments`)
  }

  async createCellComment(sheetId: number, cellId: number, data: CreateCommentData) {
    return this.client.post<CellComment>(`/spreadsheets/${sheetId}/cells/${cellId}/comments`, data)
  }

  async updateCellComment(sheetId: number, commentId: number, data: CreateCommentData) {
    return this.client.put<CellComment>(`/spreadsheets/${sheetId}/comments/${commentId}`, data)
  }

  async deleteCellComment(sheetId: number, commentId: number) {
    return this.client.delete(`/spreadsheets/${sheetId}/comments/${commentId}`)
  }

  // Knowledge Base endpoints
  async listKBArticles(params?: Record<string, string | number | boolean | undefined>) {
    return this.client.get<KBArticleListResponse>('/kb/articles', { params })
  }

  async getKBArticle(identifier: string | number) {
    return this.client.get<KBArticle>(`/kb/articles/${identifier}`)
  }

  async createKBArticle(data: CreateKBArticleData) {
    return this.client.post<KBArticle>('/kb/articles', data)
  }

  async updateKBArticle(id: number, data: UpdateKBArticleData) {
    return this.client.put<KBArticle>(`/kb/articles/${id}`, data)
  }

  async deleteKBArticle(id: number) {
    return this.client.delete(`/kb/articles/${id}`)
  }

  async publishKBArticle(id: number) {
    return this.client.post<KBArticle>(`/kb/articles/${id}/publish`)
  }

  async archiveKBArticle(id: number) {
    return this.client.post<KBArticle>(`/kb/articles/${id}/archive`)
  }

  async searchKBArticles(params: { q: string; status?: string; category_id?: number; offset?: number; limit?: number }) {
    return this.client.get<KBSearchResponse>('/kb/search', { params })
  }

  async listKBCategories() {
    return this.client.get<KBCategory[]>('/kb/categories')
  }

  async createKBCategory(data: CreateKBCategoryData) {
    return this.client.post<KBCategory>('/kb/categories', data)
  }

  async updateKBCategory(id: number, data: Partial<CreateKBCategoryData>) {
    return this.client.put<KBCategory>(`/kb/categories/${id}`, data)
  }

  async deleteKBCategory(id: number) {
    return this.client.delete(`/kb/categories/${id}`)
  }

  async listKBTags() {
    return this.client.get<KBTag[]>('/kb/tags')
  }

  async createKBTag(data: CreateKBTagData) {
    return this.client.post<KBTag>('/kb/tags', data)
  }

  async deleteKBTag(id: number) {
    return this.client.delete(`/kb/tags/${id}`)
  }

  async reindexKB() {
    return this.client.post('/kb/reindex')
  }
}

export const apiClient = new ApiClient()
export default ApiClient
