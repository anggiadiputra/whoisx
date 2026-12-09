// Shapes returned by /api/users and /api/users/[id]

export interface User {
  id: string
  name: string | null
  email: string
  role: 'ADMIN' | 'STAFF' | 'FINANCE'
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED'
  lastLoginAt: string | null
  createdAt: string
  updatedAt: string
  emailVerified: string | null
  _count: {
    sessions: number
  }
}

export interface UserStats {
  total: number
  active: number
  admin: number
  staff: number
  finance: number
  suspended: number
}

export const EMPTY_STATS: UserStats = {
  total: 0,
  active: 0,
  admin: 0,
  staff: 0,
  finance: 0,
  suspended: 0
}

// GET /api/users
export interface UsersResponse {
  users: User[]
  stats?: UserStats
}

// POST, PUT and DELETE responses: success flag, or an error message to show the user
export interface UserWriteResponse {
  success: boolean
  error?: string
}

// Add-user dialog form
export interface NewUserForm {
  name: string
  email: string
  role: string
  status: string
  password: string
}

// Edit-user dialog form; an empty password keeps the current one
export interface EditUserForm extends NewUserForm {
  id: string
}

export const EMPTY_NEW_USER: NewUserForm = {
  name: '',
  email: '',
  role: 'STAFF',
  status: 'ACTIVE',
  password: ''
}

export const EMPTY_EDIT_USER: EditUserForm = { id: '', ...EMPTY_NEW_USER }
