import axios, { AxiosInstance, AxiosError } from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api'

class ApiClient {
  private client: AxiosInstance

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

    // Handle response errors
    this.client.interceptors.response.use(
      (response) => response,
      (error: AxiosError) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('auth_token')
          window.location.href = '/login'
        }
        return Promise.reject(error)
      }
    )
  }

  // Generic endpoints
  async get(endpoint: string, config?: any) {
    return this.client.get(endpoint, config)
  }

  async post(endpoint: string, data?: any, config?: any) {
    return this.client.post(endpoint, data, config)
  }

  async put(endpoint: string, data?: any, config?: any) {
    return this.client.put(endpoint, data, config)
  }

  async delete(endpoint: string) {
    return this.client.delete(endpoint)
  }

  // Auth endpoints
  async login(email: string, password: string) {
    return this.client.post('/auth/login', { email, password })
  }

  // Youth endpoints
  async listYouth() {
    return this.client.get('/youth/')
  }

  async getYouth(id: number) {
    return this.client.get(`/youth/${id}`)
  }

  async createYouth(data: any) {
    return this.client.post('/youth/', data)
  }

  async updateYouth(id: number, data: any) {
    return this.client.put(`/youth/${id}`, data)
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
    return this.client.get('/staff/')
  }

  async createStaff(data: any) {
    return this.client.post('/staff/', data)
  }

  async updateStaff(id: number, data: any) {
    return this.client.put(`/staff/${id}`, data)
  }

  async deleteStaff(id: number) {
    return this.client.delete(`/staff/${id}`)
  }

  // JSW endpoints
  async listJSW() {
    return this.client.get('/staff/jsw')
  }

  async createJSW(data: any) {
    return this.client.post('/staff/jsw', data)
  }

  async updateJSW(id: number, data: any) {
    return this.client.put(`/staff/jsw/${id}`, data)
  }

  async deleteJSW(id: number) {
    return this.client.delete(`/staff/jsw/${id}`)
  }

  // Contractor endpoints
  async listContractors() {
    return this.client.get('/staff/contractors')
  }

  async createContractor(data: any) {
    return this.client.post('/staff/contractors', data)
  }

  async updateContractor(id: number, data: any) {
    return this.client.put(`/staff/contractors/${id}`, data)
  }

  async deleteContractor(id: number) {
    return this.client.delete(`/staff/contractors/${id}`)
  }

  // Writeup endpoints
  async listWriteups(params?: any) {
    return this.client.get('/writeups/', { params })
  }

  async getWriteup(id: number) {
    return this.client.get(`/writeups/${id}`)
  }

  async createWriteup(data: any) {
    return this.client.post('/writeups/', data)
  }

  async updateWriteup(id: number, data: any) {
    return this.client.put(`/writeups/${id}`, data)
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
    return `${API_BASE_URL}/writeups/pdf/${writeupId}`
  }

  async getOffenseCategories(filters?: any) {
    return this.client.get('/writeups/offense-categories/', { params: filters })
  }

  async getResidentResponses() {
    return this.client.get('/writeups/resident-responses/')
  }

  async getBoardOutcomes() {
    return this.client.get('/writeups/board-outcomes/')
  }

  // Approved Visitor endpoints
  async listApprovedVisitors(params?: any) {
    return this.client.get('/approved-visitors/', { params })
  }

  async getApprovedVisitor(id: number) {
    return this.client.get(`/approved-visitors/${id}`)
  }

  async createApprovedVisitor(data: any) {
    return this.client.post('/approved-visitors/', data)
  }

  async updateApprovedVisitor(id: number, data: any) {
    return this.client.put(`/approved-visitors/${id}`, data)
  }

  async deleteApprovedVisitor(id: number) {
    return this.client.delete(`/approved-visitors/${id}`)
  }

  // Visitation endpoints
  async listVisitations(params?: any) {
    return this.client.get('/visitations/', { params })
  }

  async createVisitation(data: any) {
    return this.client.post('/visitations/', data)
  }

  async updateVisitation(id: number, data: any) {
    return this.client.put(`/visitations/${id}`, data)
  }

  async deleteVisitation(id: number) {
    return this.client.delete(`/visitations/${id}`)
  }

  // SIR endpoints
  async listSIRs(params?: any) {
    return this.client.get('/sirs/', { params })
  }

  async createSIR(data: any) {
    return this.client.post('/sirs/', data)
  }

  async updateSIR(id: number, data: any) {
    return this.client.put(`/sirs/${id}`, data)
  }

  async deleteSIR(id: number) {
    return this.client.delete(`/sirs/${id}`)
  }

  // Room assignment endpoints
  async listRoomAssignments(params?: any) {
    return this.client.get('/room-assignments/', { params })
  }

  async createRoomAssignment(data: any) {
    return this.client.post('/room-assignments/', data)
  }

  async updateRoomAssignment(id: number, data: any) {
    return this.client.put(`/room-assignments/${id}`, data)
  }

  async deleteRoomAssignment(id: number) {
    return this.client.delete(`/room-assignments/${id}`)
  }

  async getDormOccupancy() {
    return this.client.get('/room-assignments/dorm/occupancy')
  }

  async getDormDetail(dorm: string) {
    return this.client.get(`/room-assignments/dorm/${dorm}/occupancy`)
  }
}

export const apiClient = new ApiClient()
export default ApiClient
