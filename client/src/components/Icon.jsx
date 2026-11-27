import {
  CheckCircle,
  X,
  AlertTriangle,
  Gavel,
  Zap,
  Search,
  Banknote,
  Wallet,
  PlusCircle,
  CreditCard,
  TrendingUp,
  Receipt,
  UserPlus,
  Download,
  Users,
  AlertCircle,
  Check,
  UserMinus,
  Shield,
  Handshake,
  ChevronRight,
  PiggyBank,
  Smartphone,
  FileDown,
  BarChart3,
  Edit,
  Key,
  User,
  UserX,
  UserCheck,
  Copy,
  Star,
  Calendar,
  Bell,
  MessageCircle,
  Settings as SettingsIcon,
  Home,
  LogOut,
  Lock,
  RefreshCw,
  Camera,
  History,
  Building,
  UserRoundCheck,
  CalendarCheck,
  FileText,
  Clipboard,
  List,
  Grid3x3,
  MessageSquare,
  UserCircle,
  ChevronDown,
  Construction as ConstructionIcon,
  Eye,
  EyeOff,
  ArrowLeft,
  Printer,
  Upload,
} from 'lucide-react';

const ICON_MAP = {
  // Status icons
  check_circle: CheckCircle,
  error: X,
  close: X,
  warning: AlertTriangle,
  info: AlertCircle,
  verified: Check,

  // Actions
  gavel: Gavel,
  bolt: Zap,
  search: Search,
  add_circle: PlusCircle,
  download: Download,
  edit: Edit,
  save: CheckCircle,
  cancel: X,
  delete: X,

  // Finance
  account_balance: Banknote,
  account_balance_wallet: Wallet,
  payments: CreditCard,
  receipt_long: Receipt,
  savings: PiggyBank,

  // Navigation
  chevron_right: ChevronRight,
  group: Users,
  diversity_3: Users,

  // Growth
  trending_up: TrendingUp,

  // User actions
  person_add: UserPlus,
  person: User,
  person_off: UserX,
  person_check: UserCheck,
  key: Key,
  content_copy: Copy,
  lock: Lock,
  star: Star,

  // Chama/Member
  shield: Shield,
  shield_person: Shield,
  handshake: Handshake,
  credit_card_off: UserMinus,
  sync: RefreshCw,
  refresh: RefreshCw,

  // Mobile & payment
  phone_iphone: Smartphone,

  // Requests
  request_quote: FileDown,

  // Analytics
  insights: BarChart3,

  // Meetings
  add_alarm: Calendar,
  bell: Bell,
  schedule: Calendar,

  // Messages
  message: MessageCircle,
  messages: MessageCircle,
  chat: MessageCircle,
  sms: MessageSquare,

  // Dashboard
  dashboard: Home,
  overview: Home,

  // Settings
  settings: SettingsIcon,

  // Logout
  logout: LogOut,

  // Media
  photo: Camera,
  add_a_photo: Camera,

  // History
  history: History,

  // Platform/Super Admin icons
  admin: Shield,
  group_add: PlusCircle,
  security: Shield,
  calendar_check: CalendarCheck,
  building: Building,

  // Quick Record
  quick_record: Zap,
  description: FileText,
  assignment: Clipboard,
  assignment_ind: Clipboard,
  list_alt: List,

  // Layout icons
  grid_view: Grid3x3,
  event_available: Calendar,
  account_circle: UserCircle,
  arrow_back: ArrowLeft,
  print: Printer,
  visibility: Eye,
  visibility_off: EyeOff,
  progress_activity: Clipboard,
  expand_more: ChevronDown,
  construction: ConstructionIcon,

  // Upload
  upload: Upload,

  // Default fallback for unknown icons
  _default: User,
};

export default function Icon({ name, size = 18, className = "", ...props }) {
  const IconComponent = ICON_MAP[name] || ICON_MAP._default;

  return (
    <IconComponent
      size={size}
      strokeWidth={1.75}
      stroke="currentColor"
      fill="none"
      className={className}
      {...props}
    />
  );
}