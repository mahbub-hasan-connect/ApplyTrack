// The shapes the API sends and accepts. Dates are "yyyy-MM-dd", times are UTC ISO strings.

export interface UserAccount {
  id: string
  fullName: string
  email: string
}

export interface AuthResponse {
  token: string
  expiresAtUtc: string
  user: UserAccount
}
