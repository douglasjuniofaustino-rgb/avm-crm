export type ScopeMode = 'pessoal' | 'comercial'
export type EnvironmentFilter = 'pessoal' | 'comercial' | 'geral'
export type ThemeMode = 'dark' | 'light'
export type LeadTemperature = 'frio' | 'morno' | 'quente'

export interface Profile {
  id: string
  full_name: string
  avatar_url: string | null
  company_name: string | null
  logo_url: string | null
  theme: ThemeMode
  accent_color: string
  timezone: string
  work_hours_start: string
  work_hours_end: string
  hidden_modules: string[]
}

export interface Customer {
  id: string
  owner_id: string
  scope: ScopeMode
  person_type: 'pf' | 'pj'
  full_name: string
  email: string | null
  phone: string | null
  whatsapp: string | null
  company_name: string | null
  role_title: string | null
  profession: string | null
  city: string | null
  state: string | null
  address: string | null
  birthday: string | null
  instagram: string | null
  website: string | null
  source: string | null
  product_interest: string | null
  potential_value_cents: number
  temperature: LeadTemperature
  status: string
  tags: string[]
  notes: string | null
  is_favorite: boolean
  last_contact_at: string | null
  next_contact_at: string | null
  archived_at: string | null
  deleted_at: string | null
  created_at: string
}

export interface PipelineStage {
  id: string
  pipeline_id: string
  name: string
  color: string
  position: number
  default_probability: number
}

export interface Deal {
  id: string
  pipeline_id: string
  stage_id: string
  customer_id: string | null
  title: string
  value_cents: number
  probability: number
  temperature: LeadTemperature
  tags: string[]
  next_action: string | null
  next_action_at: string | null
  stage_entered_at: string
  last_contact_at: string | null
  loss_reason: string | null
  status: 'aberta' | 'ganha' | 'perdida'
  created_at: string
}