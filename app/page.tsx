'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { uploadAndTrainDocument, getDocuments, deleteDocuments } from '@/lib/ragKnowledgeBase'
import parseLLMJson from '@/lib/jsonParser'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogTrigger, DialogContent, DialogHeader, DialogFooter, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from '@/components/ui/select'
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from '@/components/ui/tooltip'

import {
  Search, Send, X, Plus, Check, ChevronDown, ChevronUp, Loader2, Settings, Users, Home, Mail,
  Upload, FileText, Star, Trash2, Edit, RefreshCw, Globe, Building2, Briefcase, UserPlus,
  ArrowLeft, AlertCircle, Eye, BarChart3, Sparkles, Zap, MapPin, TrendingUp
} from 'lucide-react'

// --- Constants ---
const MANAGER_AGENT_ID = '69954ec998f6141c6e4687fb'
const EMAIL_AGENT_ID = '69954ee03a97c84ab256919e'
const RAG_ID = '69954e7f7049059138dd6015'

const STORAGE_KEY = 'client_expansion_clients'

// --- Types ---
interface NewsItem {
  headline: string
  summary: string
  relevance: string
}

interface StrategicInitiative {
  initiative: string
  description: string
  relevance_to_service: string
}

interface KeyDepartment {
  department: string
  relevance: string
}

interface CompanyOverview {
  company_summary: string
  industry: string
  headquarters: string
  employee_count: string
  recent_news: NewsItem[]
  strategic_initiatives: StrategicInitiative[]
  org_structure_insights: string
  key_departments: KeyDepartment[]
  technology_stack: string
  market_position: string
}

interface ContactRecommendation {
  name: string
  title: string
  department: string
  relevance_score: number
  reasoning_summary: string
  decision_authority: string
  departmental_relevance: string
  budget_control: string
  organizational_influence: string
  relationship_strength: string
  approach_strategy: string
}

interface ContactRecommendations {
  contacts: ContactRecommendation[]
  analysis_summary: string
}

interface OutreachDraft {
  subject_line: string
  email_body: string
  key_talking_points: string[]
  personalization_elements: string[]
  call_to_action: string
}

interface ExpansionStrategyResponse {
  company_overview: CompanyOverview
  contact_recommendations: ContactRecommendations
  outreach_draft: OutreachDraft
}

interface ClientDocument {
  name: string
  size: number
  type: string
}

interface ClientData {
  id: string
  companyName: string
  country: string
  currentService: string
  targetService: string
  documents: ClientDocument[]
  status: 'ready' | 'analyzing' | 'draft_ready' | 'outreach_sent'
  lastUpdated: string
  analysisResults?: ExpansionStrategyResponse
}

// --- Sample Data ---
const SAMPLE_CLIENTS: ClientData[] = [
  {
    id: 'sample-1',
    companyName: 'Acme Corporation',
    country: 'United States',
    currentService: 'Cloud Infrastructure',
    targetService: 'AI/ML Platform Services',
    documents: [{ name: 'acme-proposal.pdf', size: 245000, type: 'application/pdf' }],
    status: 'draft_ready',
    lastUpdated: '2025-02-15',
    analysisResults: {
      company_overview: {
        company_summary: 'Acme Corporation is a Fortune 500 technology company specializing in enterprise cloud solutions. Founded in 1998, they have grown to serve over 10,000 enterprise clients globally with a focus on digital transformation and cloud-native architectures.',
        industry: 'Enterprise Technology & Cloud Services',
        headquarters: 'San Francisco, CA',
        employee_count: '12,500+',
        recent_news: [
          { headline: 'Acme Launches New AI Integration Platform', summary: 'Acme announced a new AI integration platform aimed at enterprise customers looking to embed machine learning into existing workflows.', relevance: 'High - directly aligns with our AI/ML platform services offering' },
          { headline: 'Q4 Revenue Exceeds Expectations', summary: 'Acme reported Q4 revenue of $2.1B, beating analyst estimates by 8%, driven by cloud services growth.', relevance: 'Medium - indicates budget availability and growth mindset' },
          { headline: 'Partnership with Major Cloud Provider', summary: 'Acme entered a strategic partnership with a leading cloud provider to expand their multi-cloud capabilities.', relevance: 'High - shows openness to technology partnerships' }
        ],
        strategic_initiatives: [
          { initiative: 'AI-First Transformation', description: 'Company-wide initiative to embed AI capabilities across all product lines by 2026.', relevance_to_service: 'Directly aligned - our AI/ML platform can accelerate this initiative' },
          { initiative: 'Customer Success Platform 2.0', description: 'Rebuilding the customer success platform with predictive analytics and automated recommendations.', relevance_to_service: 'Strong fit - ML models for churn prediction and upsell recommendations' }
        ],
        org_structure_insights: 'Matrix organization with product-led growth teams. Technology decisions are made jointly by CTO office and individual product VPs. Budget approval requires VP-level sign-off for deals over $500K.',
        key_departments: [
          { department: 'AI & Data Science', relevance: 'Primary target - owns ML infrastructure decisions' },
          { department: 'Product Engineering', relevance: 'Secondary - needs ML capabilities for product features' },
          { department: 'Customer Success', relevance: 'Tertiary - end user of predictive analytics tools' }
        ],
        technology_stack: 'AWS, Kubernetes, Python, TensorFlow, Apache Spark, PostgreSQL, Redis, React',
        market_position: 'Top 5 enterprise cloud solutions provider with strong presence in North America and expanding into EMEA. Known for reliability and enterprise-grade security.'
      },
      contact_recommendations: {
        contacts: [
          {
            name: 'Dr. Sarah Chen',
            title: 'VP of AI & Data Science',
            department: 'AI & Data Science',
            relevance_score: 95,
            reasoning_summary: 'Direct decision-maker for AI/ML platform investments with budget authority and strategic mandate to expand AI capabilities.',
            decision_authority: 'Final decision-maker for AI/ML platform purchases up to $2M',
            departmental_relevance: 'Leads the team that would directly use and benefit from our platform',
            budget_control: 'Controls $15M annual technology budget for AI initiatives',
            organizational_influence: 'Reports directly to CTO, member of technology steering committee',
            relationship_strength: 'No existing relationship - cold outreach needed',
            approach_strategy: 'Lead with technical depth and ROI metrics from similar enterprise deployments. Reference their AI-First initiative.'
          },
          {
            name: 'Michael Torres',
            title: 'Director of Product Engineering',
            department: 'Product Engineering',
            relevance_score: 82,
            reasoning_summary: 'Key influencer who needs ML capabilities embedded in product features. Can champion the solution internally.',
            decision_authority: 'Recommender with strong influence on technology stack decisions',
            departmental_relevance: 'His team needs to integrate ML models into customer-facing products',
            budget_control: 'Shared budget authority with VP Engineering for tool purchases',
            organizational_influence: 'Respected technical leader, influences cross-functional technology decisions',
            relationship_strength: 'Attended our webinar last quarter - warm lead',
            approach_strategy: 'Focus on developer experience, API quality, and integration ease. Reference his webinar attendance.'
          },
          {
            name: 'Lisa Park',
            title: 'Head of Customer Success',
            department: 'Customer Success',
            relevance_score: 68,
            reasoning_summary: 'End user of predictive analytics tools with strong internal advocacy potential for tools that reduce churn.',
            decision_authority: 'Influencer - can build business case for predictive analytics investment',
            departmental_relevance: 'Would be primary user of churn prediction and recommendation models',
            budget_control: 'No direct technology budget, but can secure funding through ROI business case',
            organizational_influence: 'Strong voice in executive meetings, known for data-driven advocacy',
            relationship_strength: 'No existing relationship',
            approach_strategy: 'Lead with customer success KPI improvements and churn reduction case studies.'
          }
        ],
        analysis_summary: 'Acme Corporation presents a high-value expansion opportunity. Their AI-First Transformation initiative creates strong alignment with our platform services. Dr. Sarah Chen is the recommended primary contact given her direct authority over AI/ML investments. A multi-threaded approach targeting all three contacts would maximize success probability.'
      },
      outreach_draft: {
        subject_line: 'Accelerating Acme\'s AI-First Transformation with Enterprise ML Platform',
        email_body: 'Dear Dr. Chen,\n\nI noticed Acme Corporation\'s exciting AI-First Transformation initiative and wanted to reach out regarding how our enterprise ML platform could help accelerate your timeline.\n\nOur platform has helped companies similar to Acme reduce ML model deployment time by 60% while maintaining enterprise-grade security and compliance standards. Given your team\'s focus on embedding AI across all product lines, I believe there are several areas where we could add immediate value:\n\n1. **Automated ML Pipeline Management** - Streamline your model training and deployment workflows\n2. **Enterprise Feature Store** - Centralize feature engineering across your AI & Data Science and Product Engineering teams\n3. **Predictive Analytics Templates** - Pre-built models for customer success use cases like churn prediction\n\nI\'d love to schedule a 30-minute technical deep dive to explore how our platform aligns with your specific infrastructure requirements. Would next Tuesday or Wednesday work for your schedule?\n\nBest regards',
        key_talking_points: [
          'AI-First Transformation initiative alignment',
          '60% reduction in ML model deployment time',
          'Enterprise-grade security compliance',
          'Cross-team feature store capability',
          'Pre-built predictive analytics templates'
        ],
        personalization_elements: [
          'Referenced AI-First Transformation initiative',
          'Addressed multi-department ML needs (AI & DS, Product Eng, Customer Success)',
          'Aligned with enterprise security requirements',
          'Suggested specific meeting times for actionability'
        ],
        call_to_action: 'Schedule a 30-minute technical deep dive'
      }
    }
  },
  {
    id: 'sample-2',
    companyName: 'Nexus Technologies',
    country: 'Germany',
    currentService: 'Data Analytics',
    targetService: 'Real-time Streaming Analytics',
    documents: [],
    status: 'ready',
    lastUpdated: '2025-02-14'
  },
  {
    id: 'sample-3',
    companyName: 'Pacific Retail Group',
    country: 'Australia',
    currentService: 'CRM Platform',
    targetService: 'AI-Powered Customer Insights',
    documents: [{ name: 'pacific-contract.docx', size: 180000, type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }],
    status: 'outreach_sent',
    lastUpdated: '2025-02-10'
  }
]

// --- Helpers ---
function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getStatusBadge(status: string) {
  switch (status) {
    case 'ready':
      return <Badge variant="secondary" className="bg-secondary text-secondary-foreground">Ready</Badge>
    case 'analyzing':
      return <Badge className="bg-amber-100 text-amber-800 border-amber-200"><Loader2 className="h-3 w-3 mr-1 animate-spin" />Analyzing</Badge>
    case 'draft_ready':
      return <Badge className="bg-blue-100 text-blue-800 border-blue-200"><FileText className="h-3 w-3 mr-1" />Draft Ready</Badge>
    case 'outreach_sent':
      return <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200"><Check className="h-3 w-3 mr-1" />Sent</Badge>
    default:
      return <Badge variant="secondary">{status}</Badge>
  }
}

// --- Sidebar Component ---
function AppSidebar({ currentView, onNavigate }: { currentView: string; onNavigate: (view: string) => void }) {
  return (
    <div className="w-64 min-h-screen bg-card border-r border-border flex flex-col">
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
            <TrendingUp className="h-5 w-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-foreground text-sm tracking-wide">Client Expansion</h1>
            <p className="text-xs text-muted-foreground">Assistant</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        <button
          onClick={() => onNavigate('dashboard')}
          className={cn(
            'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200',
            currentView === 'dashboard'
              ? 'bg-primary text-primary-foreground shadow-md'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          )}
        >
          <Home className="h-4 w-4" />
          Dashboard
        </button>
        <button
          onClick={() => onNavigate('settings')}
          className={cn(
            'w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200',
            currentView === 'settings'
              ? 'bg-primary text-primary-foreground shadow-md'
              : 'text-muted-foreground hover:bg-secondary hover:text-foreground'
          )}
        >
          <Settings className="h-4 w-4" />
          Settings
        </button>
      </nav>
      <div className="p-4 border-t border-border/50">
        <Card className="bg-secondary/50 border-border/30">
          <CardContent className="p-3">
            <div className="flex items-center gap-2 mb-2">
              <Sparkles className="h-4 w-4 text-accent" />
              <span className="text-xs font-semibold text-foreground">Powered by AI</span>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">Multi-agent system for research, contact identification, and outreach.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

// --- Contact Detail Row ---
function ContactDetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">{label}</span>
      <p className="text-sm text-foreground">{value ?? 'N/A'}</p>
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  // --- State ---
  const [currentView, setCurrentView] = useState<string>('dashboard')
  const [clients, setClients] = useState<ClientData[]>([])
  const [selectedClient, setSelectedClient] = useState<ClientData | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [showSampleData, setShowSampleData] = useState(false)
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [showActivityPanel, setShowActivityPanel] = useState(false)

  // Add Client Form
  const [newClient, setNewClient] = useState({
    companyName: '',
    country: '',
    currentService: '',
    targetService: ''
  })
  const [newClientDocs, setNewClientDocs] = useState<File[]>([])
  const [docUploading, setDocUploading] = useState(false)
  const [formError, setFormError] = useState('')

  // Analysis State
  const [analysisLoading, setAnalysisLoading] = useState(false)
  const [analysisStep, setAnalysisStep] = useState('')
  const [analysisError, setAnalysisError] = useState('')

  // Outreach Editor State
  const [selectedContactIdx, setSelectedContactIdx] = useState(0)
  const [recipientEmail, setRecipientEmail] = useState('')
  const [editSubject, setEditSubject] = useState('')
  const [editBody, setEditBody] = useState('')
  const [sendingEmail, setSendingEmail] = useState(false)
  const [emailStatus, setEmailStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null)

  // Settings State
  const [kbDocuments, setKbDocuments] = useState<any[]>([])
  const [kbLoading, setKbLoading] = useState(false)
  const [kbUploadFile, setKbUploadFile] = useState<File | null>(null)
  const [kbUploadStatus, setKbUploadStatus] = useState<string>('')
  const [kbDeleteStatus, setKbDeleteStatus] = useState<string>('')

  // Contact expand state
  const [expandedContact, setExpandedContact] = useState<number | null>(null)

  // Agent activity
  const [sessionId, setSessionId] = useState<string | null>(null)
  const agentActivity = useLyzrAgentEvents(sessionId)

  // --- localStorage Persistence ---
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setClients(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    if (clients.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(clients))
      } catch {
        // ignore
      }
    }
  }, [clients])

  // --- Derived data ---
  const displayClients = showSampleData ? [...SAMPLE_CLIENTS, ...clients] : clients
  const filteredClients = displayClients.filter(c => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      (c.companyName?.toLowerCase() ?? '').includes(q) ||
      (c.country?.toLowerCase() ?? '').includes(q) ||
      (c.currentService?.toLowerCase() ?? '').includes(q) ||
      (c.targetService?.toLowerCase() ?? '').includes(q)
    )
  })

  // --- Handlers ---
  const handleAddClient = async () => {
    setFormError('')
    if (!newClient.companyName.trim() || !newClient.country.trim() || !newClient.currentService.trim() || !newClient.targetService.trim()) {
      setFormError('Please fill in all required fields.')
      return
    }

    const clientDocs: ClientDocument[] = []

    // Upload docs to KB if any
    if (newClientDocs.length > 0) {
      setDocUploading(true)
      for (const file of newClientDocs) {
        const uploadResult = await uploadAndTrainDocument(RAG_ID, file)
        if (uploadResult.success) {
          clientDocs.push({ name: file.name, size: file.size, type: file.type })
        }
      }
      setDocUploading(false)
    }

    const client: ClientData = {
      id: generateId(),
      companyName: newClient.companyName.trim(),
      country: newClient.country.trim(),
      currentService: newClient.currentService.trim(),
      targetService: newClient.targetService.trim(),
      documents: clientDocs,
      status: 'ready',
      lastUpdated: new Date().toISOString().split('T')[0]
    }

    setClients(prev => [...prev, client])
    setNewClient({ companyName: '', country: '', currentService: '', targetService: '' })
    setNewClientDocs([])
    setAddDialogOpen(false)
  }

  const handleDeleteClient = (id: string) => {
    setClients(prev => prev.filter(c => c.id !== id))
    if (selectedClient?.id === id) {
      setSelectedClient(null)
      setCurrentView('dashboard')
    }
  }

  const handleSelectClient = (client: ClientData) => {
    setSelectedClient(client)
    setCurrentView('client-details')
    setAnalysisError('')
    setEmailStatus(null)
    setExpandedContact(null)
    // Load outreach data if results exist
    if (client.analysisResults?.outreach_draft) {
      setEditSubject(client.analysisResults.outreach_draft.subject_line ?? '')
      setEditBody(client.analysisResults.outreach_draft.email_body ?? '')
      setSelectedContactIdx(0)
      setRecipientEmail('')
    } else {
      setEditSubject('')
      setEditBody('')
      setSelectedContactIdx(0)
      setRecipientEmail('')
    }
  }

  const handleAnalyze = async () => {
    if (!selectedClient) return
    setAnalysisLoading(true)
    setAnalysisError('')
    setAnalysisStep('Researching company background...')
    setEmailStatus(null)

    // Update client status
    const updateClientStatus = (status: ClientData['status'], results?: ExpansionStrategyResponse) => {
      const updater = (prev: ClientData[]) => prev.map(c => {
        if (c.id === selectedClient.id) {
          const updated = { ...c, status, lastUpdated: new Date().toISOString().split('T')[0] }
          if (results) updated.analysisResults = results
          return updated
        }
        return c
      })

      setClients(updater)
      if (results) {
        setSelectedClient(prev => prev ? { ...prev, status, analysisResults: results, lastUpdated: new Date().toISOString().split('T')[0] } : prev)
      } else {
        setSelectedClient(prev => prev ? { ...prev, status, lastUpdated: new Date().toISOString().split('T')[0] } : prev)
      }
    }

    updateClientStatus('analyzing')

    // Start agent activity tracking
    agentActivity.setProcessing(true)

    try {
      const message = `Analyze the company "${selectedClient.companyName}" based in ${selectedClient.country}. They are currently using our "${selectedClient.currentService}" service and we want to expand to sell them "${selectedClient.targetService}". Please provide a comprehensive company overview, identify the best contacts to approach, and draft a personalized outreach email.`

      setAnalysisStep('Identifying key contacts...')

      const result = await callAIAgent(message, MANAGER_AGENT_ID)

      // Capture session ID for activity tracking
      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      setAnalysisStep('Generating outreach strategy...')

      if (result.success && result?.response?.status === 'success') {
        let data = result.response.result
        if (typeof data === 'string') {
          data = parseLLMJson(data)
        }
        if (data?.result) data = data.result

        const parsed = data as ExpansionStrategyResponse

        if (parsed?.company_overview || parsed?.contact_recommendations || parsed?.outreach_draft) {
          updateClientStatus('draft_ready', parsed)
          // Set editor fields
          setEditSubject(parsed?.outreach_draft?.subject_line ?? '')
          setEditBody(parsed?.outreach_draft?.email_body ?? '')
          setSelectedContactIdx(0)
          setRecipientEmail('')
        } else {
          setAnalysisError('Unexpected response format from analysis agent. Please try again.')
          updateClientStatus('ready')
        }
      } else {
        setAnalysisError(result?.response?.message ?? result?.error ?? 'Analysis failed. Please try again.')
        updateClientStatus('ready')
      }
    } catch (err: any) {
      setAnalysisError(err?.message ?? 'An unexpected error occurred during analysis.')
      updateClientStatus('ready')
    } finally {
      setAnalysisLoading(false)
      setAnalysisStep('')
      agentActivity.setProcessing(false)
    }
  }

  const handleSendEmail = async () => {
    if (!recipientEmail.trim() || !editSubject.trim() || !editBody.trim()) {
      setEmailStatus({ type: 'error', message: 'Please fill in recipient email, subject, and email body.' })
      return
    }

    setSendingEmail(true)
    setEmailStatus(null)
    agentActivity.setProcessing(true)

    try {
      const message = `Send email to ${recipientEmail.trim()} with subject "${editSubject.trim()}" and body: ${editBody.trim()}`
      const result = await callAIAgent(message, EMAIL_AGENT_ID)

      if (result?.session_id) {
        setSessionId(result.session_id)
      }

      if (result.success) {
        const contacts = Array.isArray(selectedClient?.analysisResults?.contact_recommendations?.contacts)
          ? selectedClient.analysisResults.contact_recommendations.contacts
          : []
        const contactName = contacts[selectedContactIdx]?.name ?? recipientEmail
        setEmailStatus({ type: 'success', message: `Email sent successfully to ${contactName} (${recipientEmail})!` })

        // Update client status
        setClients(prev => prev.map(c =>
          c.id === selectedClient?.id ? { ...c, status: 'outreach_sent' as const, lastUpdated: new Date().toISOString().split('T')[0] } : c
        ))
        setSelectedClient(prev => prev ? { ...prev, status: 'outreach_sent' as const } : prev)
      } else {
        setEmailStatus({ type: 'error', message: result?.response?.message ?? result?.error ?? 'Failed to send email.' })
      }
    } catch (err: any) {
      setEmailStatus({ type: 'error', message: err?.message ?? 'An unexpected error occurred while sending the email.' })
    } finally {
      setSendingEmail(false)
      agentActivity.setProcessing(false)
    }
  }

  const handleRegenerate = async () => {
    await handleAnalyze()
  }

  const handleContactChange = (value: string) => {
    const idx = parseInt(value, 10)
    if (isNaN(idx)) return
    setSelectedContactIdx(idx)
    setRecipientEmail('')
    // Reuse existing draft but user can edit
    // Keep current subject/body as they may have edited it
  }

  // Settings KB functions
  const loadKbDocuments = useCallback(async () => {
    setKbLoading(true)
    try {
      const result = await getDocuments(RAG_ID)
      if (result.success && Array.isArray(result.documents)) {
        setKbDocuments(result.documents)
      }
    } catch {
      // ignore
    }
    setKbLoading(false)
  }, [])

  const handleKbUpload = async () => {
    if (!kbUploadFile) return
    setKbLoading(true)
    setKbUploadStatus('')
    try {
      const result = await uploadAndTrainDocument(RAG_ID, kbUploadFile)
      if (result.success) {
        setKbUploadStatus('Document uploaded and training started successfully.')
        setKbUploadFile(null)
        await loadKbDocuments()
      } else {
        setKbUploadStatus(result.error ?? 'Upload failed.')
      }
    } catch {
      setKbUploadStatus('Upload failed unexpectedly.')
    }
    setKbLoading(false)
  }

  const handleKbDelete = async (fileName: string) => {
    setKbDeleteStatus('')
    setKbLoading(true)
    try {
      const result = await deleteDocuments(RAG_ID, [fileName])
      if (result.success) {
        setKbDeleteStatus(`"${fileName}" deleted successfully.`)
        await loadKbDocuments()
      } else {
        setKbDeleteStatus(result.error ?? 'Delete failed.')
      }
    } catch {
      setKbDeleteStatus('Delete failed unexpectedly.')
    }
    setKbLoading(false)
  }

  // Load KB docs when settings opens
  useEffect(() => {
    if (currentView === 'settings') {
      loadKbDocuments()
    }
  }, [currentView, loadKbDocuments])

  // File input ref for doc upload
  const fileInputRef = useRef<HTMLInputElement>(null)
  const kbFileInputRef = useRef<HTMLInputElement>(null)

  // --- RENDER ---
  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <AppSidebar currentView={currentView} onNavigate={(v) => { setCurrentView(v); setSelectedClient(null) }} />

      {/* Main content area */}
      <div className="flex-1 flex flex-col min-h-screen">
        {/* Top bar */}
        <header className="h-16 border-b border-border/50 bg-card flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-3">
            {currentView === 'client-details' && (
              <Button variant="ghost" size="icon" onClick={() => { setCurrentView('dashboard'); setSelectedClient(null) }}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <h2 className="text-lg font-semibold text-foreground">
              {currentView === 'dashboard' && 'Dashboard'}
              {currentView === 'client-details' && (selectedClient?.companyName ?? 'Client Details')}
              {currentView === 'settings' && 'Settings'}
            </h2>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground">Sample Data</Label>
              <Switch id="sample-toggle" checked={showSampleData} onCheckedChange={setShowSampleData} />
            </div>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" onClick={() => setShowActivityPanel(prev => !prev)} className={cn(showActivityPanel && 'bg-primary text-primary-foreground')}>
                    <Eye className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Agent Activity</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </header>

        <div className="flex flex-1 overflow-hidden">
          {/* Main panel */}
          <div className="flex-1 overflow-y-auto">
            {/* ===================== DASHBOARD ===================== */}
            {currentView === 'dashboard' && (
              <div className="p-6">
                {/* Stats Row */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <Card className="bg-card">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Building2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-foreground">{displayClients.length}</p>
                        <p className="text-xs text-muted-foreground">Total Clients</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-blue-100 flex items-center justify-center">
                        <FileText className="h-5 w-5 text-blue-700" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-foreground">{displayClients.filter(c => c.status === 'draft_ready').length}</p>
                        <p className="text-xs text-muted-foreground">Drafts Ready</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                        <Mail className="h-5 w-5 text-emerald-700" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-foreground">{displayClients.filter(c => c.status === 'outreach_sent').length}</p>
                        <p className="text-xs text-muted-foreground">Outreach Sent</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="bg-card">
                    <CardContent className="p-4 flex items-center gap-3">
                      <div className="h-10 w-10 rounded-lg bg-amber-100 flex items-center justify-center">
                        <Zap className="h-5 w-5 text-amber-700" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-foreground">{displayClients.filter(c => c.status === 'ready').length}</p>
                        <p className="text-xs text-muted-foreground">Ready to Analyze</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Search + Add */}
                <div className="flex items-center gap-3 mb-4">
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search clients by name, country, or service..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 bg-card"
                    />
                  </div>
                  <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Client
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-lg bg-card">
                      <DialogHeader>
                        <DialogTitle className="text-foreground">Add New Client</DialogTitle>
                        <DialogDescription className="text-muted-foreground">Enter client details to begin expansion analysis.</DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        {formError && (
                          <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                            <AlertCircle className="h-4 w-4 shrink-0" />
                            {formError}
                          </div>
                        )}
                        <div>
                          <Label htmlFor="company-name">Company Name *</Label>
                          <Input
                            id="company-name"
                            placeholder="e.g. Acme Corporation"
                            value={newClient.companyName}
                            onChange={(e) => setNewClient(prev => ({ ...prev, companyName: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="country">Country *</Label>
                          <Input
                            id="country"
                            placeholder="e.g. United States"
                            value={newClient.country}
                            onChange={(e) => setNewClient(prev => ({ ...prev, country: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="current-service">Current Service *</Label>
                          <Input
                            id="current-service"
                            placeholder="e.g. Cloud Infrastructure"
                            value={newClient.currentService}
                            onChange={(e) => setNewClient(prev => ({ ...prev, currentService: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="target-service">Target Service *</Label>
                          <Input
                            id="target-service"
                            placeholder="e.g. AI/ML Platform Services"
                            value={newClient.targetService}
                            onChange={(e) => setNewClient(prev => ({ ...prev, targetService: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label>Documents (Optional)</Label>
                          <p className="text-xs text-muted-foreground mb-2">Upload proposals, contracts, or pitch decks (PDF, DOCX, TXT).</p>
                          <div
                            className="border-2 border-dashed border-border/50 rounded-lg p-6 text-center cursor-pointer hover:border-primary/50 transition-colors"
                            onClick={() => fileInputRef.current?.click()}
                            onDragOver={(e) => e.preventDefault()}
                            onDrop={(e) => {
                              e.preventDefault()
                              const files = Array.from(e.dataTransfer.files)
                              setNewClientDocs(prev => [...prev, ...files])
                            }}
                          >
                            <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                            <p className="text-sm text-muted-foreground">Drop files here or click to browse</p>
                            <p className="text-xs text-muted-foreground mt-1">PDF, DOCX, TXT accepted</p>
                          </div>
                          <input
                            ref={fileInputRef}
                            type="file"
                            className="hidden"
                            accept=".pdf,.docx,.txt"
                            multiple
                            onChange={(e) => {
                              const files = Array.from(e.target.files ?? [])
                              setNewClientDocs(prev => [...prev, ...files])
                            }}
                          />
                          {newClientDocs.length > 0 && (
                            <div className="mt-3 space-y-2">
                              {newClientDocs.map((f, i) => (
                                <div key={i} className="flex items-center justify-between p-2 bg-secondary/50 rounded-lg">
                                  <div className="flex items-center gap-2">
                                    <FileText className="h-4 w-4 text-muted-foreground" />
                                    <span className="text-sm text-foreground truncate max-w-[200px]">{f.name}</span>
                                    <span className="text-xs text-muted-foreground">{formatFileSize(f.size)}</span>
                                  </div>
                                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setNewClientDocs(prev => prev.filter((_, idx) => idx !== i))}>
                                    <X className="h-3 w-3" />
                                  </Button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => { setAddDialogOpen(false); setFormError('') }}>Cancel</Button>
                        <Button onClick={handleAddClient} disabled={docUploading} className="bg-primary text-primary-foreground">
                          {docUploading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Uploading...</> : 'Save Client'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                {/* Client Table */}
                {filteredClients.length === 0 ? (
                  <Card className="bg-card">
                    <CardContent className="p-12 text-center">
                      <div className="h-16 w-16 rounded-full bg-secondary mx-auto mb-4 flex items-center justify-center">
                        <Building2 className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">No Clients Yet</h3>
                      <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">Add your first client to start generating expansion strategies with AI-powered research, contact identification, and personalized outreach.</p>
                      <Button onClick={() => setAddDialogOpen(true)} className="bg-primary text-primary-foreground">
                        <Plus className="h-4 w-4 mr-2" />
                        Add Your First Client
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <Card className="bg-card overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-secondary/30">
                          <TableHead className="font-semibold">Company Name</TableHead>
                          <TableHead className="font-semibold">Country</TableHead>
                          <TableHead className="font-semibold">Current Service</TableHead>
                          <TableHead className="font-semibold">Target Service</TableHead>
                          <TableHead className="font-semibold">Status</TableHead>
                          <TableHead className="font-semibold">Last Updated</TableHead>
                          <TableHead className="font-semibold w-12"></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredClients.map((client) => (
                          <TableRow
                            key={client.id}
                            className="cursor-pointer hover:bg-secondary/20 transition-colors"
                            onClick={() => handleSelectClient(client)}
                          >
                            <TableCell className="font-medium text-foreground">
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-primary" />
                                {client.companyName}
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Globe className="h-3 w-3" />
                                {client.country}
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">{client.currentService}</TableCell>
                            <TableCell className="text-foreground font-medium">{client.targetService}</TableCell>
                            <TableCell>{getStatusBadge(client.status)}</TableCell>
                            <TableCell className="text-muted-foreground text-sm">{client.lastUpdated}</TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={(e) => { e.stopPropagation(); handleDeleteClient(client.id) }}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </Card>
                )}

                {/* Agent Info */}
                <Card className="mt-6 bg-card">
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="h-4 w-4 text-accent" />
                      <span className="text-sm font-semibold text-foreground">AI Agents</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
                        <div className="h-2 w-2 rounded-full bg-emerald-500" />
                        <div>
                          <p className="text-xs font-semibold text-foreground">Expansion Strategy Manager</p>
                          <p className="text-xs text-muted-foreground">Orchestrates research, contacts, and outreach</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 p-2 rounded-lg bg-secondary/30">
                        <div className="h-2 w-2 rounded-full bg-emerald-500" />
                        <div>
                          <p className="text-xs font-semibold text-foreground">Email Delivery Agent</p>
                          <p className="text-xs text-muted-foreground">Sends approved outreach via Gmail</p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* ===================== CLIENT DETAILS ===================== */}
            {currentView === 'client-details' && selectedClient && (
              <div className="p-6">
                {/* Client Header */}
                <Card className="bg-card mb-6">
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4">
                        <div className="h-14 w-14 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="h-7 w-7 text-primary" />
                        </div>
                        <div>
                          <h2 className="text-xl font-bold text-foreground mb-1">{selectedClient.companyName}</h2>
                          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                            <span className="flex items-center gap-1"><Globe className="h-3 w-3" />{selectedClient.country}</span>
                            <Separator orientation="vertical" className="h-4" />
                            <span className="flex items-center gap-1"><Briefcase className="h-3 w-3" />{selectedClient.currentService}</span>
                            <Separator orientation="vertical" className="h-4" />
                            <span className="flex items-center gap-1"><TrendingUp className="h-3 w-3 text-accent" />{selectedClient.targetService}</span>
                          </div>
                          <div className="flex items-center gap-3 mt-2">
                            {getStatusBadge(selectedClient.status)}
                            {selectedClient.documents.length > 0 && (
                              <Badge variant="outline" className="text-xs"><FileText className="h-3 w-3 mr-1" />{selectedClient.documents.length} doc(s)</Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <Button
                        onClick={handleAnalyze}
                        disabled={analysisLoading}
                        className="bg-primary text-primary-foreground hover:bg-primary/90"
                      >
                        {analysisLoading ? (
                          <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Analyzing...</>
                        ) : selectedClient.analysisResults ? (
                          <><RefreshCw className="h-4 w-4 mr-2" />Re-Analyze</>
                        ) : (
                          <><Sparkles className="h-4 w-4 mr-2" />Analyze &amp; Generate Outreach</>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                {/* Analysis Error */}
                {analysisError && (
                  <div className="flex items-center gap-2 p-4 rounded-lg bg-destructive/10 text-destructive mb-6 text-sm">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    {analysisError}
                  </div>
                )}

                {/* Loading State */}
                {analysisLoading && (
                  <div className="space-y-4 mb-6">
                    <Card className="bg-card">
                      <CardContent className="p-6">
                        <div className="flex items-center gap-3 mb-4">
                          <Loader2 className="h-5 w-5 animate-spin text-primary" />
                          <p className="text-sm font-medium text-foreground">{analysisStep}</p>
                        </div>
                        <div className="space-y-3">
                          <Skeleton className="h-4 w-3/4" />
                          <Skeleton className="h-4 w-1/2" />
                          <Skeleton className="h-4 w-2/3" />
                          <Skeleton className="h-20 w-full" />
                        </div>
                      </CardContent>
                    </Card>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card className="bg-card">
                        <CardContent className="p-6">
                          <Skeleton className="h-5 w-40 mb-4" />
                          <div className="space-y-3">
                            <Skeleton className="h-16 w-full" />
                            <Skeleton className="h-16 w-full" />
                          </div>
                        </CardContent>
                      </Card>
                      <Card className="bg-card">
                        <CardContent className="p-6">
                          <Skeleton className="h-5 w-40 mb-4" />
                          <div className="space-y-3">
                            <Skeleton className="h-8 w-full" />
                            <Skeleton className="h-32 w-full" />
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}

                {/* Analysis Results */}
                {!analysisLoading && selectedClient.analysisResults && (() => {
                  const results = selectedClient.analysisResults
                  const overview = results?.company_overview
                  const contactRecs = results?.contact_recommendations
                  const contacts = Array.isArray(contactRecs?.contacts) ? contactRecs.contacts : []
                  const draft = results?.outreach_draft
                  const newsItems = Array.isArray(overview?.recent_news) ? overview.recent_news : []
                  const strategicInitiatives = Array.isArray(overview?.strategic_initiatives) ? overview.strategic_initiatives : []
                  const keyDepts = Array.isArray(overview?.key_departments) ? overview.key_departments : []
                  const talkingPoints = Array.isArray(draft?.key_talking_points) ? draft.key_talking_points : []
                  const personElements = Array.isArray(draft?.personalization_elements) ? draft.personalization_elements : []

                  return (
                    <Tabs defaultValue="overview" className="space-y-4">
                      <TabsList className="bg-secondary/50">
                        <TabsTrigger value="overview" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                          <Building2 className="h-4 w-4 mr-2" />Company Overview
                        </TabsTrigger>
                        <TabsTrigger value="contacts" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                          <Users className="h-4 w-4 mr-2" />Contacts ({contacts.length})
                        </TabsTrigger>
                        <TabsTrigger value="outreach" className="data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                          <Mail className="h-4 w-4 mr-2" />Outreach Editor
                        </TabsTrigger>
                      </TabsList>

                      {/* --- Panel A: Company Overview --- */}
                      <TabsContent value="overview">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                          {/* Summary Card */}
                          <Card className="bg-card lg:col-span-2">
                            <CardHeader className="pb-3">
                              <CardTitle className="text-base flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-primary" />
                                Company Summary
                              </CardTitle>
                            </CardHeader>
                            <CardContent>
                              <div className="prose prose-sm max-w-none text-foreground">
                                {renderMarkdown(overview?.company_summary ?? '')}
                              </div>
                              <Separator className="my-4" />
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div className="p-3 rounded-lg bg-secondary/30">
                                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Industry</p>
                                  <p className="text-sm font-semibold text-foreground">{overview?.industry ?? 'N/A'}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-secondary/30">
                                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Headquarters</p>
                                  <p className="text-sm font-semibold text-foreground flex items-center gap-1"><MapPin className="h-3 w-3" />{overview?.headquarters ?? 'N/A'}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-secondary/30">
                                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Employees</p>
                                  <p className="text-sm font-semibold text-foreground flex items-center gap-1"><Users className="h-3 w-3" />{overview?.employee_count ?? 'N/A'}</p>
                                </div>
                                <div className="p-3 rounded-lg bg-secondary/30">
                                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider mb-1">Market Position</p>
                                  <p className="text-sm font-semibold text-foreground">{overview?.market_position ? (overview.market_position.length > 60 ? overview.market_position.slice(0, 60) + '...' : overview.market_position) : 'N/A'}</p>
                                </div>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Tech Stack + Org */}
                          <Card className="bg-card">
                            <CardHeader className="pb-3">
                              <CardTitle className="text-base flex items-center gap-2">
                                <Zap className="h-4 w-4 text-accent" />
                                Technology & Org
                              </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Technology Stack</p>
                                <p className="text-sm text-foreground">{overview?.technology_stack ?? 'N/A'}</p>
                              </div>
                              <Separator />
                              <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Org Structure</p>
                                <p className="text-sm text-foreground">{overview?.org_structure_insights ?? 'N/A'}</p>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Key Departments */}
                          {keyDepts.length > 0 && (
                            <Card className="bg-card">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <Briefcase className="h-4 w-4 text-primary" />
                                  Key Departments
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-3">
                                  {keyDepts.map((dept, i) => (
                                    <div key={i} className="p-3 rounded-lg bg-secondary/20 border border-border/30">
                                      <p className="text-sm font-semibold text-foreground">{dept.department ?? 'N/A'}</p>
                                      <p className="text-xs text-muted-foreground mt-1">{dept.relevance ?? ''}</p>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Strategic Initiatives */}
                          {strategicInitiatives.length > 0 && (
                            <Card className="bg-card">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <TrendingUp className="h-4 w-4 text-accent" />
                                  Strategic Initiatives
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-3">
                                  {strategicInitiatives.map((init, i) => (
                                    <div key={i} className="p-3 rounded-lg bg-secondary/20 border border-border/30">
                                      <p className="text-sm font-semibold text-foreground">{init.initiative ?? 'N/A'}</p>
                                      <p className="text-xs text-muted-foreground mt-1">{init.description ?? ''}</p>
                                      <Badge variant="outline" className="mt-2 text-xs">{init.relevance_to_service ?? ''}</Badge>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Recent News */}
                          {newsItems.length > 0 && (
                            <Card className="bg-card">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <Globe className="h-4 w-4 text-primary" />
                                  Recent News
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="space-y-3">
                                  {newsItems.map((news, i) => (
                                    <div key={i} className="p-3 rounded-lg bg-secondary/20 border border-border/30">
                                      <p className="text-sm font-semibold text-foreground">{news.headline ?? 'N/A'}</p>
                                      <p className="text-xs text-muted-foreground mt-1">{news.summary ?? ''}</p>
                                      <p className="text-xs text-accent mt-1 font-medium">{news.relevance ?? ''}</p>
                                    </div>
                                  ))}
                                </div>
                              </CardContent>
                            </Card>
                          )}

                          {/* Market Position (full) */}
                          {overview?.market_position && overview.market_position.length > 60 && (
                            <Card className="bg-card lg:col-span-3">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <BarChart3 className="h-4 w-4 text-primary" />
                                  Market Position
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <p className="text-sm text-foreground">{overview.market_position}</p>
                              </CardContent>
                            </Card>
                          )}
                        </div>
                      </TabsContent>

                      {/* --- Panel B: Contact Recommendations --- */}
                      <TabsContent value="contacts">
                        <div className="space-y-4">
                          {contacts.map((contact, idx) => (
                            <Card key={idx} className={cn('bg-card transition-all', idx === 0 && 'border-l-4 border-l-accent shadow-md')}>
                              <Collapsible open={expandedContact === idx} onOpenChange={(open) => setExpandedContact(open ? idx : null)}>
                                <div className="p-4">
                                  <div className="flex items-start justify-between">
                                    <div className="flex items-start gap-3 flex-1">
                                      <div className={cn('h-10 w-10 rounded-full flex items-center justify-center shrink-0 text-sm font-bold', idx === 0 ? 'bg-accent text-accent-foreground' : 'bg-secondary text-secondary-foreground')}>
                                        {idx === 0 ? <Star className="h-4 w-4" /> : `#${idx + 1}`}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <h4 className="font-semibold text-foreground">{contact.name ?? 'Unknown'}</h4>
                                          {idx === 0 && <Badge className="bg-accent text-accent-foreground text-xs">Top Pick</Badge>}
                                        </div>
                                        <p className="text-sm text-muted-foreground">{contact.title ?? ''} &middot; {contact.department ?? ''}</p>
                                        <p className="text-sm text-foreground mt-1">{contact.reasoning_summary ?? ''}</p>
                                        <div className="flex items-center gap-3 mt-2">
                                          <span className="text-xs text-muted-foreground font-medium">Relevance:</span>
                                          <div className="flex-1 max-w-[200px]">
                                            <Progress value={contact.relevance_score ?? 0} className="h-2" />
                                          </div>
                                          <span className="text-xs font-bold text-foreground">{contact.relevance_score ?? 0}%</span>
                                        </div>
                                      </div>
                                    </div>
                                    <CollapsibleTrigger asChild>
                                      <Button variant="ghost" size="icon" className="shrink-0">
                                        {expandedContact === idx ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                                      </Button>
                                    </CollapsibleTrigger>
                                  </div>
                                </div>
                                <CollapsibleContent>
                                  <Separator />
                                  <div className="p-4 bg-secondary/10">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                      <ContactDetailRow label="Decision Authority" value={contact.decision_authority ?? 'N/A'} />
                                      <ContactDetailRow label="Departmental Relevance" value={contact.departmental_relevance ?? 'N/A'} />
                                      <ContactDetailRow label="Budget Control" value={contact.budget_control ?? 'N/A'} />
                                      <ContactDetailRow label="Organizational Influence" value={contact.organizational_influence ?? 'N/A'} />
                                      <ContactDetailRow label="Relationship Strength" value={contact.relationship_strength ?? 'N/A'} />
                                    </div>
                                    <Separator className="my-4" />
                                    <div>
                                      <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Approach Strategy</span>
                                      <p className="text-sm text-foreground mt-1">{contact.approach_strategy ?? 'N/A'}</p>
                                    </div>
                                  </div>
                                </CollapsibleContent>
                              </Collapsible>
                            </Card>
                          ))}

                          {/* Analysis Summary */}
                          {contactRecs?.analysis_summary && (
                            <Card className="bg-card">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                  <BarChart3 className="h-4 w-4 text-primary" />
                                  Analysis Summary
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                {renderMarkdown(contactRecs.analysis_summary)}
                              </CardContent>
                            </Card>
                          )}
                        </div>
                      </TabsContent>

                      {/* --- Panel C: Outreach Editor --- */}
                      <TabsContent value="outreach">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                          {/* Email Editor */}
                          <Card className="bg-card lg:col-span-2">
                            <CardHeader className="pb-3">
                              <CardTitle className="text-base flex items-center gap-2">
                                <Mail className="h-4 w-4 text-primary" />
                                Compose Outreach Email
                              </CardTitle>
                              <CardDescription>Review and edit the AI-generated email before sending.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              {/* Contact Selector */}
                              <div>
                                <Label className="text-xs font-semibold">Contact</Label>
                                <Select value={String(selectedContactIdx)} onValueChange={handleContactChange}>
                                  <SelectTrigger className="bg-background">
                                    <SelectValue placeholder="Select a contact" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {contacts.map((c, i) => (
                                      <SelectItem key={i} value={String(i)}>
                                        {c.name ?? 'Unknown'} &mdash; {c.title ?? ''} ({c.relevance_score ?? 0}%)
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>

                              {/* Recipient Email */}
                              <div>
                                <Label htmlFor="recipient-email" className="text-xs font-semibold">Recipient Email *</Label>
                                <Input
                                  id="recipient-email"
                                  type="email"
                                  placeholder={contacts[selectedContactIdx]?.name ? `${contacts[selectedContactIdx].name.toLowerCase().replace(/\s+/g, '.')}@company.com` : 'recipient@company.com'}
                                  value={recipientEmail}
                                  onChange={(e) => setRecipientEmail(e.target.value)}
                                  className="bg-background"
                                />
                              </div>

                              {/* Subject */}
                              <div>
                                <Label htmlFor="email-subject" className="text-xs font-semibold">Subject *</Label>
                                <Input
                                  id="email-subject"
                                  placeholder="Email subject line"
                                  value={editSubject}
                                  onChange={(e) => setEditSubject(e.target.value)}
                                  className="bg-background"
                                />
                              </div>

                              {/* Body */}
                              <div>
                                <Label htmlFor="email-body" className="text-xs font-semibold">Email Body *</Label>
                                <Textarea
                                  id="email-body"
                                  placeholder="Email body content..."
                                  value={editBody}
                                  onChange={(e) => setEditBody(e.target.value)}
                                  rows={14}
                                  className="bg-background font-serif text-sm leading-relaxed"
                                />
                              </div>

                              {/* Status Messages */}
                              {emailStatus && (
                                <div className={cn('flex items-center gap-2 p-3 rounded-lg text-sm', emailStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-destructive/10 text-destructive')}>
                                  {emailStatus.type === 'success' ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
                                  {emailStatus.message}
                                </div>
                              )}

                              {/* Action Buttons */}
                              <div className="flex items-center gap-3 pt-2">
                                <Button
                                  variant="outline"
                                  onClick={handleRegenerate}
                                  disabled={analysisLoading}
                                >
                                  {analysisLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-2" />}
                                  Regenerate
                                </Button>
                                <Button
                                  onClick={handleSendEmail}
                                  disabled={sendingEmail || !recipientEmail.trim() || !editSubject.trim() || !editBody.trim()}
                                  className="bg-primary text-primary-foreground hover:bg-primary/90"
                                >
                                  {sendingEmail ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Sending...</> : <><Send className="h-4 w-4 mr-2" />Approve &amp; Send</>}
                                </Button>
                              </div>
                            </CardContent>
                          </Card>

                          {/* Sidebar info */}
                          <div className="space-y-4">
                            {/* Talking Points */}
                            <Card className="bg-card">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                  <Sparkles className="h-4 w-4 text-accent" />
                                  Key Talking Points
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <div className="flex flex-wrap gap-2">
                                  {talkingPoints.map((tp, i) => (
                                    <Badge key={i} variant="secondary" className="text-xs">{tp}</Badge>
                                  ))}
                                  {talkingPoints.length === 0 && <p className="text-xs text-muted-foreground">No talking points available.</p>}
                                </div>
                              </CardContent>
                            </Card>

                            {/* Personalization */}
                            <Card className="bg-card">
                              <CardHeader className="pb-3">
                                <CardTitle className="text-sm flex items-center gap-2">
                                  <UserPlus className="h-4 w-4 text-primary" />
                                  Personalization
                                </CardTitle>
                              </CardHeader>
                              <CardContent>
                                <ul className="space-y-2">
                                  {personElements.map((pe, i) => (
                                    <li key={i} className="flex items-start gap-2 text-xs text-foreground">
                                      <Check className="h-3 w-3 mt-0.5 text-emerald-600 shrink-0" />
                                      {pe}
                                    </li>
                                  ))}
                                  {personElements.length === 0 && <p className="text-xs text-muted-foreground">No personalization data.</p>}
                                </ul>
                              </CardContent>
                            </Card>

                            {/* CTA */}
                            {draft?.call_to_action && (
                              <Card className="bg-card">
                                <CardHeader className="pb-3">
                                  <CardTitle className="text-sm flex items-center gap-2">
                                    <Zap className="h-4 w-4 text-accent" />
                                    Call to Action
                                  </CardTitle>
                                </CardHeader>
                                <CardContent>
                                  <p className="text-sm text-foreground font-medium">{draft.call_to_action}</p>
                                </CardContent>
                              </Card>
                            )}
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  )
                })()}

                {/* No results yet */}
                {!analysisLoading && !selectedClient.analysisResults && (
                  <Card className="bg-card">
                    <CardContent className="p-12 text-center">
                      <div className="h-16 w-16 rounded-full bg-secondary mx-auto mb-4 flex items-center justify-center">
                        <Sparkles className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-2">Ready to Analyze</h3>
                      <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">Click the &quot;Analyze &amp; Generate Outreach&quot; button above to run AI-powered research on {selectedClient.companyName}. The system will research the company, identify key contacts, and draft a personalized outreach email.</p>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}

            {/* ===================== SETTINGS ===================== */}
            {currentView === 'settings' && (
              <div className="p-6 space-y-6">
                {/* Gmail Integration */}
                <Card className="bg-card">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Mail className="h-4 w-4 text-primary" />
                      Gmail Integration
                    </CardTitle>
                    <CardDescription>Email delivery is powered by the Email Delivery Agent via Gmail.</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-emerald-50 border border-emerald-200">
                      <div className="h-8 w-8 rounded-full bg-emerald-500 flex items-center justify-center">
                        <Check className="h-4 w-4 text-white" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-emerald-800">Connected</p>
                        <p className="text-xs text-emerald-600">Gmail integration is active and ready to send emails.</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Outreach Tone */}
                <Card className="bg-card">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Edit className="h-4 w-4 text-primary" />
                      Default Outreach Tone
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-3 p-4 rounded-lg bg-secondary/30">
                      <Badge className="bg-primary text-primary-foreground">Professional &amp; Formal</Badge>
                      <p className="text-sm text-muted-foreground">The AI drafts outreach emails in a professional and formal tone suitable for B2B communications.</p>
                    </div>
                  </CardContent>
                </Card>

                {/* Knowledge Base Management */}
                <Card className="bg-card">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      Knowledge Base
                    </CardTitle>
                    <CardDescription>Upload proposals, contracts, and pitch decks that the AI agents use for context during analysis.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {/* Upload */}
                    <div className="flex items-end gap-3">
                      <div className="flex-1">
                        <Label className="text-xs font-semibold mb-1">Upload Document</Label>
                        <div className="flex items-center gap-2">
                          <Input
                            type="file"
                            ref={kbFileInputRef}
                            accept=".pdf,.docx,.txt"
                            className="bg-background"
                            onChange={(e) => {
                              const file = e.target.files?.[0]
                              if (file) setKbUploadFile(file)
                            }}
                          />
                        </div>
                      </div>
                      <Button onClick={handleKbUpload} disabled={!kbUploadFile || kbLoading} className="bg-primary text-primary-foreground">
                        {kbLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
                        Upload
                      </Button>
                    </div>

                    {kbUploadStatus && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/30 text-sm text-foreground">
                        <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                        {kbUploadStatus}
                      </div>
                    )}

                    {kbDeleteStatus && (
                      <div className="flex items-center gap-2 p-3 rounded-lg bg-secondary/30 text-sm text-foreground">
                        <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                        {kbDeleteStatus}
                      </div>
                    )}

                    <Separator />

                    {/* Document List */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-sm font-semibold text-foreground">Uploaded Documents</p>
                        <Button variant="ghost" size="sm" onClick={loadKbDocuments} disabled={kbLoading}>
                          <RefreshCw className={cn('h-3 w-3 mr-1', kbLoading && 'animate-spin')} />
                          Refresh
                        </Button>
                      </div>
                      {kbLoading && kbDocuments.length === 0 ? (
                        <div className="space-y-2">
                          <Skeleton className="h-10 w-full" />
                          <Skeleton className="h-10 w-full" />
                        </div>
                      ) : kbDocuments.length === 0 ? (
                        <p className="text-sm text-muted-foreground text-center py-6">No documents uploaded yet.</p>
                      ) : (
                        <div className="space-y-2">
                          {kbDocuments.map((doc, i) => (
                            <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-secondary/20 border border-border/30">
                              <div className="flex items-center gap-2">
                                <FileText className="h-4 w-4 text-muted-foreground" />
                                <span className="text-sm text-foreground">{doc?.fileName ?? doc?.name ?? 'Unknown'}</span>
                                {doc?.fileType && <Badge variant="outline" className="text-xs">{doc.fileType}</Badge>}
                                {doc?.status && <Badge variant={doc.status === 'active' ? 'default' : 'secondary'} className="text-xs">{doc.status}</Badge>}
                              </div>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                onClick={() => handleKbDelete(doc?.fileName ?? doc?.name ?? '')}
                                disabled={kbLoading}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Agent Status */}
                <Card className="bg-card">
                  <CardHeader>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-accent" />
                      Agent Configuration
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/20">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-emerald-500" />
                          <div>
                            <p className="text-sm font-semibold text-foreground">Expansion Strategy Manager</p>
                            <p className="text-xs text-muted-foreground">Manager agent (Company Research, Contact ID, Outreach Drafting)</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs font-mono">{MANAGER_AGENT_ID.slice(-6)}</Badge>
                      </div>
                      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/20">
                        <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full bg-emerald-500" />
                          <div>
                            <p className="text-sm font-semibold text-foreground">Email Delivery Agent</p>
                            <p className="text-xs text-muted-foreground">Gmail integration for sending outreach emails</p>
                          </div>
                        </div>
                        <Badge variant="outline" className="text-xs font-mono">{EMAIL_AGENT_ID.slice(-6)}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>

          {/* Agent Activity Panel */}
          {showActivityPanel && (
            <div className="w-80 border-l border-border/50 shrink-0 overflow-hidden">
              <AgentActivityPanel
                isConnected={agentActivity.isConnected}
                events={agentActivity.events}
                thinkingEvents={agentActivity.thinkingEvents}
                lastThinkingMessage={agentActivity.lastThinkingMessage}
                activeAgentId={agentActivity.activeAgentId}
                activeAgentName={agentActivity.activeAgentName}
                isProcessing={agentActivity.isProcessing}
                className="h-full rounded-none border-0"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
