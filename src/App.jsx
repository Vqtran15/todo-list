import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { supabase } from './supabase.js'
import AuthScreen from './Auth.jsx'
import {
  DndContext, DragOverlay, closestCenter,
  PointerSensor, MouseSensor, TouchSensor, KeyboardSensor,
  useSensor, useSensors,
} from '@dnd-kit/core'
import {
  SortableContext, sortableKeyboardCoordinates,
  useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import {
  // default category icons
  ClipboardList, HeartHandshake, ShoppingCart, FolderKanban, Archive,
  // custom category icon picker options
  List, Star, Bookmark, Flag, Home, Music, Dumbbell, BookOpen,
  Coffee, Camera, Plane, Heart, ShoppingBag, Leaf, Utensils, Laptop,
  Sparkles, Bike, Baby, Pill, PawPrint, Sunrise, Wallet, Globe,
  TreePine, Mountain, Waves, Sun, Cloud, Flame, Flower2, Tent,
  Briefcase, GraduationCap, Building2, Code, Pen, Paintbrush, Scissors, Wrench,
  Gift, Trophy, Gamepad2, Film, Headphones, Car, Bus, Train,
  // UI icons
  Plus, Search, Pencil, X, GripVertical, Settings, ChevronDown,
  Square, SquareCheck, ListPlus, ListChecks, Trash2, MoreHorizontal, CheckCircle2,
  KeyRound, ChevronLeft, ChevronRight, ArrowUpDown, Check,
} from 'lucide-react'

// ── Icon registry ──────────────────────────────────────────────────────────

const ICON_MAP = {
  'clipboard-list':  ClipboardList,
  'heart-handshake': HeartHandshake,
  'shopping-cart':   ShoppingCart,
  'folder-kanban':   FolderKanban,
  'archive':         Archive,
  'list':            List,
  'star':            Star,
  'bookmark':        Bookmark,
  'flag':            Flag,
  'home':            Home,
  'music':           Music,
  'dumbbell':        Dumbbell,
  'book-open':       BookOpen,
  'coffee':          Coffee,
  'camera':          Camera,
  'plane':           Plane,
  'heart':           Heart,
  'shopping-bag':    ShoppingBag,
  'leaf':            Leaf,
  'utensils':        Utensils,
  'laptop':          Laptop,
  'sparkles':        Sparkles,
  'bike':            Bike,
  'baby':            Baby,
  'pill':            Pill,
  'paw-print':       PawPrint,
  'sunrise':         Sunrise,
  'wallet':          Wallet,
  'globe':           Globe,
  'tree-pine':       TreePine,
  'mountain':        Mountain,
  'waves':           Waves,
  'sun':             Sun,
  'cloud':           Cloud,
  'flame':           Flame,
  'flower-2':        Flower2,
  'tent':            Tent,
  'briefcase':       Briefcase,
  'graduation-cap':  GraduationCap,
  'building-2':      Building2,
  'code':            Code,
  'pen':             Pen,
  'paintbrush':      Paintbrush,
  'scissors':        Scissors,
  'wrench':          Wrench,
  'gift':            Gift,
  'trophy':          Trophy,
  'gamepad-2':       Gamepad2,
  'film':            Film,
  'headphones':      Headphones,
  'car':             Car,
  'bus':             Bus,
  'train':           Train,
}

// Icons available to choose when creating a new category
const CUSTOM_ICONS = [
  'list', 'star', 'bookmark', 'flag', 'home', 'heart',
  'music', 'dumbbell', 'book-open', 'coffee', 'camera', 'plane',
  'shopping-bag', 'leaf', 'utensils', 'laptop', 'sparkles', 'bike',
  'baby', 'pill', 'paw-print', 'sunrise', 'wallet', 'globe',
  'tree-pine', 'mountain', 'waves', 'sun', 'cloud', 'flame', 'flower-2', 'tent',
  'briefcase', 'graduation-cap', 'building-2', 'code', 'pen', 'paintbrush', 'scissors', 'wrench',
  'gift', 'trophy', 'gamepad-2', 'film', 'headphones', 'car', 'bus', 'train',
]

// ── Constants ──────────────────────────────────────────────────────────────

const DEFAULT_CATEGORIES = [
  { id: 'general',   name: 'General',   iconName: 'clipboard-list',  color: '#3F6B45', light: '#EEF3EC', dark: '#4A6B4C', custom: false },
  { id: 'groceries', name: 'Groceries', iconName: 'shopping-cart',   color: '#B89A6A', light: '#F6F0E4', dark: '#8A6E42', custom: false },
  { id: 'projects',  name: 'Projects',  iconName: 'folder-kanban',   color: '#7A9BB5', light: '#EAF0F6', dark: '#4A6B85', custom: false },
]

const STARRED_CAT = {
  id: 'starred', name: 'Starred', iconName: 'star',
  color: '#B8860B', light: '#FBF6E3', dark: '#7A5C00',
}

const PALETTE = [
  { color: '#C47A7A', light: '#F5EDED', dark: '#8A4A4A' }, // rose
  { color: '#C47060', light: '#F5EAE7', dark: '#8A4032' }, // warm coral
  { color: '#C48A60', light: '#F6EEE4', dark: '#8A5A38' }, // terracotta
  { color: '#C4A57A', light: '#F5EFE3', dark: '#8A7242' }, // warm tan
  { color: '#B8AA7A', light: '#F5F0E3', dark: '#8A7A42' }, // khaki
  { color: '#C4B450', light: '#F8F4DC', dark: '#8A7A28' }, // warm gold
  { color: '#BCBC58', light: '#F6F6DC', dark: '#7A7A28' }, // warm yellow
  { color: '#A8BC60', light: '#F2F6E2', dark: '#6A8430' }, // chartreuse
  { color: '#9BB87A', light: '#EFF5E9', dark: '#5A8A42' }, // yellow-green
  { color: '#8A9E7C', light: '#EDF3E9', dark: '#52724A' }, // sage
  { color: '#7AB860', light: '#EBF5E2', dark: '#4A8430' }, // fresh green
  { color: '#5AB060', light: '#E4F4E6', dark: '#2A7030' }, // true green
  { color: '#6AAA78', light: '#E8F5EE', dark: '#387A48' }, // soft mint
  { color: '#5A9A7C', light: '#E6F4ED', dark: '#2A6A4C' }, // forest
  { color: '#60B89A', light: '#E2F5EE', dark: '#307A6A' }, // seafoam
  { color: '#7AB8B0', light: '#E9F4F3', dark: '#4A8A82' }, // teal
  { color: '#62A8BC', light: '#E2F2F8', dark: '#327A8A' }, // ocean blue
  { color: '#7A8EB8', light: '#EAF0F6', dark: '#4A5E8A' }, // slate blue
  { color: '#6A7AB8', light: '#EAEAF8', dark: '#3A4A88' }, // periwinkle
  { color: '#7A6AB8', light: '#EAEAF8', dark: '#3A3A8A' }, // indigo
  { color: '#9A7AB8', light: '#F0ECF8', dark: '#624A8A' }, // purple
  { color: '#A270BC', light: '#F2E8F8', dark: '#723A8A' }, // violet
  { color: '#BC68B0', light: '#F6EAF8', dark: '#843880' }, // orchid
  { color: '#B87A9A', light: '#F5EAF0', dark: '#8A4A72' }, // mauve
  { color: '#C46884', light: '#F5E8EE', dark: '#8A3A56' }, // warm rose
]

const SEED = [
  { id: 1, text: 'Tap the circle to complete a task', category: 'general',   archived: false },
  { id: 2, text: 'Eggs, milk, avocados',              category: 'groceries', archived: false },
  { id: 3, text: 'Define project milestones',         category: 'projects',  archived: false },
]

// ── Supabase ↔ app shape mappers ───────────────────────────────────────────

const catToDb  = (c, i) => ({ id: c.id, name: c.name, icon_name: c.iconName, color: c.color, light: c.light, dark: c.dark, custom: c.custom ?? false, sort_order: i })
const dbToCat  = r => ({ id: r.id, name: r.name, iconName: r.icon_name, color: r.color, light: r.light, dark: r.dark, custom: r.custom })
const taskToDb = (t, i) => ({ id: t.id, text: t.text, category: t.category, archived: t.archived, starred: t.starred ?? false, subtasks: t.subtasks ?? [], sort_order: i })
const dbToTask = r => ({ id: r.id, text: r.text, category: r.category, archived: r.archived, starred: r.starred ?? false, subtasks: r.subtasks ?? [] })

// Read localStorage for one-time migration on first Supabase load
function readLocalCats() {
  try {
    const saved = JSON.parse(localStorage.getItem('todo-categories'))
    if (!saved) return null
    return saved.map(cat => {
      const def = DEFAULT_CATEGORIES.find(d => d.id === cat.id)
      return def ? { ...cat, iconName: cat.iconName ?? def.iconName } : cat
    })
  } catch { return null }
}
function readLocalTasks() {
  try {
    const raw = JSON.parse(localStorage.getItem('todo-tasks'))
    if (!raw) return null
    return raw.map(t => ({ ...t, archived: t.archived ?? t.done ?? false }))
  } catch { return null }
}

// ── App ────────────────────────────────────────────────────────────────────

// ── Contrast helpers ───────────────────────────────────────────────────────
// Stored category colors are pastel; for display we darken them until they meet
// WCAG AA against white, so text, icons and white-on-color buttons stay legible.

const hexToRgb = hex => { const h = hex.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) }
const rgbToHex = rgb => '#' + rgb.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')
const luminance = rgb => {
  const [r, g, b] = rgb.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrastOnWhite = rgb => 1.05 / (luminance(rgb) + 0.05)
function darkenTo(hex, target) {
  if (!hex || !/^#[0-9a-fA-F]{6}$/.test(hex)) return hex
  let rgb = hexToRgb(hex)
  for (let i = 0; i < 60 && contrastOnWhite(rgb) < target; i++) rgb = rgb.map(v => v * 0.96)
  return rgbToHex(rgb)
}
const toDisplayCat = c => ({
  ...c,
  baseColor: c.color,
  baseDark:  c.dark,
  color: darkenTo(c.color, 5),
  dark:  darkenTo(c.dark || c.color, 7),
})
const toStoredCat = ({ baseColor, baseDark, ...c }) => ({ ...c, color: baseColor ?? c.color, dark: baseDark ?? c.dark })

function useIsMobile() {
  const query = '(max-width: 767px)'
  const [mobile, setMobile] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return mobile
}

const MOBILE_SORT_OPTIONS = [
  { value: 'manual',    label: 'My order' },
  { value: 'date-desc', label: 'Newest first' },
  { value: 'date-asc',  label: 'Oldest first' },
  { value: 'starred',   label: 'Starred first' },
]

export default function App() {
  const swReg = useRef(null)
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegistered(r) { swReg.current = r },
  })
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === 'visible') swReg.current?.update() }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  const [rawCategories, setCategories] = useState([])
  const categories = useMemo(() => rawCategories.map(toDisplayCat), [rawCategories])
  const isMobile = useIsMobile()
  const [mobileHome, setMobileHome] = useState(true)
  const [sortSheetOpen, setSortSheetOpen] = useState(false)
  const [settingsOpenAdd, setSettingsOpenAdd] = useState(false)
  const [tasks, setTasks]           = useState([])
  const [loading, setLoading]       = useState(true)
  const [active, setActive]         = useState('general')
  const [prevActive, setPrevActive] = useState('general')
  const [viewKey, setViewKey]       = useState(0)
  const [navDir, setNavDir]         = useState('none')
  const [text, setText]             = useState('')
  const [search, setSearch]         = useState('')
  const [editingId, setEditingId]     = useState(null)
  const [editText, setEditText]       = useState('')
  const [detailTaskId, setDetailTaskId] = useState(null)
  const [newTaskId, setNewTaskId]   = useState(null)
  const [searchOpen, setSearchOpen]   = useState(false)
  const [dragActiveId, setDragActiveId] = useState(null)
  const [mobileAddOpen, setMobileAddOpen] = useState(false)
  const [newSubtasks, setNewSubtasks]     = useState([])
  const [subtaskDraft, setSubtaskDraft]   = useState('')
  const [kbOffset, setKbOffset]           = useState(0)
  const [clearingIds, setClearingIds] = useState(new Set())
  const clearingOrderMap              = useRef(new Map())
  const inputRef = useRef()
  const textRef = useRef('')
  const mobileFormRef = useRef()
  const [user, setUser]             = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [toast, setToast]           = useState(null)
  const toastTimer                  = useRef(null)
  const undoStackRef                = useRef([])
  const [sortBy, setSortBy]         = useState(() => {
    try { return JSON.parse(localStorage.getItem('todo-sort-by')) || {} } catch { return {} }
  })
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [selectMode, setSelectMode]       = useState(false)
  const [selectBarClosing, setSelectBarClosing] = useState(false)
  const [movePicker, setMovePicker]       = useState(false)
  const [completedOpen, setCompletedOpen]       = useState(false)
  const [completedClosing, setCompletedClosing] = useState(false)
  const closeCompleted = () => {
    setCompletedClosing(true)
    setTimeout(() => { setCompletedOpen(false); setCompletedClosing(false) }, 180)
  }

  useEffect(() => { setCompletedOpen(false); setCompletedClosing(false) }, [active])
  useEffect(() => { setDetailTaskId(null) }, [active])
  useEffect(() => { textRef.current = text }, [text])


  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setAuthLoading(false)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_, session) => {
      setUser(session?.user ?? null)
      if (!session) {
        setCategories([])
        setTasks([])
        setLoading(true)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  const showToast = (msg, type = 'error', action = null) => {
    clearTimeout(toastTimer.current)
    setToast({ msg, type, action })
    toastTimer.current = setTimeout(() => setToast(null), action ? 6000 : 4000)
  }

  useEffect(() => {
    if (!user) return
    const channel = supabase
      .channel('realtime-changes')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tasks' }, ({ new: row }) => {
        setTasks(p => p.some(t => t.id === row.id) ? p : [...p, dbToTask(row)])
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'tasks' }, ({ new: row }) => {
        setTasks(p => p.map(t => t.id === row.id ? { ...t, ...dbToTask(row) } : t))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'tasks' }, ({ old: row }) => {
        setTasks(p => p.filter(t => t.id !== row.id))
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'categories' }, ({ new: row }) => {
        setCategories(p => p.some(c => c.id === row.id) ? p : [...p, dbToCat(row)])
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'categories' }, ({ new: row }) => {
        setCategories(p => p.map(c => c.id === row.id ? { ...c, ...dbToCat(row) } : c))
      })
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'categories' }, ({ old: row }) => {
        setCategories(p => p.filter(c => c.id !== row.id))
      })
      .subscribe()
    return () => supabase.removeChannel(channel)
  }, [user])

  const prevKbOffset = useRef(0)
  useEffect(() => {
    if (!mobileAddOpen) { setKbOffset(0); prevKbOffset.current = 0; return }
    const update = () => {
      const vv = window.visualViewport
      const next = vv ? Math.max(0, window.innerHeight - vv.height) : 0
      if (prevKbOffset.current > 0 && next === 0) {
        if (textRef.current.trim()) {
          // Keyboard dismissed with text — submit the task
          mobileFormRef.current?.requestSubmit()
        } else {
          setMobileAddOpen(false)
          setText('')
        }
      }
      prevKbOffset.current = next
      setKbOffset(next)
    }
    window.visualViewport?.addEventListener('resize', update)
    update()
    return () => { window.visualViewport?.removeEventListener('resize', update); setKbOffset(0) }
  }, [mobileAddOpen])

  useEffect(() => {
    if (!user) return
    async function load() {
      setLoading(true)
      const [catsRes, tasksRes] = await Promise.all([
        supabase.from('categories').select('*').order('sort_order'),
        supabase.from('tasks').select('*').order('sort_order'),
      ])

      if (catsRes.error)  console.error('[supabase] categories:', catsRes.error)
      if (tasksRes.error) console.error('[supabase] tasks:',      tasksRes.error)

      const dbCats  = catsRes.data
      const dbTasks = tasksRes.data

      let cats, tsk
      const firstRun = !dbCats || dbCats.length === 0

      if (firstRun) {
        cats = DEFAULT_CATEGORIES
        const { error } = await supabase.from('categories').insert(cats.map((c, i) => ({ ...catToDb(c, i), user_id: user.id })))
        if (error) console.error('[supabase] seed categories:', error)
        const now = Date.now()
        tsk = SEED.map((t, i) => ({ ...t, id: now + i }))
        const { error: te } = await supabase.from('tasks').insert(tsk.map((t, i) => ({ ...taskToDb(t, i), user_id: user.id })))
        if (te) console.error('[supabase] seed tasks:', te)
      } else {
        cats = dbCats.map(dbToCat)
        tsk  = dbTasks ? dbTasks.map(dbToTask) : []
      }

      setCategories(cats)
      setTasks(tsk)
      const saved = localStorage.getItem('todo-last-active')
      const validId = cats.find(c => c.id === saved) ? saved : cats[0]?.id
      if (validId) setActive(validId)
      setLoading(false)
    }
    load()
  }, [user])

  const sensors = useSensors(
    useSensor(MouseSensor,   { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor,   { activationConstraint: { delay: 350, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const isSettings   = active === 'settings'
  const isStarred    = active === 'starred'
  const isSearching  = search.trim().length > 0 && !isSettings
  const cat          = categories.find(c => c.id === active)
  const prevCat      = categories.find(c => c.id === prevActive)
  const themeColor   = isStarred ? '#B8860B' : (cat?.color ?? prevCat?.color ?? '#3F6B45')
  const themeDark    = isStarred ? '#7A5C00' : (cat?.dark  ?? prevCat?.dark  ?? '#4A6B4C')
  const themeLight   = isStarred ? '#FBF6E3' : (cat?.light ?? prevCat?.light ?? '#EEF3EC')
  const starredTasks = tasks.filter(t => t.starred && !t.archived)
  const detailTask   = detailTaskId ? tasks.find(t => t.id === detailTaskId && !t.archived) : null
  const activeTasks  = tasks.filter(t => t.category === active && !t.archived)
  const currentSort  = sortBy[active] || 'manual'
  const displayTasks = (() => {
    const t = [...activeTasks]
    if (currentSort === 'date-desc')  return t.sort((a, b) => b.id - a.id)
    if (currentSort === 'date-asc')   return t.sort((a, b) => a.id - b.id)
    if (currentSort === 'starred')    return t.sort((a, b) => (b.starred ? 1 : 0) - (a.starred ? 1 : 0))
    return t
  })()
  const searchResults = isSearching
    ? tasks.filter(t => !t.archived && t.text.toLowerCase().includes(search.toLowerCase()))
    : []

  // Reset the add sheet's subtask drafts whenever it closes
  useEffect(() => { if (!mobileAddOpen) { setNewSubtasks([]); setSubtaskDraft('') } }, [mobileAddOpen])
  const addDraftSubtask = () => {
    const t = subtaskDraft.trim()
    if (!t) return
    setNewSubtasks(p => [...p, t])
    setSubtaskDraft('')
  }

  const add = e => {
    e.preventDefault()
    if (!text.trim()) return
    const now = Date.now()
    const subTexts = [...newSubtasks, subtaskDraft].map(t => t.trim()).filter(Boolean)
    const newTask = {
      id: now, text: text.trim(), category: active, archived: false, starred: false,
      subtasks: subTexts.map((t, i) => ({ id: now + i + 1, text: t, done: false })),
    }
    setNewSubtasks([])
    setSubtaskDraft('')
    const sortPos = -(tasks.filter(t => t.category === active && !t.archived).length + 1)
    setTasks(p => [newTask, ...p])
    setNewTaskId(newTask.id)
    setTimeout(() => setNewTaskId(null), 400)
    setText('')
    inputRef.current?.focus()
    const prevTasks = tasks
    supabase.from('tasks').insert({ ...taskToDb(newTask, 0), sort_order: sortPos, user_id: user.id })
      .then(({ error }) => { if (error) { setTasks(prevTasks); showToast('Failed to add task.') } })
  }

  const archive = id => {
    const prev = tasks
    undoStackRef.current = [{ type: 'complete', taskId: id }, ...undoStackRef.current].slice(0, 10)
    setTasks(p => p.map(t => t.id === id ? { ...t, archived: true } : t))
    supabase.from('tasks').update({ archived: true }).eq('id', id)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to complete task.') } })
  }
  const restore = id => {
    const prev = tasks
    setTasks(p => p.map(t => t.id === id ? { ...t, archived: false } : t))
    supabase.from('tasks').update({ archived: false }).eq('id', id)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to restore task.') } })
  }
  const remove = id => {
    const task = tasks.find(t => t.id === id)
    if (task) undoStackRef.current = [{ type: 'delete', task }, ...undoStackRef.current].slice(0, 10)
    const prev = tasks
    setTasks(p => p.filter(t => t.id !== id))
    supabase.from('tasks').delete().eq('id', id)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to delete task.') } })
  }

  const toggleStar = id => {
    const task = tasks.find(t => t.id === id)
    if (!task) return
    const prev = tasks
    const newVal = !task.starred
    setTasks(p => p.map(t => t.id === id ? { ...t, starred: newVal } : t))
    supabase.from('tasks').update({ starred: newVal }).eq('id', id)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to update star.') } })
  }

  const updateSort = (catId, value) => {
    const next = { ...sortBy, [catId]: value }
    setSortBy(next)
    localStorage.setItem('todo-sort-by', JSON.stringify(next))
  }

  const addSubtask = (taskId, text, id = Date.now()) => {
    if (!text.trim()) return
    const task = tasks.find(t => t.id === taskId)
    if (!task) return
    const sub = { id, text: text.trim(), done: false }
    const prev = tasks
    const updated = [...(task.subtasks || []), sub]
    setTasks(p => p.map(t => t.id === taskId ? { ...t, subtasks: updated } : t))
    supabase.from('tasks').update({ subtasks: updated }).eq('id', taskId)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to add subtask.') } })
  }
  const toggleSubtask = (taskId, subId) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task) return
    const prev = tasks
    const updated = task.subtasks.map(s => s.id === subId ? { ...s, done: !s.done } : s)
    setTasks(p => p.map(t => t.id === taskId ? { ...t, subtasks: updated } : t))
    supabase.from('tasks').update({ subtasks: updated }).eq('id', taskId)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to update subtask.') } })
  }
  const removeSubtask = (taskId, subId) => {
    const task = tasks.find(t => t.id === taskId)
    if (!task) return
    const prev = tasks
    const updated = task.subtasks.filter(s => s.id !== subId)
    setTasks(p => p.map(t => t.id === taskId ? { ...t, subtasks: updated } : t))
    supabase.from('tasks').update({ subtasks: updated }).eq('id', taskId)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to remove subtask.') } })
  }
  const editSubtask = (taskId, subId, text) => {
    if (!text.trim()) return
    const task = tasks.find(t => t.id === taskId)
    if (!task) return
    const prev = tasks
    const updated = task.subtasks.map(s => s.id === subId ? { ...s, text: text.trim() } : s)
    setTasks(p => p.map(t => t.id === taskId ? { ...t, subtasks: updated } : t))
    supabase.from('tasks').update({ subtasks: updated }).eq('id', taskId)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to update subtask.') } })
  }

  const exitSelectMode = () => {
    setSelectBarClosing(true)
    setTimeout(() => { setSelectMode(false); setSelectedIds(new Set()); setSelectBarClosing(false) }, 220)
  }
  const toggleSelect = id => setSelectedIds(p => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })

  const bulkArchive = ids => {
    const prev = tasks
    setTasks(p => p.map(t => ids.has(t.id) ? { ...t, archived: true } : t))
    exitSelectMode()
    Promise.all([...ids].map(id => supabase.from('tasks').update({ archived: true }).eq('id', id)))
      .then(results => { if (results.some(r => r.error)) { setTasks(prev); showToast('Failed to complete some tasks.') } })
  }
  const bulkRemove = ids => {
    const prev = tasks
    setTasks(p => p.filter(t => !ids.has(t.id)))
    exitSelectMode()
    Promise.all([...ids].map(id => supabase.from('tasks').delete().eq('id', id)))
      .then(results => { if (results.some(r => r.error)) { setTasks(prev); showToast('Failed to delete some tasks.') } })
  }
  const bulkMove = (ids, catId) => {
    const prev = tasks
    setTasks(p => p.map(t => ids.has(t.id) ? { ...t, category: catId } : t))
    setMovePicker(false)
    exitSelectMode()
    Promise.all([...ids].map(id => supabase.from('tasks').update({ category: catId }).eq('id', id)))
      .then(results => { if (results.some(r => r.error)) { setTasks(prev); showToast('Failed to move some tasks.') } })
  }

  const startClearArchive = (catId = null) => {
    const toDelete = tasks.filter(t => t.archived && (catId === null || t.category === catId))
    if (!toDelete.length) return
    const ids = new Set(toDelete.map(t => t.id))
    clearingOrderMap.current = new Map(toDelete.map((t, i) => [t.id, i]))
    setClearingIds(ids)
    const timeout = Math.min(toDelete.length - 1, 9) * 35 + 380
    setTimeout(() => {
      setTasks(p => p.filter(t => !ids.has(t.id)))
      setClearingIds(new Set())
      const base = supabase.from('tasks').delete().eq('archived', true)
      const q = catId ? base.eq('category', catId) : base
      q.then(({ error }) => { if (error) console.error('[supabase] clear archive:', error) })
    }, timeout)
  }

  const startEdit  = (id, cur) => { setEditingId(id); setEditText(cur) }
  const saveEdit   = id => {
    if (editText.trim()) {
      const prev = tasks
      setTasks(p => p.map(t => t.id === id ? { ...t, text: editText.trim() } : t))
      supabase.from('tasks').update({ text: editText.trim() }).eq('id', id)
        .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to save edit.') } })
    }
    setEditingId(null)
  }
  const cancelEdit = () => setEditingId(null)

  const renameTask = (id, text) => {
    if (!text.trim()) return
    const prev = tasks
    setTasks(p => p.map(t => t.id === id ? { ...t, text: text.trim() } : t))
    supabase.from('tasks').update({ text: text.trim() }).eq('id', id)
      .then(({ error }) => { if (error) { setTasks(prev); showToast('Failed to save.') } })
  }

  const handleDragEnd = ({ active: a, over }) => {
    setDragActiveId(null)
    if (!over || a.id === over.id) return
    const si = tasks.findIndex(t => t.id === a.id)
    const oi = tasks.findIndex(t => t.id === over.id)
    if (si === -1 || oi === -1) return
    const prev = tasks
    const next = [...tasks]
    const [moved] = next.splice(si, 1)
    next.splice(oi, 0, moved)
    setTasks(next)
    Promise.all(
      next
        .filter(t => t.category === active && !t.archived)
        .map((t, i) => supabase.from('tasks').update({ sort_order: i }).eq('id', t.id))
    ).then(results => {
      if (results.some(r => r.error)) { setTasks(prev); showToast('Failed to save order.') }
    })
  }

  const createCat = ({ name, iconName, color, light, dark }) => {
    const id = name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now()
    const newCat = { id, name, iconName, color, light, dark, custom: true }
    const prevCats = rawCategories
    setCategories(p => [...p, newCat])
    supabase.from('categories').insert({ ...catToDb(newCat, categories.length), user_id: user.id })
      .then(({ error }) => { if (error) { setCategories(prevCats); showToast('Failed to create list.') } })
    return id
  }

  const updateCategory = (id, updates) => {
    const prevCats = rawCategories
    setCategories(p => p.map(c => c.id === id ? { ...c, ...updates } : c))
    const dbUp = {}
    if (updates.name     !== undefined) dbUp.name      = updates.name
    if (updates.iconName !== undefined) dbUp.icon_name = updates.iconName
    if (updates.color    !== undefined) dbUp.color     = updates.color
    if (updates.light    !== undefined) dbUp.light     = updates.light
    if (updates.dark     !== undefined) dbUp.dark      = updates.dark
    supabase.from('categories').update(dbUp).eq('id', id)
      .then(({ error }) => { if (error) { setCategories(prevCats); showToast('Failed to update list.') } })
  }

  const deleteCategory = id => {
    const prevCats = rawCategories
    const prevTasks = tasks
    setCategories(p => p.filter(c => c.id !== id))
    setTasks(p => p.filter(t => t.category !== id))
    if (active === id) setActive('general')
    supabase.from('categories').delete().eq('id', id)
      .then(({ error }) => { if (error) { setCategories(prevCats); setTasks(prevTasks); showToast('Failed to delete list.') } })
    supabase.from('tasks').delete().eq('category', id)
      .then(({ error }) => { if (error) console.error('[supabase] delete cat tasks:', error) })
  }

  const reorderCategories = newOrder => {
    setCategories(newOrder.map(toStoredCat))
    newOrder.forEach((c, i) =>
      supabase.from('categories').update({ sort_order: i }).eq('id', c.id)
        .then(({ error }) => { if (error) console.error('[supabase] reorder cat:', error) })
    )
  }
  const closeDetailPanel = useCallback(() => setDetailTaskId(null), [])

  const kbRef = useRef({})
  kbRef.current = { searchOpen, cat, isSettings, isStarred }

  const performUndoRef = useRef(null)
  performUndoRef.current = () => {
    const [top, ...rest] = undoStackRef.current
    if (!top) return
    undoStackRef.current = rest
    if (top.type === 'complete') {
      restore(top.taskId)
      showToast('Task restored', 'success')
    } else if (top.type === 'delete') {
      setTasks(p => [...p, top.task])
      supabase.from('tasks').insert({ ...taskToDb(top.task, 0), user_id: user.id })
      showToast('Deletion undone', 'success')
    }
  }

  useEffect(() => {
    const onKey = e => {
      const { searchOpen, cat, isSettings, isStarred } = kbRef.current
      const inInput = ['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        if (searchOpen) { setSearch(''); setSearchOpen(false) }
        else { setSearchOpen(true) }
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === 'z') {
        e.preventDefault()
        performUndoRef.current?.()
      }
      if (e.key === 'n' && !inInput && !e.metaKey && !e.ctrlKey && !e.altKey && cat && !isSettings && !isStarred) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const navTo = id => {
    const catIds = categories.map(c => c.id)
    const curIdx = catIds.indexOf(active)
    const newIdx = catIds.indexOf(id)
    if (curIdx !== -1 && newIdx !== -1) {
      setNavDir(newIdx > curIdx ? 'right' : 'left')
    } else {
      setNavDir('none')
    }

    if (id === 'settings' && active === 'settings') {
      setActive(prevActive)
    } else {
      if (active !== 'settings') setPrevActive(active)
      setActive(id)
      if (id !== 'settings' && id !== 'starred') localStorage.setItem('todo-last-active', id)
    }
    setSearch('')
    setSearchOpen(false)
    setMobileAddOpen(false)
    setSortSheetOpen(false)
    setSettingsOpenAdd(false)
    setText('')
    setSelectMode(false)
    setSelectBarClosing(false)
    setSelectedIds(new Set())
    setViewKey(k => k + 1)
  }

  const allNavItems = [...categories]

  // ── Mobile navigation (Lists home + tab bar) ──
  const isListsHome  = isMobile && mobileHome && !isSettings && !isStarred && !searchOpen && !!cat
  const listsTabOn   = !isSettings && !isStarred
  const archivedHere = tasks.filter(t => t.category === active && t.archived).length

  const goListsHome = () => {
    if (isSettings || isStarred) {
      const last = localStorage.getItem('todo-last-active')
      const id = categories.find(c => c.id === last) ? last : categories[0]?.id
      if (id) navTo(id)
    } else {
      setSearch(''); setSearchOpen(false); setMobileAddOpen(false); setText('')
      setSelectMode(false); setSelectedIds(new Set())
    }
    setNavDir('left')
    setViewKey(k => k + 1)
    setMobileHome(true)
  }
  const openListFromHome = id => {
    navTo(id)
    setNavDir('right')
    setMobileHome(false)
  }
  const openSearch = () => {
    if (searchOpen) return
    if (isSettings) navTo(prevActive)
    setSearchOpen(true)
  }
  const closeSearch = () => { setSearch(''); setSearchOpen(false) }

  // One-tap completion on mobile shows an Undo bar
  const archiveTask = id => {
    const t = tasks.find(x => x.id === id)
    archive(id)
    if (isMobile && t) showToast(`Done: ${t.text}`, 'success', { label: 'Undo', onClick: () => restore(id) })
  }

  if (authLoading || (user && loading)) return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-base)]" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-[#EEF3EC] flex items-center justify-center animate-pulse">
          <ClipboardList size={20} style={{ color: '#3F6B45' }} strokeWidth={1.75} />
        </div>
        <p className="text-[13px] text-[var(--text-3)]">Loading…</p>
      </div>
    </div>
  )

  if (!user) return <AuthScreen />

  return (
    <div
      className="flex bg-[var(--bg-base)]"
      style={{
        fontFamily: "'Inter', system-ui, sans-serif", height: '100dvh',
        // keep content clear of the status bar / notch now that viewport-fit=cover is on
        paddingTop: 'env(safe-area-inset-top)', paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)',
      }}
    >

      {/* ════════ DESKTOP SIDEBAR ════════ */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col bg-[var(--bg-nav)] border-r border-[var(--border-nav)]">
        <div className="px-5 pt-7 pb-4">
          <h1 className="text-xs font-semibold tracking-widest text-[#3F6B45] uppercase">My Lists</h1>
        </div>

        <nav className="flex-1 px-2.5 space-y-0.5 overflow-y-auto pb-2">
          {categories.map(c => {
            const count = tasks.filter(t => t.category === c.id && !t.archived).length
            const on    = active === c.id && !isSettings && !isSearching
            return (
              <button
                key={c.id}
                onClick={() => navTo(c.id)}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all"
                style={on ? { backgroundColor: c.color + '22', color: c.dark } : { color: 'var(--text-2)' }}
              >
                <CatIcon cat={c} size={16} style={{ color: on ? c.color : 'var(--text-3)', flexShrink: 0 }} />
                <span className={`flex-1 text-[13px] ${on ? 'font-semibold' : 'font-medium'}`}>{c.name}</span>
                {count > 0 && (
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: c.color }}>{count}</span>
                )}
              </button>
            )
          })}

        </nav>

        <div className="px-2.5 pb-1">
          <button
            onClick={() => navTo('starred')}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-left transition-all"
            style={isStarred ? { backgroundColor: '#B8860B22', color: '#7A5C00' } : { color: 'var(--text-2)' }}
          >
            <Star size={16} fill={isStarred ? 'currentColor' : 'none'} style={{ color: isStarred ? '#B8860B' : 'var(--text-3)', flexShrink: 0 }} />
            <span className={`flex-1 text-[13px] ${isStarred ? 'font-semibold' : 'font-medium'}`}>Starred</span>
            {starredTasks.length > 0 && (
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full text-white" style={{ backgroundColor: '#8A6500' }}>{starredTasks.length}</span>
            )}
          </button>
        </div>

        <div className="mx-4 py-3 border-t border-[var(--border-nav)] flex items-center justify-between">
          <p className="text-[11px] text-[var(--text-3)]">{tasks.filter(t => !t.archived).length} active tasks</p>
          <div className="flex items-center gap-1">
            <button
              onClick={() => {
                if (searchOpen) { setSearch(''); setSearchOpen(false) }
                else { if (isSettings) navTo(prevActive); setSearchOpen(true) }
              }}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-all text-[var(--text-3)] hover:text-[var(--text-2)] hover:bg-[#E5EBE4]"
              style={searchOpen ? { backgroundColor: themeColor + '22', color: themeDark } : {}}
              title="Search"
            >
              <Search size={16} />
            </button>
            <button
              onClick={() => navTo('settings')}
              className="w-7 h-7 flex items-center justify-center rounded-lg transition-all text-[var(--text-3)] hover:text-[var(--text-2)] hover:bg-[#E5EBE4]"
              style={isSettings ? { backgroundColor: themeColor + '22', color: themeDark } : {}}
              title="Settings"
            >
              <Settings size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* ════════ MAIN CONTENT ════════ */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        <main id="main-scroll" className="flex-1 overflow-y-auto">
        <div key={viewKey} className={`${navDir === 'right' ? 'slide-from-right' : navDir === 'left' ? 'slide-from-left' : 'view-enter'} px-4 md:px-10 pt-5 md:pt-8 pb-[calc(var(--tabbar-h)+92px)] md:pb-10 max-w-xl mx-auto md:mx-0`}>

          {/* Mobile: Lists home */}
          {isListsHome && (
            <MobileHome
              categories={categories}
              tasks={tasks}
              onOpen={openListFromHome}
              onNewList={() => { navTo('settings'); setSettingsOpenAdd(true) }}
              onSearch={openSearch}
            />
          )}

          {/* Mobile header */}
          {!isListsHome && (
            <div className="md:hidden mb-4">
              {cat && !isSettings && !searchOpen ? (
                <>
                  <div className="flex items-center justify-between mb-3.5">
                    <button
                      onClick={goListsHome}
                      className="h-12 pl-2 pr-4 rounded-full bg-[var(--accent-tint)] flex items-center gap-1 text-[17px] font-semibold text-[var(--text-1)] active:scale-95 transition-transform"
                      style={{ touchAction: 'manipulation' }}
                    >
                      <ChevronLeft size={24} strokeWidth={2.4} className="text-[var(--accent-dark)]" />
                      Lists
                    </button>
                    <button
                      onClick={() => setSortSheetOpen(true)}
                      className="h-12 pl-3.5 pr-4 rounded-full border-[1.5px] border-[var(--border-inp)] bg-[var(--bg-surface)] flex items-center gap-2 text-[17px] font-semibold text-[var(--text-1)] active:scale-95 transition-transform"
                      style={{ touchAction: 'manipulation' }}
                    >
                      <ArrowUpDown size={20} strokeWidth={2.2} style={{ color: cat.color }} />
                      Sort
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-[52px] h-[52px] rounded-[14px] flex items-center justify-center shrink-0" style={{ backgroundColor: cat.light }}>
                      <CatIcon cat={cat} size={26} strokeWidth={2} style={{ color: cat.color }} />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-[30px] font-bold leading-tight tracking-tight truncate text-[var(--text-1)]">{cat.name}</h2>
                      <p className="text-[17px] text-[var(--text-3)] mt-0.5">{activeTasks.length} to do · {archivedHere} done</p>
                    </div>
                  </div>
                </>
              ) : isSettings ? (
                <h2 className="text-[30px] font-bold leading-tight text-[var(--text-1)]">Settings</h2>
              ) : searchOpen ? (
                <>
                  <button
                    onClick={goListsHome}
                    className="h-12 pl-2 pr-4 mb-3.5 rounded-full bg-[var(--accent-tint)] flex items-center gap-1 text-[17px] font-semibold text-[var(--text-1)] active:scale-95 transition-transform"
                    style={{ touchAction: 'manipulation' }}
                  >
                    <ChevronLeft size={24} strokeWidth={2.4} className="text-[var(--accent-dark)]" />
                    Lists
                  </button>
                  <h2 className="text-[30px] font-bold leading-tight text-[var(--text-1)]">Search</h2>
                </>
              ) : isStarred ? (
                <div>
                  <h2 className="text-[30px] font-bold leading-tight text-[var(--text-1)]">Starred</h2>
                  <p className="text-[17px] text-[var(--text-3)] mt-0.5">{starredTasks.length} important task{starredTasks.length !== 1 ? 's' : ''}</p>
                </div>
              ) : null}
            </div>
          )}

          {/* Settings page */}
          {isSettings && (
            <SettingsPage
              categories={categories}
              tasks={tasks}
              onUpdate={updateCategory}
              onDelete={deleteCategory}
              onAdd={createCat}
              onReorder={reorderCategories}
              onRestoreTask={restore}
              onDeleteTask={remove}
              user={user}
              onSignOut={() => supabase.auth.signOut()}
              clearingIds={clearingIds}
              clearingOrderMap={clearingOrderMap}
              initialShowAdd={settingsOpenAdd}
            />
          )}

          {/* Search input — visible when searchOpen and not on Settings */}
          {!isSettings && searchOpen && (
            <div className="mb-5 relative field-expand">
              <Search size={isMobile ? 20 : 15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-3)]" />
              <input
                autoFocus
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') { setSearch(''); setSearchOpen(false) } }}
                placeholder="Search all tasks…"
                className="w-full pl-11 md:pl-10 pr-12 md:pr-9 h-14 md:h-auto md:py-3 rounded-2xl md:rounded-xl bg-[var(--bg-surface)] border-[1.5px] md:border text-[18px] md:text-[16px] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none shadow-sm transition-all"
                style={{ borderColor: isSearching ? '#3F6B45BB' : 'var(--border-inp)' }}
                onFocus={e => (e.target.style.borderColor = '#3F6B45BB')}
                onBlur={e  => (e.target.style.borderColor = isSearching ? '#3F6B45BB' : 'var(--border-inp)')}
              />
              <button
                onClick={closeSearch}
                aria-label="Close search"
                className="absolute right-0 top-0 w-12 md:w-11 h-full flex items-center justify-center text-[var(--text-3)] hover:text-[var(--text-2)]"
              >
                <X size={isMobile ? 22 : 16} />
              </button>
            </div>
          )}

          {/* ── Search Results ── */}
          {isSearching && (
            <>
              <div className="mb-4">
                <h2 className="text-[20px] md:text-lg font-semibold text-[var(--text-med)]">"{search}"</h2>
                <p className="text-[16px] md:text-xs text-[var(--text-3)] mt-0.5">{searchResults.length} task{searchResults.length !== 1 ? 's' : ''} found</p>
              </div>
              {searchResults.length === 0
                ? <div className="text-center py-14">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 bg-[var(--bg-subtle)]">
                      <Search size={26} className="text-[var(--text-4)]" />
                    </div>
                    <p className="text-[18px] md:text-sm font-medium text-[var(--text-2)] md:text-[var(--text-3)]">No results</p>
                    <p className="text-[16px] md:text-[13px] text-[var(--text-3)] md:text-[var(--text-4)] mt-1">Try a different search term.</p>
                  </div>
                : (
                  <div className="space-y-2">
                    {searchResults.map(t => {
                      const tc = categories.find(c => c.id === t.category)
                      if (!tc) return null
                      return (
                        <SearchRow
                          key={t.id} task={t} cat={tc}
                          isEditing={editingId === t.id} editText={editText}
                          onEditChange={setEditText} onStartEdit={startEdit}
                          onSaveEdit={saveEdit} onCancelEdit={cancelEdit}
                          onArchive={archiveTask} onDelete={remove}
                          onToggleStar={toggleStar} onRenameTask={renameTask}
                        />
                      )
                    })}
                  </div>
                )
              }
            </>
          )}

          {/* ── Starred View ── */}
          {!isSearching && isStarred && (
            <>
              <div className="hidden md:flex items-center gap-2.5 mb-6">
                <Star size={22} style={{ color: '#B8860B' }} strokeWidth={1.75} />
                <div>
                  <h2 className="text-xl font-semibold" style={{ color: '#7A5C00' }}>Starred</h2>
                  <p className="text-xs text-[var(--text-3)] mt-0.5">{starredTasks.length} starred</p>
                </div>
              </div>
              {starredTasks.length === 0
                ? <div className="text-center py-14">
                    <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 bg-[var(--bg-starred)]">
                      <Star size={28} style={{ color: '#B8860B', opacity: 0.6 }} />
                    </div>
                    <p className="text-[18px] md:text-sm font-medium text-[var(--text-2)] md:text-[var(--text-3)]">No starred tasks</p>
                    <p className="text-[16px] md:text-[13px] text-[var(--text-3)] md:text-[var(--text-4)] mt-1">Tap the ★ on any task to star it.</p>
                  </div>
                : categories.map(c => {
                    const items = starredTasks.filter(t => t.category === c.id)
                    if (!items.length) return null
                    return (
                      <div key={c.id} className="mb-5">
                        <div className="flex items-center gap-1.5 mb-2">
                          <CatIcon cat={c} size={isMobile ? 18 : 13} style={{ color: c.color }} />
                          <span className="text-[16px] md:text-[11px] font-semibold md:uppercase md:tracking-wider" style={{ color: c.color }}>{c.name}</span>
                        </div>
                        <div className="space-y-2">
                          {items.map(t => (
                            <SearchRow
                              key={t.id} task={t} cat={c} showList={false}
                              isEditing={editingId === t.id} editText={editText}
                              onEditChange={setEditText} onStartEdit={startEdit}
                              onSaveEdit={saveEdit} onCancelEdit={cancelEdit}
                              onArchive={archiveTask} onDelete={remove}
                              onToggleStar={toggleStar} onRenameTask={renameTask}
                            />
                          ))}
                        </div>
                      </div>
                    )
                  })
              }
            </>
          )}

          {/* ── Category View ── */}
          {!isSearching && !isStarred && cat && !isListsHome && (
            <>
              <div className="hidden md:flex items-center gap-3 mb-5">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: cat.light }}>
                  <CatIcon cat={cat} size={20} style={{ color: cat.color }} />
                </div>
                <div>
                  <h2 className="text-xl font-semibold" style={{ color: cat.dark }}>{cat.name}</h2>
                  <p className="text-xs mt-0.5" style={{ color: cat.color }}>{activeTasks.length} remaining</p>
                </div>
              </div>

              <form onSubmit={add} className="mb-5 hidden md:block">
                <input
                  ref={inputRef}
                  value={text}
                  onChange={e => setText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') setText('') }}
                  placeholder={`New task in ${cat.name}…`}
                  className="w-full px-4 py-3 rounded-xl bg-[var(--bg-surface)] border text-[var(--text-1)] placeholder-[var(--text-5)] outline-none shadow-sm transition-all"
                  style={{ borderColor: 'var(--border-inp)', fontSize: 15 }}
                  onFocus={e => (e.target.style.borderColor = cat.color + 'BB')}
                  onBlur={e => (e.target.style.borderColor = 'var(--border-inp)')}
                />
              </form>

              {/* Sort + Select controls (desktop; mobile uses the Sort sheet) */}
              <div className="hidden md:flex items-center justify-between mb-3">
                <div className="flex items-center gap-1 flex-wrap">
                  {[
                    { value: 'manual',     label: 'Manual' },
                    { value: 'date-desc',  label: 'Newest' },
                    { value: 'date-asc',   label: 'Oldest' },
                    { value: 'starred',    label: 'Starred' },
                  ].map(opt => (
                    <button
                      key={opt.value}
                      onClick={() => updateSort(active, opt.value)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all"
                      style={currentSort === opt.value
                        ? { backgroundColor: cat.color, color: 'white' }
                        : { backgroundColor: cat.light, color: cat.color }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => { setSelectMode(p => !p); setSelectedIds(new Set()) }}
                  className="text-[12px] font-semibold px-3 py-1 rounded-full transition-all shrink-0 ml-2"
                  style={selectMode
                    ? { backgroundColor: cat.color, color: 'white' }
                    : { color: cat.color }}
                >
                  {selectMode ? 'Cancel' : 'Select'}
                </button>
              </div>

              {activeTasks.length === 0 ? (
                <div className="text-center py-14">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ backgroundColor: cat.light }}>
                    <CatIcon cat={cat} size={28} style={{ color: cat.color, opacity: 0.5 }} />
                  </div>
                  {tasks.filter(t => t.category === active && t.archived).length > 0 ? (
                    <>
                      <p className="text-[18px] md:text-sm font-medium text-[var(--text-2)] md:text-[var(--text-3)]">All done!</p>
                      <p className="text-[16px] md:text-[13px] text-[var(--text-3)] md:text-[var(--text-4)] mt-1">Scroll down to see completed tasks.</p>
                    </>
                  ) : (
                    <>
                      <p className="text-[18px] md:text-sm font-medium text-[var(--text-2)] md:text-[var(--text-3)]">Nothing here yet</p>
                      <p className="text-[16px] md:text-[13px] text-[var(--text-3)] md:text-[var(--text-4)] mt-1">
                        <span className="md:hidden">Tap “Add a task” below to add your first task.</span>
                        <span className="hidden md:inline">Add a task using the field above.</span>
                      </p>
                    </>
                  )}
                </div>
              ) : currentSort === 'manual' ? (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={({ active: a }) => setDragActiveId(a.id)}
                  onDragCancel={() => setDragActiveId(null)}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext items={displayTasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-2.5 md:space-y-2">
                      {displayTasks.map((t, i) => (
                        <SortableTaskRow
                          key={t.id} task={t} cat={cat}
                          isNew={t.id === newTaskId} staggerIndex={i}
                          isEditing={editingId === t.id} editText={editText}
                          onEditChange={setEditText} onStartEdit={startEdit}
                          onSaveEdit={saveEdit} onCancelEdit={cancelEdit}
                          onArchive={archiveTask} onDelete={remove} onToggleStar={toggleStar} onRenameTask={renameTask}
                          onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onRemoveSubtask={removeSubtask} onEditSubtask={editSubtask}
                          selectMode={selectMode} isSelected={selectedIds.has(t.id)} onToggleSelect={toggleSelect}
                          onOpenDetail={id => setDetailTaskId(id)} isDetailOpen={detailTaskId === t.id}
                        />
                      ))}
                    </div>
                  </SortableContext>
                  <DragOverlay dropAnimation={null}>
                    {dragActiveId ? (() => {
                      const t = displayTasks.find(t => t.id === dragActiveId)
                      return t ? (
                        <TaskRow
                          task={t} cat={cat} overlay={true}
                          isEditing={false} editText=""
                          onEditChange={() => {}} onStartEdit={() => {}}
                          onSaveEdit={() => {}} onCancelEdit={() => {}}
                          onArchive={() => {}} onDelete={() => {}} onToggleStar={() => {}} onRenameTask={() => {}}
                          onAddSubtask={() => {}} onToggleSubtask={() => {}} onRemoveSubtask={() => {}} onEditSubtask={() => {}}
                          isDragging={true} dragListeners={{}} dragAttributes={{}}
                          selectMode={false} isSelected={false} onToggleSelect={() => {}}
                        />
                      ) : null
                    })() : null}
                  </DragOverlay>
                </DndContext>
              ) : (
                <div className="space-y-2.5 md:space-y-2">
                  {displayTasks.map((t, i) => (
                    <PlainTaskRow
                      key={t.id} task={t} cat={cat}
                      isNew={t.id === newTaskId} staggerIndex={i}
                      isEditing={editingId === t.id} editText={editText}
                      onEditChange={setEditText} onStartEdit={startEdit}
                      onSaveEdit={saveEdit} onCancelEdit={cancelEdit}
                      onArchive={archiveTask} onDelete={remove} onToggleStar={toggleStar} onRenameTask={renameTask}
                      onAddSubtask={addSubtask} onToggleSubtask={toggleSubtask} onRemoveSubtask={removeSubtask} onEditSubtask={editSubtask}
                      selectMode={selectMode} isSelected={selectedIds.has(t.id)} onToggleSelect={toggleSelect}
                      onOpenDetail={id => setDetailTaskId(id)} isDetailOpen={detailTaskId === t.id}
                    />
                  ))}
                </div>
              )}

              {/* ── Completed section ── */}
              {(() => {
                const catArchived = tasks.filter(t => t.archived && t.category === active)
                if (!catArchived.length) return null
                return (
                  <div className="mt-3 md:mt-5">
                    <div className="md:hidden flex gap-2 mb-2.5">
                      <button
                        onClick={() => { if (completedOpen || completedClosing) closeCompleted(); else setCompletedOpen(true) }}
                        className="flex-1 h-[52px] rounded-[14px] border-[1.5px] border-dashed border-[var(--border-inp)] text-[17px] font-semibold text-[var(--accent-dark)] flex items-center justify-center gap-2 active:bg-[var(--bg-subtle)]"
                        style={{ touchAction: 'manipulation' }}
                      >
                        {completedOpen ? 'Hide' : 'Show'} {catArchived.length} completed
                        <ChevronDown size={20} strokeWidth={2.4} style={{ transform: completedOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                      </button>
                      {completedOpen && (
                        <button
                          onClick={() => startClearArchive(active)}
                          className="h-[52px] px-4 rounded-[14px] bg-rose-50 text-[#B42318] text-[17px] font-semibold"
                          style={{ touchAction: 'manipulation' }}
                        >Clear all</button>
                      )}
                    </div>
                    <div className="hidden md:flex items-center gap-2 mb-2">
                      <div className="flex-1 h-px bg-[#D3DDD2]" />
                      <button
                        onClick={() => { if (completedOpen || completedClosing) closeCompleted(); else setCompletedOpen(true) }}
                        className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--text-3)] hover:text-[var(--text-2)] transition-colors py-1 px-2 rounded-lg hover:bg-[var(--bg-subtle)]"
                      >
                        <ChevronDown size={12} style={{ transform: completedOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
                        Completed ({catArchived.length})
                      </button>
                      {completedOpen && (
                        <button
                          onClick={() => startClearArchive(active)}
                          className="text-[11px] text-[#5E6B60] hover:text-[#B42318] px-2 py-1 transition-colors"
                        >
                          Clear
                        </button>
                      )}
                      <div className="flex-1 h-px bg-[#D3DDD2]" />
                    </div>
                    {(completedOpen || completedClosing) && (
                      <div className={`space-y-2 ${completedClosing ? 'completed-section-out' : 'completed-section-in'}`}>
                        {catArchived.map(t => (
                          <ArchiveRow
                            key={t.id} task={t} cat={cat}
                            onRestore={restore} onDelete={remove}
                            clearing={clearingIds.has(t.id)}
                            clearingIndex={clearingOrderMap.current.get(t.id) ?? 0}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })()}
            </>
          )}
        </div>
        </main>
      {detailTask && (
        <TaskDetailPanel
          task={detailTask}
          cat={categories.find(c => c.id === detailTask.category) ?? cat}
          onClose={closeDetailPanel}
          onArchive={id => { archive(id); setDetailTaskId(null) }}
          onDelete={id => { remove(id); setDetailTaskId(null) }}
          onToggleStar={toggleStar}
          onRenameTask={renameTask}
          onAddSubtask={addSubtask}
          onToggleSubtask={toggleSubtask}
          onRemoveSubtask={removeSubtask}
          onEditSubtask={editSubtask}
        />
      )}
      </div>

      {/* ════════ BULK ACTION BAR ════════ */}
      {(selectMode || selectBarClosing) && cat && (
        <div className={`fixed bottom-0 inset-x-0 z-30 bg-[var(--bg-surface)] border-t border-[var(--border)] shadow-lg md:left-60 bulk-bar ${selectBarClosing ? 'bulk-bar-out' : 'bulk-bar-in'}`}>
          <div className="flex flex-col items-center gap-2 px-4 pt-3 max-w-xl mx-auto w-full">
            <span className="text-[18px] md:text-[13px] font-semibold text-[var(--text-1)]">
              {selectedIds.size > 0 ? `${selectedIds.size} selected` : 'Tap tasks to select'}
            </span>
            <div className="flex items-center justify-center gap-2 w-full">
              {selectedIds.size > 0 && (
                <div className="flex items-center gap-2 bulk-actions-in">
                  <button onClick={() => bulkArchive(selectedIds)} className="px-4 h-12 md:h-auto md:px-3 md:py-2 rounded-xl text-[17px] md:text-[12px] font-semibold text-white shadow-sm" style={{ backgroundColor: cat.color }}>Complete</button>
                  <button onClick={() => setMovePicker(true)} className="px-4 h-12 md:h-auto md:px-3 md:py-2 rounded-xl text-[17px] md:text-[12px] font-semibold bg-[#EEF3EC] text-[var(--text-1)]">Move</button>
                  <button onClick={() => bulkRemove(selectedIds)} className="px-4 h-12 md:h-auto md:px-3 md:py-2 rounded-xl text-[17px] md:text-[12px] font-semibold bg-rose-50 text-[#B42318] flex items-center gap-1"><Trash2 size={isMobile ? 18 : 12} />Delete</button>
                </div>
              )}
              <button onClick={exitSelectMode} className="px-4 h-12 md:h-auto md:px-3 md:py-2 text-[17px] md:text-[12px] font-semibold md:font-medium text-[var(--text-2)] md:text-[var(--text-3)]">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* ════════ MOVE PICKER ════════ */}
      {movePicker && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4" style={{ backgroundColor: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(2px)' }} onClick={() => setMovePicker(false)}>
          <div className="w-full max-w-sm bg-[var(--bg-surface)] rounded-2xl shadow-xl overflow-hidden view-enter" onClick={e => e.stopPropagation()}>
            <div className="px-5 pt-5 pb-3">
              <p className="text-[20px] md:text-[15px] font-bold md:font-semibold text-[var(--text-1)]">Move {selectedIds.size} task{selectedIds.size !== 1 ? 's' : ''} to…</p>
            </div>
            {categories.filter(c => c.id !== active).map(c => (
              <button key={c.id} onClick={() => bulkMove(selectedIds, c.id)} className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-[var(--bg-base)] transition-colors border-t border-[var(--border-mod)]">
                <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ backgroundColor: c.light }}>
                  <CatIcon cat={c} size={16} style={{ color: c.color }} />
                </div>
                <span className="text-[18px] md:text-[14px] font-medium text-[var(--text-1)]">{c.name}</span>
              </button>
            ))}
            <button onClick={() => setMovePicker(false)} className="w-full py-4 text-[18px] md:text-[13px] font-semibold md:font-medium text-[var(--text-2)] md:text-[var(--text-3)] border-t border-[var(--border-mod)]">Cancel</button>
          </div>
        </div>
      )}

      {/* ════════ MOBILE ADD BAR ════════ */}
      {cat && !selectMode && !isListsHome && !searchOpen && (
        <button
          onClick={() => setMobileAddOpen(true)}
          className="md:hidden fixed z-20 left-5 right-5 h-14 rounded-2xl flex items-center justify-center gap-2.5 text-white text-[18px] font-semibold shadow-lg active:scale-[0.98] transition-transform"
          style={{ backgroundColor: cat.color, bottom: 'calc(var(--tabbar-h) + 12px)', touchAction: 'manipulation' }}
        >
          <Plus size={24} strokeWidth={2.6} />
          Add a task
        </button>
      )}

      {/* ════════ MOBILE SORT SHEET ════════ */}
      {sortSheetOpen && cat && (
        <div className="md:hidden fixed inset-0 z-50" onClick={() => setSortSheetOpen(false)}>
          <div className="absolute inset-0 bg-black/40" />
          <div
            role="dialog" aria-label={`Sort ${cat.name}`}
            className="absolute inset-x-0 bottom-0 bg-[var(--bg-surface)] rounded-t-3xl px-5 pt-2.5 shadow-xl sheet-up"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-center"><div className="w-11 h-1.5 rounded-full bg-[#8FA390]" /></div>
            <h2 className="text-[22px] font-bold text-[var(--text-1)] mt-3 mb-1">Sort {cat.name}</h2>
            {MOBILE_SORT_OPTIONS.map(opt => (
              <button
                key={opt.value}
                onClick={() => { updateSort(active, opt.value); setSortSheetOpen(false) }}
                className="w-full h-16 flex items-center gap-4 px-1 text-left text-[18px] border-t first:border-t-0 border-[var(--border-sub)] active:bg-[var(--bg-hover)]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className={`flex-1 ${currentSort === opt.value ? 'font-bold text-[var(--text-1)]' : 'font-medium text-[var(--text-2)]'}`}>{opt.label}</span>
                {currentSort === opt.value && <Check size={26} strokeWidth={2.8} style={{ color: cat.color }} />}
              </button>
            ))}
            <p className="text-[15px] text-[var(--text-3)] px-1 pb-2">In “My order”, press and hold a task to drag it.</p>
            <button
              onClick={() => { setSortSheetOpen(false); setSelectMode(true); setSelectedIds(new Set()) }}
              className="w-full mt-2 h-14 rounded-2xl bg-[var(--accent-tint)] text-[18px] font-semibold text-[var(--text-1)] flex items-center justify-center gap-2.5"
              style={{ touchAction: 'manipulation' }}
            >
              <ListChecks size={22} strokeWidth={2.2} className="text-[var(--accent-dark)]" />
              Select several tasks
            </button>
            <button
              onClick={() => setSortSheetOpen(false)}
              className="w-full mt-2.5 h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)]"
              style={{ touchAction: 'manipulation' }}
            >Cancel</button>
          </div>
        </div>
      )}

      {/* ════════ MOBILE ADD SHEET ════════ */}
      {mobileAddOpen && cat && (
        <div className="md:hidden fixed inset-0 z-40" onClick={() => { setMobileAddOpen(false); setText('') }}>
          {/* White fill to cover the iOS keyboard toolbar gap */}
          {kbOffset > 0 && (
            <div className="absolute inset-x-0 bottom-0 bg-[var(--bg-surface)]" style={{ height: kbOffset + 1 }} />
          )}
          <div
            className="absolute inset-x-0 bg-[var(--bg-surface)] rounded-t-2xl border-t border-[var(--border)] sheet-up"
            style={{
              bottom: kbOffset,
              maxHeight: `calc(100dvh - ${kbOffset}px - 24px)`,
              overflowY: 'auto',
              paddingBottom: kbOffset > 0 ? '20px' : 'calc(env(safe-area-inset-bottom) + 20px)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Drag handle */}
            <div className="flex justify-center pt-3 pb-2">
              <div className="w-10 h-1 rounded-full bg-[#8FA390]" />
            </div>

            {/* Header row */}
            <div className="flex items-center gap-3 px-4 pb-3">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ backgroundColor: cat.light }}>
                <CatIcon cat={cat} size={20} strokeWidth={2} style={{ color: cat.color }} />
              </div>
              <span className="flex-1 text-[19px] font-bold text-[var(--text-1)]">New task in {cat.name}</span>
              <button
                type="button"
                onClick={() => { setMobileAddOpen(false); setText('') }}
                className="h-12 px-3 text-[17px] font-semibold text-[var(--accent-dark)] active:opacity-60"
              >Cancel</button>
            </div>

            {/* Task + subtasks */}
            <form ref={mobileFormRef} onSubmit={e => { add(e); if (text.trim()) setMobileAddOpen(false) }} className="px-4 flex flex-col">
              <label className="flex flex-col gap-1.5">
                <span className="text-[16px] font-bold text-[var(--text-1)]">Task</span>
                <input
                  autoFocus
                  value={text}
                  onChange={e => setText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') { setText(''); setMobileAddOpen(false) } }}
                  placeholder="What do you need to do?"
                  enterKeyHint="go"
                  className="w-full px-4 h-14 rounded-2xl border-[1.5px] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none shadow-sm transition-colors"
                  style={{ borderColor: 'var(--border-inp)', fontSize: 18 }}
                  onFocus={e => (e.target.style.borderColor = cat.color)}
                  onBlur={e => (e.target.style.borderColor = 'var(--border-inp)')}
                />
              </label>

              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-[16px] font-bold text-[var(--text-1)]">Subtasks</span>
                <span className="text-[15px] text-[var(--text-3)]">Optional</span>
              </div>
              {newSubtasks.length > 0 && (
                <ul className="mt-1.5 rounded-[14px] border border-[var(--border)] overflow-hidden">
                  {newSubtasks.map((st, idx) => (
                    <li key={idx} className="flex items-center min-h-[52px] pl-3.5 border-b last:border-b-0 border-[var(--border-sub)] subtask-row-in">
                      <span aria-hidden="true" className="w-[22px] h-[22px] rounded-full border-2 border-[var(--icon-dim)] shrink-0" />
                      <span className="flex-1 min-w-0 ml-3 py-2 text-[17px] leading-snug text-[var(--text-1)] break-words">{st}</span>
                      <button
                        type="button"
                        onPointerDown={e => e.preventDefault()}
                        onClick={() => setNewSubtasks(p => p.filter((_, k) => k !== idx))}
                        aria-label={`Remove “${st}”`}
                        className="w-12 h-12 shrink-0 flex items-center justify-center text-[var(--text-3)] active:bg-[var(--bg-subtle)] rounded-xl"
                        style={{ touchAction: 'manipulation' }}
                      ><X size={20} strokeWidth={2.4} /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-2 flex gap-2">
                <input
                  value={subtaskDraft}
                  onChange={e => setSubtaskDraft(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') { e.preventDefault(); addDraftSubtask() }
                    if (e.key === 'Escape') { setText(''); setMobileAddOpen(false) }
                  }}
                  placeholder="Add a subtask…"
                  aria-label="New subtask"
                  enterKeyHint="enter"
                  className="flex-1 min-w-0 h-[52px] px-3.5 rounded-[14px] border-[1.5px] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none transition-colors"
                  style={{ borderColor: 'var(--border-inp)', fontSize: 18 }}
                  onFocus={e => (e.target.style.borderColor = cat.color)}
                  onBlur={e => (e.target.style.borderColor = 'var(--border-inp)')}
                />
                <button
                  type="button"
                  onPointerDown={e => e.preventDefault()}
                  onClick={addDraftSubtask}
                  disabled={!subtaskDraft.trim()}
                  aria-label="Add subtask"
                  className="w-[52px] h-[52px] shrink-0 rounded-[14px] bg-[var(--accent-tint)] text-[var(--accent-dark)] flex items-center justify-center disabled:opacity-50"
                  style={{ touchAction: 'manipulation' }}
                ><Plus size={24} strokeWidth={2.8} /></button>
              </div>

              <button
                type="submit"
                disabled={!text.trim()}
                onPointerDown={e => e.preventDefault()}
                className="mt-4 h-14 rounded-2xl text-white text-[18px] font-semibold flex items-center justify-center gap-2.5 disabled:opacity-50"
                style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
              >
                <Plus size={24} strokeWidth={2.6} />
                {(() => { const n = newSubtasks.length + (subtaskDraft.trim() ? 1 : 0); return n ? `Add task + ${n} subtask${n !== 1 ? 's' : ''}` : 'Add task' })()}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ════════ UPDATE BANNER ════════ */}
      {needRefresh && (
        <div className="fixed banner-pos md:top-4 left-4 right-4 md:left-auto md:right-5 md:w-80 z-50 view-enter">
          <div className="bg-[#1F2A20] text-white px-4 py-3 rounded-xl shadow-lg flex items-center justify-between gap-3">
            <span className="text-[17px] md:text-[13px] font-semibold">Update available</span>
            <button
              onClick={() => updateServiceWorker(true)}
              className="shrink-0 bg-[var(--bg-surface)] text-[var(--text-1)] text-[17px] md:text-[12px] font-semibold px-4 md:px-3 h-12 md:h-auto md:py-1.5 rounded-xl md:rounded-lg active:opacity-70 transition-opacity"
              style={{ touchAction: 'manipulation' }}
            >
              Update
            </button>
          </div>
        </div>
      )}

      {/* ════════ TOAST ════════ */}
      {toast && (
        <div role="status" className="fixed toast-pos left-4 right-4 md:left-auto md:right-5 md:w-80 z-[35] md:z-50 view-enter">
          <div className="bg-[#1F2A20] text-white px-4 md:px-4 py-2.5 md:py-3 rounded-2xl md:rounded-xl shadow-lg flex items-center gap-3 min-h-[64px] md:min-h-0">
            {toast.action && <Check size={22} strokeWidth={3} className="md:hidden shrink-0 text-[#9FD3A6]" />}
            <span className="flex-1 min-w-0 line-clamp-2 text-[17px] md:text-[13px] font-medium">{toast.msg}</span>
            {toast.action && (
              <button
                onClick={() => { toast.action.onClick(); clearTimeout(toastTimer.current); setToast(null) }}
                className="h-12 md:h-8 px-5 md:px-3 rounded-xl md:rounded-lg bg-[#E8C45A] text-[#1F2A20] text-[17px] md:text-[13px] font-bold shrink-0"
                style={{ touchAction: 'manipulation' }}
              >{toast.action.label}</button>
            )}
          </div>
        </div>
      )}

      {/* ════════ MOBILE TAB BAR ════════ */}
      <nav
        aria-label="Main"
        className="md:hidden fixed bottom-0 inset-x-0 bg-[var(--bg-surface)] border-t-[1.5px] border-[#C9CFC6] z-10 grid grid-cols-3"
        style={{ paddingTop: 8, paddingBottom: 'var(--safe-bottom)', paddingLeft: 'max(6px, env(safe-area-inset-left))', paddingRight: 'max(6px, env(safe-area-inset-right))' }}
      >
        {[
          { id: 'lists',    label: 'Lists',    Icon: List,     on: listsTabOn,              onClick: goListsHome },
          { id: 'starred',  label: 'Starred',  Icon: Star,     on: isStarred && !searchOpen, onClick: () => { if (isStarred) closeSearch(); else navTo('starred') } },
          { id: 'settings', label: 'Settings', Icon: Settings, on: isSettings,              onClick: () => { if (!isSettings) navTo('settings') } },
        ].map(({ id, label, Icon, on, onClick }) => (
          <button
            key={id}
            onClick={onClick}
            aria-current={on ? 'page' : undefined}
            className="h-[68px] flex flex-col items-center justify-center gap-1 active:scale-95 transition-transform"
            style={{ color: on ? 'var(--text-1)' : 'var(--text-2)', touchAction: 'manipulation' }}
          >
            <span
              className="w-16 h-[34px] rounded-full flex items-center justify-center transition-colors"
              style={on ? { backgroundColor: '#DCE8DA', color: 'var(--accent-dark)' } : undefined}
            >
              <Icon size={26} strokeWidth={on ? 2.4 : 2.1} fill={id === 'starred' && on ? 'currentColor' : 'none'} />
            </span>
            <span className="text-[15px] font-bold leading-none">{label}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

// ── Confirm modal ─────────────────────────────────────────────────────────

// ── Mobile Lists home ───────────────────────────────────────────────────────

function MobileHome({ categories, tasks, onOpen, onNewList, onSearch }) {
  const now      = new Date()
  const hour     = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const today    = now.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const total    = tasks.filter(t => !t.archived).length
  return (
    <div className="md:hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[30px] font-bold leading-tight text-[var(--text-1)]">{greeting}</h2>
          <p className="text-[17px] text-[var(--text-3)] mt-1">{today} · {total} task{total !== 1 ? 's' : ''}</p>
        </div>
        <button
          onClick={onSearch}
          aria-label="Search tasks"
          className="w-12 h-12 shrink-0 rounded-[14px] bg-[var(--accent-tint)] text-[var(--accent-dark)] flex items-center justify-center active:scale-95 transition-transform"
          style={{ touchAction: 'manipulation' }}
        >
          <Search size={24} strokeWidth={2.3} />
        </button>
      </div>

      <h3 className="text-[18px] font-bold text-[var(--text-1)] mt-6 mb-2.5">Your lists</h3>
      <nav aria-label="Your lists" className="flex flex-col gap-2.5">
        {categories.map(c => {
          const n = tasks.filter(t => t.category === c.id && !t.archived).length
          return (
            <button
              key={c.id}
              onClick={() => onOpen(c.id)}
              className="h-[76px] rounded-[18px] border border-[var(--border)] bg-[var(--bg-surface)] flex items-center gap-3.5 px-3.5 text-left shadow-sm active:scale-[0.98] transition-transform"
              style={{ touchAction: 'manipulation' }}
            >
              <span className="w-[52px] h-[52px] rounded-[14px] flex items-center justify-center shrink-0" style={{ backgroundColor: c.light }}>
                <CatIcon cat={c} size={26} strokeWidth={2} style={{ color: c.color }} />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-[20px] font-bold text-[var(--text-1)] truncate">{c.name}</span>
                <span className="block text-[16px] text-[var(--text-3)]">{n === 0 ? 'All done' : `${n} to do`}</span>
              </span>
              <ChevronRight size={24} strokeWidth={2.4} className="text-[var(--text-3)] shrink-0" />
            </button>
          )
        })}
      </nav>

      <button
        onClick={onNewList}
        className="w-full mt-3 h-14 rounded-2xl border-[1.5px] border-dashed border-[var(--border-inp)] text-[18px] font-semibold text-[var(--accent-dark)] flex items-center justify-center gap-2 active:bg-[var(--bg-subtle)]"
        style={{ touchAction: 'manipulation' }}
      >
        <Plus size={22} strokeWidth={2.6} />
        New list
      </button>
    </div>
  )
}

// ── Action sheet row (mobile) ───────────────────────────────────────────────

function SheetRow({ icon: Icon, label, onClick, danger = false, tileStyle, fill = 'none', className = '' }) {
  return (
    <button
      onClick={onClick}
      className={`w-full h-16 flex items-center gap-4 px-1 text-left text-[18px] border-t border-[var(--border-sub)] first:border-t-0 active:bg-[var(--bg-hover)] transition-colors ${danger ? 'font-semibold text-[#B42318]' : 'font-medium text-[var(--text-1)]'} ${className}`}
      style={{ touchAction: 'manipulation' }}
    >
      <span
        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
        style={tileStyle ?? (danger ? { backgroundColor: '#FDECEA', color: '#B42318' } : { backgroundColor: 'var(--accent-tint)', color: 'var(--accent-dark)' })}
      >
        <Icon size={22} strokeWidth={2.2} fill={fill} />
      </span>
      {label}
    </button>
  )
}

function ConfirmModal({ message, onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.35)', backdropFilter: 'blur(2px)' }}
      onClick={onCancel}
    >
      <div
        className="w-full max-w-sm bg-[var(--bg-surface)] rounded-2xl shadow-xl overflow-hidden view-enter"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-4">
          <p className="text-[20px] md:text-[15px] font-bold md:font-semibold text-[var(--text-1)] mb-1">Delete task?</p>
          <p className="text-[17px] md:text-[13px] text-[var(--text-3)] leading-snug">"{message}"</p>
        </div>
        <div className="flex border-t border-[var(--border-mod)]">
          <button
            onClick={onCancel}
            className="flex-1 py-4 md:py-3.5 text-[18px] md:text-[14px] font-semibold md:font-medium text-[var(--text-2)] hover:bg-[var(--bg-base)] transition-colors border-r border-[var(--border-mod)]"
          >
            Keep
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-4 md:py-3.5 text-[18px] md:text-[14px] font-bold md:font-semibold text-[#B42318] hover:bg-rose-50 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Task Detail Panel (desktop right pane) ─────────────────────────────────

function TaskDetailPanel({ task, cat, onClose, onArchive, onDelete, onToggleStar, onRenameTask, onAddSubtask, onToggleSubtask, onRemoveSubtask, onEditSubtask }) {
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleText, setTitleText]       = useState(task.text)
  const [newSubtask, setNewSubtask]     = useState('')
  const [editingSubId, setEditingSubId] = useState(null)
  const [editSubText, setEditSubText]   = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [pendingDone, setPendingDone]   = useState(false)
  const [isClosing, setIsClosing]       = useState(false)
  const titleRef    = useRef()
  const subtaskRef  = useRef()
  const closeTimer  = useRef()

  const triggerClose = useCallback((cb) => {
    setIsClosing(true)
    clearTimeout(closeTimer.current)
    closeTimer.current = setTimeout(cb, 215)
  }, [])

  useEffect(() => () => clearTimeout(closeTimer.current), [])

  useEffect(() => {
    setTitleText(task.text); setEditingTitle(false)
    setPendingDone(false); setNewSubtask(''); setEditingSubId(null)
    clearTimeout(closeTimer.current); setIsClosing(false)
  }, [task.id])

  useEffect(() => { if (!editingTitle) setTitleText(task.text) }, [task.text])

  useEffect(() => {
    const onKey = e => {
      if (e.key === 'Escape' && !editingTitle && !editingSubId && !confirmDelete) triggerClose(onClose)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [editingTitle, editingSubId, confirmDelete, triggerClose, onClose])

  const saveTitle = () => {
    if (titleText.trim() && titleText.trim() !== task.text) onRenameTask(task.id, titleText.trim())
    else setTitleText(task.text)
    setEditingTitle(false)
  }

  const startEditTitle = () => {
    setEditingTitle(true)
    setTimeout(() => { titleRef.current?.focus(); titleRef.current?.select() }, 10)
  }

  const handleAddSubtask = e => {
    e.preventDefault()
    if (!newSubtask.trim()) return
    onAddSubtask(task.id, newSubtask.trim())
    setNewSubtask('')
    subtaskRef.current?.focus()
  }

  const subtasks = task.subtasks || []
  const doneSubs = subtasks.filter(s => s.done).length

  return (
    <aside className={`hidden md:flex flex-col w-[400px] shrink-0 bg-[var(--bg-surface)] border-l border-[var(--border)] overflow-hidden ${isClosing ? 'slide-to-right' : 'slide-from-right'}`}>
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-[var(--border-sub)] shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: cat.light }}>
            <CatIcon cat={cat} size={12} style={{ color: cat.color }} />
          </div>
          <span className="text-[12px] font-semibold truncate" style={{ color: cat.color }}>{cat.name}</span>
        </div>
        <button onClick={() => triggerClose(onClose)} className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--text-3)] hover:text-[var(--text-1)] hover:bg-[var(--bg-subtle)] transition-colors shrink-0">
          <X size={16} />
        </button>
      </div>

      {/* Body */}
      <div key={task.id} className="flex-1 overflow-y-auto px-5 py-5 detail-content-enter">
        {/* Title */}
        {editingTitle ? (
          <textarea
            ref={titleRef}
            value={titleText}
            onChange={e => setTitleText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveTitle() }
              if (e.key === 'Escape') { setTitleText(task.text); setEditingTitle(false) }
            }}
            onBlur={saveTitle}
            rows={3}
            className="w-full font-semibold text-[var(--text-1)] outline-none resize-none border-b-2 pb-1 bg-transparent leading-snug mb-4"
            style={{ borderColor: cat.color, fontSize: 20 }}
          />
        ) : (
          <h2
            onDoubleClick={startEditTitle}
            title="Double-click to edit title"
            className="text-[20px] font-semibold text-[var(--text-1)] leading-snug mb-4 cursor-default"
          >{task.text}</h2>
        )}

        {/* Actions */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          {pendingDone ? (
            <>
              <button onClick={() => { setPendingDone(false); triggerClose(() => onArchive(task.id)) }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-semibold text-white transition-colors" style={{ backgroundColor: cat.color }}>
                <CheckCircle2 size={14} /> Done
              </button>
              <button onClick={() => setPendingDone(false)} className="px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[var(--bg-subtle)] text-[var(--text-2)] hover:bg-[var(--bg-pressed)] transition-colors">
                Cancel
              </button>
            </>
          ) : (
            <button onClick={() => setPendingDone(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[13px] font-medium bg-[var(--bg-subtle)] text-[var(--text-2)] hover:bg-[var(--bg-pressed)] transition-colors">
              <CheckCircle2 size={14} /> Mark done
            </button>
          )}
          <button title={task.starred ? 'Unstar' : 'Star'} onClick={() => onToggleStar(task.id)} className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors ${task.starred ? 'text-[#B8860B]' : 'text-[var(--icon-dim)] hover:text-[#B8860B]'}`}>
            <Star size={15} fill={task.starred ? 'currentColor' : 'none'} />
          </button>
          <button title="Delete" onClick={() => setConfirmDelete(true)} className="w-8 h-8 flex items-center justify-center rounded-lg text-[#5E6B60] hover:text-[#B42318] transition-colors">
            <Trash2 size={15} />
          </button>
        </div>

        {/* Subtasks */}
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-3)] mb-3">
          Subtasks{subtasks.length > 0 && ` · ${doneSubs}/${subtasks.length}`}
        </p>

        {subtasks.length > 0 && (
          <div className="space-y-1 mb-3">
            {subtasks.map(s => (
              <div key={s.id} className="group/dp flex items-start gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[var(--bg-base)] transition-colors">
                <button
                  onClick={() => onToggleSubtask(task.id, s.id)}
                  className="mt-0.5 shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all active:scale-90"
                  style={{ borderColor: s.done ? cat.color : 'var(--icon-dim)', backgroundColor: s.done ? cat.color : 'transparent' }}
                >
                  {s.done && <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7"/></svg>}
                </button>
                {editingSubId === s.id ? (
                  <input
                    autoFocus value={editSubText}
                    onChange={e => setEditSubText(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') { onEditSubtask(task.id, s.id, editSubText); setEditingSubId(null) }
                      if (e.key === 'Escape') setEditingSubId(null)
                    }}
                    onBlur={() => { if (editSubText.trim()) onEditSubtask(task.id, s.id, editSubText); setEditingSubId(null) }}
                    className="flex-1 text-[var(--text-1)] outline-none bg-transparent border-b"
                    style={{ borderColor: cat.color, fontSize: 14 }}
                  />
                ) : (
                  <span
                    onDoubleClick={() => { setEditingSubId(s.id); setEditSubText(s.text) }}
                    className={`flex-1 leading-snug select-none cursor-default ${s.done ? 'line-through text-[var(--text-3)]' : 'text-[var(--text-1)]'}`}
                    style={{ fontSize: 14 }}
                  >{s.text}</span>
                )}
                <div className="flex items-center gap-0.5 opacity-0 group-hover/dp:opacity-100 transition-opacity shrink-0 mt-0.5">
                  <button onClick={() => { setEditingSubId(s.id); setEditSubText(s.text) }} className="w-6 h-6 flex items-center justify-center rounded text-[#5E6B60] hover:text-[#3F6B45] transition-colors">
                    <Pencil size={12} />
                  </button>
                  <button onClick={() => onRemoveSubtask(task.id, s.id)} className="w-6 h-6 flex items-center justify-center rounded text-[#5E6B60] hover:text-[#B42318] transition-colors">
                    <X size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleAddSubtask}>
          <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed hover:bg-[var(--bg-base)] transition-colors" style={{ borderColor: cat.color + '55' }}>
            <Plus size={14} style={{ color: cat.color, opacity: 0.7, flexShrink: 0 }} />
            <input
              ref={subtaskRef}
              value={newSubtask}
              onChange={e => setNewSubtask(e.target.value)}
              placeholder="Add subtask…"
              className="flex-1 text-[14px] text-[var(--text-1)] placeholder-[var(--text-6)] outline-none bg-transparent"
            />
            {newSubtask.trim() && (
              <button type="submit" className="text-[11px] font-semibold px-2 py-0.5 rounded-lg text-white shrink-0" style={{ backgroundColor: cat.color }}>Add</button>
            )}
          </div>
        </form>
      </div>

      {confirmDelete && (
        <ConfirmModal
          message={task.text}
          onConfirm={() => { setConfirmDelete(false); triggerClose(() => onDelete(task.id)) }}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </aside>
  )
}

// ── Sortable wrapper ───────────────────────────────────────────────────────

function SortableTaskRow(props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: props.task.id })
  // Lock animation class at mount — prevents re-triggering when isNew clears after 400ms
  const [animClass] = useState(() => props.isNew ? 'task-entering' : 'task-stagger-in')
  const delay = props.isNew ? 0 : Math.min(props.staggerIndex, 10) * 40

  return (
    <div
      ref={setNodeRef}
      className={isDragging ? '' : animClass}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        animationDelay: isDragging ? undefined : `${delay}ms`,
        opacity: isDragging ? 0 : undefined,
        height: isDragging ? 60 : undefined,
      }}
    >
      {!isDragging && (
        <TaskRow {...props} isDragging={false} dragListeners={listeners} dragAttributes={attributes} />
      )}
    </div>
  )
}

// ── Plain (non-sortable) task row wrapper ──────────────────────────────────

function PlainTaskRow(props) {
  const [animClass] = useState(() => props.isNew ? 'task-entering' : 'task-stagger-in')
  const delay = props.isNew ? 0 : Math.min(props.staggerIndex, 10) * 40
  return (
    <div className={animClass} style={{ animationDelay: `${delay}ms` }}>
      <TaskRow {...props} isDragging={false} dragListeners={null} dragAttributes={null} />
    </div>
  )
}

// ── Task Row ───────────────────────────────────────────────────────────────

// ── Remembered subtask expand/collapse state (per device) ──────────────────

const OPEN_SUBTASKS_KEY = 'todo-open-subtasks'
const readOpenSubtasks = () => {
  try { return new Set(JSON.parse(localStorage.getItem(OPEN_SUBTASKS_KEY)) || []) } catch { return new Set() }
}
const saveSubtasksOpen = (taskId, open) => {
  const ids = readOpenSubtasks()
  if (open === ids.has(taskId)) return
  if (open) ids.add(taskId); else ids.delete(taskId)
  try { localStorage.setItem(OPEN_SUBTASKS_KEY, JSON.stringify([...ids])) } catch { /* storage full or blocked */ }
}

function TaskRow({ task, cat, isEditing, editText, onEditChange, onStartEdit, onSaveEdit, onCancelEdit, onArchive, onDelete, onToggleStar, onRenameTask, isDragging, dragListeners, dragAttributes, selectMode, isSelected, onToggleSelect, onAddSubtask, onToggleSubtask, onRemoveSubtask, onEditSubtask, overlay, onOpenDetail, isDetailOpen }) {
  const isMobile = useIsMobile()
  const [pendingComplete, setPendingComplete] = useState(false)
  const [completing, setCompleting]           = useState(false)
  const [deleting, setDeleting]               = useState(false)
  const [confirmDelete, setConfirmDelete]   = useState(false)
  const [subtasksOpen, setSubtasksOpen]     = useState(() => !overlay && (task.subtasks?.length ?? 0) > 0 && readOpenSubtasks().has(task.id))
  // Remember whether this task's subtasks are shown, so it survives reloads and list switches
  useEffect(() => { if (!overlay) saveSubtasksOpen(task.id, subtasksOpen) }, [subtasksOpen, overlay, task.id])
  const [subtasksClosing, setSubtasksClosing] = useState(false)
  const [addingSubtask, setAddingSubtask]   = useState(false)
  const [newSubtaskText, setNewSubtaskText] = useState('')
  const [editingSubId, setEditingSubId]     = useState(null)
  const [editSubText, setEditSubText]       = useState('')
  const [removingSubIds, setRemovingSubIds] = useState(new Set())
  const [starAnim, setStarAnim]             = useState(false)
  const [unstarAnim, setUnstarAnim]         = useState(false)
  const prevStarredRef = useRef(task.starred)
  useEffect(() => {
    if (task.starred !== prevStarredRef.current) {
      const wasStarred = prevStarredRef.current
      prevStarredRef.current = task.starred
      if (task.starred) {
        setStarAnim(true)
        const t = setTimeout(() => setStarAnim(false), 700)
        return () => clearTimeout(t)
      } else if (wasStarred) {
        setUnstarAnim(true)
        const t = setTimeout(() => setUnstarAnim(false), 500)
        return () => clearTimeout(t)
      }
    }
  }, [task.starred])
  const [actionSheetOpen, setActionSheetOpen]       = useState(false)
  const [actionSheetClosing, setActionSheetClosing] = useState(false)
  const [sheetView, setSheetView]                   = useState('menu')
  const [sheetViewDir, setSheetViewDir]             = useState('forward')
  const [sheetEditText, setSheetEditText]           = useState('')
  const [sheetSubtaskText, setSheetSubtaskText]     = useState('')
  const [sheetEditSubId, setSheetEditSubId]         = useState(null)
  const [sheetEditSubText, setSheetEditSubText]     = useState('')
  const [sheetKbOffset, setSheetKbOffset]           = useState(0)
  const [pendingDeleteSubId, setPendingDeleteSubId] = useState(null)
  const subtaskInputRef  = useRef()
  const sheetEditRef     = useRef()
  const sheetSubRef      = useRef()
  const sheetEditSubRef  = useRef()

  const openActionSheet = () => {
    const main = document.getElementById('main-scroll')
    if (main) main.style.overflow = 'hidden'
    setSheetView('menu')
    setActionSheetOpen(true)
  }
  const closeActionSheet = () => {
    const main = document.getElementById('main-scroll')
    if (main) main.style.overflow = ''
    setActionSheetClosing(true)
    setTimeout(() => { setActionSheetOpen(false); setActionSheetClosing(false); setSheetView('menu'); setPendingDeleteSubId(null) }, 200)
  }
  const navigateSheet   = (view) => { setSheetViewDir('forward'); setSheetView(view) }
  const backToMenu      = () => { setSheetViewDir('back'); setSheetView('menu'); setPendingDeleteSubId(null) }
  const backToSubtasks  = () => { setSheetViewDir('back'); setSheetView('subtasks'); setSheetEditSubId(null) }

  useEffect(() => () => { document.getElementById('main-scroll')?.style.setProperty('overflow', '') }, [])

  useEffect(() => {
    if (!actionSheetOpen || sheetView === 'menu' || sheetView === 'subtasks') return
    const ref = sheetView === 'edit' ? sheetEditRef : sheetView === 'edit-subtask' ? sheetEditSubRef : sheetSubRef
    const t = setTimeout(() => ref.current?.focus(), 50)
    return () => clearTimeout(t)
  }, [actionSheetOpen, sheetView])

  useEffect(() => {
    if (!actionSheetOpen || sheetView === 'menu' || sheetView === 'subtasks') { setSheetKbOffset(0); return }
    // 'edit', 'subtask', 'edit-subtask' views all have inputs that open the keyboard
    const update = () => {
      const vv = window.visualViewport
      setSheetKbOffset(vv ? Math.max(0, window.innerHeight - vv.offsetTop - vv.height) : 0)
    }
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)
    update()
    return () => {
      window.visualViewport?.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('scroll', update)
      setSheetKbOffset(0)
    }
  }, [actionSheetOpen, sheetView])

  const subtasks = task.subtasks || []
  const doneSubs = subtasks.filter(s => s.done).length

  const handleComplete = () => { setCompleting(true); setTimeout(() => onArchive(task.id), 320) }
  const handleDelete   = () => { setDeleting(true);   setTimeout(() => onDelete(task.id), 260) }

  const closeSubtasks = () => {
    setSubtasksClosing(true)
    setAddingSubtask(false)
    setNewSubtaskText('')
    setTimeout(() => { setSubtasksOpen(false); setSubtasksClosing(false) }, 150)
  }

  const handleAddSubtask = e => {
    e.preventDefault()
    if (!newSubtaskText.trim()) return
    const newId = Date.now()
    onAddSubtask(task.id, newSubtaskText.trim(), newId)
    setNewSubtaskText('')
    subtaskInputRef.current?.focus()
  }

  const handleRemoveSubtask = subId => {
    setRemovingSubIds(p => new Set([...p, subId]))
    setTimeout(() => {
      onRemoveSubtask(task.id, subId)
      setRemovingSubIds(p => { const n = new Set(p); n.delete(subId); return n })
    }, 200)
  }

  const handleCardClick = (!overlay && !completing && !deleting && !isEditing && (isMobile || onOpenDetail))
    ? e => {
        if (e.target.closest('button, input, textarea, form, [data-subtasks]')) return
        if (!isMobile) onOpenDetail(task.id)
        else if (selectMode) onToggleSelect(task.id)
        else openActionSheet()
      }
    : undefined
  // Mobile: press-and-hold anywhere on the card to drag. Keyboard dragging stays on the desktop grip,
  // so typing a space in an input inside the card can't start a drag.
  const { onKeyDown: _dragKeyDown, ...touchDragListeners } = dragListeners || {}
  const mobileDrag = isMobile && dragListeners && !selectMode ? touchDragListeners : {}

  return (
    <>
      <div
        onClick={handleCardClick}
        {...mobileDrag}
        className={`relative group flex flex-col md:flex-row md:items-center md:gap-2.5 pl-1 pr-1 py-2 md:px-3.5 md:py-3 min-h-[72px] md:min-h-0 rounded-2xl md:rounded-xl bg-[var(--bg-surface)] border shadow-sm transition-all ${isMobile ? 'no-callout' : ''} ${
          !overlay && onOpenDetail && !completing && !deleting ? 'md:cursor-pointer' : ''
        } ${
          completing  ? 'task-completing'
          : deleting  ? 'task-deleting'
          : isDragging ? 'border-[#3F6B45] shadow-lg opacity-50 rotate-1 scale-[1.02]'
          : isSelected ? 'border-[#3F6B45]'
          : isDetailOpen ? 'shadow'
          : 'border-[var(--border)] md:hover:border-[var(--border-hov)] md:hover:shadow'
        }`}
        style={
          isSelected ? { borderColor: cat.color }
          : isMobile && subtasksOpen && !completing && !deleting ? { borderColor: cat.color, boxShadow: '0 2px 8px rgba(31,42,32,.08)', ...(task.starred ? { backgroundColor: 'var(--bg-starred)' } : {}) }
          : isDetailOpen && !completing && !deleting ? { borderColor: cat.color, ...(task.starred ? { backgroundColor: 'var(--bg-starred)' } : {}) }
          : task.starred && !completing && !deleting ? { backgroundColor: 'var(--bg-starred)' }
          : undefined
        }
      >
        {/* Starred accent bar */}
        {task.starred && !completing && !deleting && (
          <div className="hidden md:block absolute left-0 top-[3px] bottom-[3px] w-[3px] rounded-full" style={{ backgroundColor: '#B8860B' }} />
        )}

        {/* Main row (a plain wrapper on desktop, so desktop layout is unchanged) */}
        <div className="flex items-center gap-1 w-full min-h-[56px] md:min-h-0 md:contents">
        {/* Select checkbox */}
        {selectMode && (
          <button onClick={() => onToggleSelect(task.id)} aria-label={isSelected ? 'Deselect task' : 'Select task'} className="shrink-0 w-14 h-14 flex items-center justify-center md:w-auto md:h-auto md:-m-1 md:p-1 transition-all active:scale-90 checkbox-in">
            <span key={String(isSelected)} className="check-pop">
              {isSelected ? <SquareCheck size={isMobile ? 30 : 18} style={{ color: cat.color }} /> : <Square size={isMobile ? 30 : 18} className="text-[var(--icon-dim)]" />}
            </span>
          </button>
        )}

        {/* Drag handle — only when sortable */}
        {dragListeners && !selectMode && (
          <span {...dragListeners} {...dragAttributes} className="shrink-0 hidden md:flex items-center text-[#8FA390] md:group-hover:text-[#5E6B60] cursor-grab active:cursor-grabbing touch-none select-none transition-colors p-1 -ml-1">
            <GripVertical size={16} />
          </span>
        )}

        {/* Complete circle */}
        {!selectMode && (
          <button
            onClick={() => { if (isMobile) { if (!overlay && !completing) handleComplete() } else if (!pendingComplete) setPendingComplete(true) }}
            aria-label={`Mark “${task.text}” as done`}
            className="shrink-0 w-14 h-14 flex items-center justify-center md:w-auto md:h-auto md:-m-1 md:p-1 rounded-full transition-all active:scale-90 group/check"
            style={{ touchAction: 'manipulation' }}
          >
            <div
              className={`w-[30px] h-[30px] border-[2.5px] md:w-[20px] md:h-[20px] md:border-2 rounded-full transition-all group-hover/check:scale-110 ${completing || pendingComplete ? 'scale-110' : ''}`}
              style={{ borderColor: completing || pendingComplete ? cat.color : 'var(--icon-dim)', backgroundColor: completing || pendingComplete ? cat.color + '33' : 'transparent' }}
              onMouseEnter={e => { if (!completing && !pendingComplete) { e.currentTarget.style.borderColor = cat.color; e.currentTarget.style.backgroundColor = cat.color + '22' } }}
              onMouseLeave={e => { if (!completing && !pendingComplete) { e.currentTarget.style.borderColor = 'var(--icon-dim)'; e.currentTarget.style.backgroundColor = 'transparent' } }}
            />
          </button>
        )}

        {/* Text + subtask progress */}
        <div className="flex-1 min-w-0">
          {isEditing ? (
            <input
              autoFocus value={editText}
              onChange={e => onEditChange(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') onSaveEdit(task.id); if (e.key === 'Escape') onCancelEdit() }}
              onBlur={() => onSaveEdit(task.id)}
              className="w-full text-[var(--text-1)] outline-none bg-transparent border-b pb-px"
              style={{ borderColor: cat.color, fontSize: 16 }}
            />
          ) : (
            <>
              <span
                onDoubleClick={() => !overlay && onStartEdit(task.id, task.text)}
                className="block md:inline text-[18px] md:text-[14px] text-[var(--text-1)] select-none leading-snug cursor-default"
              >{task.text}</span>
              {task.starred && (
                <span className="md:hidden flex items-center gap-1.5 mt-1 text-[15px] font-semibold text-[#8A6500]">
                  <Star size={16} fill="#B8860B" style={{ color: '#B8860B' }} />Starred
                </span>
              )}
              {subtasks.length > 0 && !overlay && (
                <button onClick={() => setSubtasksOpen(p => !p)} aria-expanded={subtasksOpen} className="hidden md:flex items-center gap-1 mt-0.5">
                  <span className="hidden md:inline text-[11px] font-medium" style={{ color: cat.color }}>{doneSubs}/{subtasks.length}</span>
                  <span className="md:hidden text-[15px] font-semibold" style={{ color: cat.color }}>{doneSubs} of {subtasks.length} subtasks</span>
                  <ChevronDown size={isMobile ? 18 : 11} strokeWidth={isMobile ? 2.4 : 2} style={{ color: cat.color, transform: subtasksOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Action buttons */}
        {!isEditing && !selectMode && (
          <div className="flex items-center gap-0.5 shrink-0">

            {pendingComplete ? (
              <div className="flex items-center gap-1.5 actions-expand">
                <button
                  onClick={() => { setPendingComplete(false); handleComplete() }}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-white transition-all active:opacity-80"
                  style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                >
                  Done
                </button>
                <button
                  onClick={() => setPendingComplete(false)}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[var(--text-3)] bg-[var(--bg-subtle)] transition-all active:opacity-80"
                  style={{ touchAction: 'manipulation' }}
                >
                  Undo
                </button>
              </div>
            ) : (
              <>
                {/* ── Mobile: 3-dot trigger only ── */}
                {!overlay && (
                  <button
                    onClick={openActionSheet}
                    aria-label="More actions"
                    className="md:hidden w-12 h-12 flex items-center justify-center rounded-xl text-[var(--text-3)] active:bg-[var(--bg-subtle)] transition-colors"
                    style={{ touchAction: 'manipulation' }}
                  >
                    <MoreHorizontal size={26} strokeWidth={2.4} />
                  </button>
                )}

                {/* ── Desktop: all 4 with hover ── */}
                <div className={`hidden md:flex items-center gap-0.5 transition-opacity ${task.starred ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                  <button title={task.starred ? 'Unstar' : 'Star'} onClick={() => onToggleStar(task.id)} className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${task.starred ? 'text-[#B8860B] hover:text-[#8A6500]' : 'text-[var(--icon-dim)] hover:text-[#B8860B]'}`}>
                    <span key={String(task.starred)} className={task.starred ? 'star-pop' : ''}><Star size={14} fill={task.starred ? 'currentColor' : 'none'} /></span>
                  </button>
                  {!overlay && (
                    <button title="Add subtask" onClick={() => { if ((subtasksOpen || subtasksClosing) && !newSubtaskText.trim()) { closeSubtasks() } else { setSubtasksOpen(true); setAddingSubtask(true) } }} className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--icon-dim)] hover:text-[#3F6B45] transition-all">
                      <ListPlus size={14} />
                    </button>
                  )}
                  <button title="Edit (double-click)" onClick={() => onStartEdit(task.id, task.text)} className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--icon-dim)] hover:text-[#3F6B45] active:bg-[#EEF3EC] transition-all">
                    <Pencil size={14} />
                  </button>
                  <button title="Delete" onClick={() => setConfirmDelete(true)} className="w-9 h-9 flex items-center justify-center rounded-lg text-[#5E6B60] hover:text-[#B42318] active:bg-rose-50 transition-all">
                    <Trash2 size={15} />
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        </div>

        {/* Mobile: subtask progress + Show/Hide */}
        {isMobile && subtasks.length > 0 && !overlay && !isEditing && (
          <div data-subtasks>
            <div className="flex flex-col gap-1.5 pl-[56px] pr-4 pt-0.5 pb-3">
              <span className="text-[15px] font-semibold" style={{ color: cat.color }}>{doneSubs} of {subtasks.length} subtasks done</span>
              <span className="h-1.5 rounded-full bg-[#E2E8E1] overflow-hidden">
                <span className="block h-full rounded-full transition-all duration-300" style={{ width: `${(doneSubs / subtasks.length) * 100}%`, backgroundColor: cat.color }} />
              </span>
            </div>
            {/* Full-width Show/Hide bar — kept well away from the ⋯ button above */}
            <button
              onClick={() => { if (subtasksOpen || subtasksClosing) closeSubtasks(); else setSubtasksOpen(true) }}
              aria-expanded={subtasksOpen}
              className={`-mx-1 w-[calc(100%+8px)] h-[52px] border-t border-[var(--border-sub)] bg-[#F7F9F6] active:bg-[var(--bg-pressed)] text-[17px] font-semibold text-[var(--accent-dark)] flex items-center justify-center gap-1.5 transition-colors ${subtasksOpen || subtasksClosing ? '' : '-mb-2 rounded-b-2xl'}`}
              style={{ touchAction: 'manipulation' }}
            >
              {subtasksOpen ? 'Hide subtasks' : `Show ${subtasks.length} subtask${subtasks.length !== 1 ? 's' : ''}`}
              <ChevronDown size={20} strokeWidth={2.6} style={{ transform: subtasksOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
            </button>
          </div>
        )}

        {/* Mobile: checklist inside the card */}
        {isMobile && (subtasksOpen || subtasksClosing) && !overlay && (
          <div
            data-subtasks
            onTouchStart={e => e.stopPropagation()}
            onMouseDown={e => e.stopPropagation()}
            onKeyDown={e => e.stopPropagation()}
            className={`-mx-1 -mb-2 ${subtasks.length ? '' : 'mt-1.5'} bg-[#F7F9F6] border-t border-[var(--border-sub)] rounded-b-2xl pl-2.5 pr-2 pt-1 pb-1.5 ${subtasksClosing ? 'subtask-section-out' : 'subtask-section-in'}`}
          >
            {subtasks.map((s, i) => (
              <div
                key={s.id}
                className={`flex items-center min-h-[52px] border-b border-[var(--border-sub)] ${removingSubIds.has(s.id) ? 'subtask-row-out' : 'subtask-row-in'}`}
                style={{ animationDelay: removingSubIds.has(s.id) ? '0ms' : `${Math.min(i, 8) * 30}ms` }}
              >
                <button
                  onClick={() => onToggleSubtask(task.id, s.id)}
                  aria-label={s.done ? `Mark “${s.text}” not done` : `Mark “${s.text}” done`}
                  className="w-12 h-12 shrink-0 flex items-center justify-center active:scale-90 transition-transform"
                  style={{ touchAction: 'manipulation' }}
                >
                  <span
                    className="w-[26px] h-[26px] rounded-full flex items-center justify-center transition-colors"
                    style={s.done ? { backgroundColor: cat.color } : { border: '2.5px solid var(--icon-dim)' }}
                  >
                    {s.done && <Check size={16} strokeWidth={3.2} className="text-white" />}
                  </span>
                </button>
                <span className={`flex-1 min-w-0 py-2 text-[17px] leading-snug break-words ${s.done ? 'line-through text-[var(--text-3)]' : 'text-[var(--text-1)]'}`}>{s.text}</span>
              </div>
            ))}
            {addingSubtask ? (
              <form onSubmit={handleAddSubtask} className="flex items-center gap-2 py-2 pl-1">
                <input
                  ref={subtaskInputRef}
                  autoFocus
                  value={newSubtaskText}
                  onChange={e => setNewSubtaskText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') { setAddingSubtask(false); setNewSubtaskText('') } }}
                  onBlur={() => { if (!newSubtaskText.trim()) { if (!subtasks.length) closeSubtasks(); else setAddingSubtask(false) } }}
                  placeholder="Add a subtask…"
                  aria-label="New subtask"
                  enterKeyHint="enter"
                  className="flex-1 min-w-0 h-[52px] px-3.5 rounded-[14px] border-2 bg-[var(--bg-surface)] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none"
                  style={{ borderColor: cat.color, fontSize: 18 }}
                />
                <button
                  type="submit"
                  onPointerDown={e => e.preventDefault()}
                  disabled={!newSubtaskText.trim()}
                  aria-label="Add subtask"
                  className="w-[52px] h-[52px] shrink-0 rounded-[14px] text-white flex items-center justify-center disabled:opacity-50"
                  style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                ><Plus size={24} strokeWidth={2.8} /></button>
              </form>
            ) : (
              <button
                onClick={() => setAddingSubtask(true)}
                className="w-full min-h-[52px] flex items-center text-[17px] font-semibold text-[var(--accent-dark)]"
                style={{ touchAction: 'manipulation' }}
              >
                <span className="w-12 h-12 flex items-center justify-center"><Plus size={22} strokeWidth={2.6} /></span>
                Add subtask
              </button>
            )}
          </div>
        )}

        {confirmDelete && <ConfirmModal message={task.text} onConfirm={() => { setConfirmDelete(false); handleDelete() }} onCancel={() => setConfirmDelete(false)} />}
        {starAnim   && <Star size={22} fill="#B8860B"  className="star-celebrate pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 z-10" style={{ color: '#B8860B' }} />}
        {unstarAnim && <Star size={22} fill="#B8860B"  className="star-fade     pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 z-10" style={{ color: '#B8860B' }} />}
      </div>

      {/* Mobile action sheet — rendered in a portal to escape any transformed ancestor */}
      {(actionSheetOpen || actionSheetClosing) && createPortal(
        <div className="md:hidden fixed inset-0 z-50" onClick={sheetView === 'menu' ? closeActionSheet : undefined}>
          <div className="absolute inset-0 bg-black/40 transition-opacity duration-200" style={{ opacity: actionSheetClosing ? 0 : 1 }} />
          <div
            className={`absolute inset-x-0 bg-[var(--bg-surface)] rounded-t-2xl shadow-xl overflow-y-auto ${actionSheetClosing ? 'sheet-down' : 'sheet-up'}`}
            style={{
              bottom: sheetKbOffset,
              maxHeight: `calc(100vh - ${sheetKbOffset + 24}px)`,
              paddingBottom: sheetKbOffset > 0 ? '12px' : 'calc(env(safe-area-inset-bottom) + 8px)',
              transition: 'bottom 0.28s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Handle */}
            <div className="flex justify-center pt-3 pb-2"><div className="w-11 h-1.5 rounded-full bg-[#8FA390]" /></div>

            {/* Animated view container */}
            <div key={sheetView} className={`overflow-hidden ${sheetViewDir === 'forward' ? 'sheet-view-right' : 'sheet-view-left'}`}>

            {/* ── Menu view ── */}
            {sheetView === 'menu' && <>
              <div className="px-5 pt-1 pb-3 flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-[21px] font-bold leading-snug text-[var(--text-1)] line-clamp-3">{task.text}</p>
                  <p className="text-[16px] text-[var(--text-3)] mt-1">In {cat.name}</p>
                </div>
                <button onClick={closeActionSheet} aria-label="Close" className="w-12 h-12 rounded-full bg-[var(--bg-subtle)] text-[var(--text-1)] flex items-center justify-center shrink-0" style={{ touchAction: 'manipulation' }}>
                  <X size={22} strokeWidth={2.4} />
                </button>
              </div>
              {!overlay && (
                <div className="px-5 pb-2">
                  <button
                    onClick={() => { closeActionSheet(); setTimeout(handleComplete, 220) }}
                    className="w-full h-14 rounded-2xl text-white text-[18px] font-semibold flex items-center justify-center gap-2.5 active:opacity-90"
                    style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                  >
                    <Check size={24} strokeWidth={2.6} />Mark as done
                  </button>
                </div>
              )}
              <div className="px-5">
                <SheetRow
                  icon={Star} fill={task.starred ? 'currentColor' : 'none'}
                  tileStyle={{ backgroundColor: '#FBF3DC', color: '#8A6500' }}
                  label={task.starred ? 'Remove star' : 'Star this task'}
                  onClick={() => { onToggleStar(task.id); closeActionSheet() }}
                />
                <SheetRow icon={Pencil} label="Change wording" onClick={() => { setSheetEditText(task.text); navigateSheet('edit') }} />
                {!overlay && <SheetRow icon={ListPlus} label="Add a subtask" onClick={() => { closeActionSheet(); setSubtasksOpen(true); setAddingSubtask(true) }} />}
                {!overlay && subtasks.length > 0 && <SheetRow icon={ListChecks} label="Edit or remove subtasks" onClick={() => navigateSheet('subtasks')} />}
                <SheetRow icon={Trash2} danger label="Delete task" className="mt-2" onClick={() => { setConfirmDelete(true); closeActionSheet() }} />
              </div>
              <div className="px-5 pt-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
                <button onClick={closeActionSheet} className="w-full h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors" style={{ touchAction: 'manipulation' }}>
                  Cancel
                </button>
              </div>
            </>}

            {/* ── Edit view ── */}
            {sheetView === 'edit' && <>
              <div className="flex items-center gap-3 px-4 pb-3 border-b border-[var(--border-sub)]">
                <button onClick={backToMenu} aria-label="Back" className="w-12 h-12 flex items-center justify-center rounded-xl text-[var(--text-1)] active:bg-[var(--bg-subtle)] transition-colors" style={{ touchAction: 'manipulation' }}>
                  <ChevronLeft size={26} strokeWidth={2.4} />
                </button>
                <span className="text-[20px] font-bold text-[var(--text-1)]">Change wording</span>
              </div>
              <div className="px-4 py-3">
                <textarea
                  ref={sheetEditRef}
                  value={sheetEditText}
                  onChange={e => setSheetEditText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') backToMenu() }}
                  rows={2}
                  className="w-full px-4 py-3 rounded-xl border text-[var(--text-1)] outline-none resize-none shadow-sm"
                  style={{ borderColor: cat.color + 'BB', fontSize: 18 }}
                />
              </div>
              <div className="px-4 flex flex-col gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
                <button
                  onClick={() => { if (sheetEditText.trim()) { onRenameTask(task.id, sheetEditText.trim()); closeActionSheet() } }}
                  className="w-full h-14 rounded-2xl text-[18px] font-semibold text-white transition-colors active:opacity-80"
                  style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                >
                  Save
                </button>
                <button onClick={backToMenu} className="w-full h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors" style={{ touchAction: 'manipulation' }}>
                  Cancel
                </button>
              </div>
            </>}

            {/* ── Add Subtask view ── */}
            {sheetView === 'subtask' && <>
              <div className="flex items-center gap-3 px-4 pb-3 border-b border-[var(--border-sub)]">
                <button onClick={backToMenu} aria-label="Back" className="w-12 h-12 flex items-center justify-center rounded-xl text-[var(--text-1)] active:bg-[var(--bg-subtle)] transition-colors" style={{ touchAction: 'manipulation' }}>
                  <ChevronLeft size={26} strokeWidth={2.4} />
                </button>
                <span className="text-[20px] font-bold text-[var(--text-1)]">Add a subtask</span>
              </div>
              <div className="px-4 py-3">
                <input
                  ref={sheetSubRef}
                  value={sheetSubtaskText}
                  onChange={e => setSheetSubtaskText(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && sheetSubtaskText.trim()) { onAddSubtask(task.id, sheetSubtaskText.trim(), Date.now()); closeActionSheet() }
                    if (e.key === 'Escape') backToMenu()
                  }}
                  placeholder="Subtask name…"
                  className="w-full px-4 py-3 rounded-xl border text-[var(--text-1)] placeholder-[var(--text-5)] outline-none shadow-sm"
                  style={{ borderColor: cat.color + 'BB', fontSize: 18 }}
                />
              </div>
              <div className="px-4 flex flex-col gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
                <button
                  onClick={() => { if (sheetSubtaskText.trim()) { onAddSubtask(task.id, sheetSubtaskText.trim(), Date.now()); closeActionSheet() } }}
                  className="w-full h-14 rounded-2xl text-[18px] font-semibold text-white transition-colors active:opacity-80"
                  style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                >
                  Add
                </button>
                <button onClick={backToMenu} className="w-full h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors" style={{ touchAction: 'manipulation' }}>
                  Cancel
                </button>
              </div>
            </>}

            {/* ── Manage Subtasks view ── */}
            {sheetView === 'subtasks' && <>
              <div className="flex items-center gap-3 px-4 pb-3 border-b border-[var(--border-sub)]">
                <button onClick={backToMenu} aria-label="Back" className="w-12 h-12 flex items-center justify-center rounded-xl text-[var(--text-1)] active:bg-[var(--bg-subtle)] transition-colors" style={{ touchAction: 'manipulation' }}>
                  <ChevronLeft size={26} strokeWidth={2.4} />
                </button>
                <span className="text-[20px] font-bold text-[var(--text-1)]">Subtasks</span>
              </div>
              <div className="py-1">
                {subtasks.map(s => (
                  <div key={s.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-4 h-4 rounded-full border-2 shrink-0 flex items-center justify-center" style={{ borderColor: s.done ? cat.color : 'var(--icon-dim)', backgroundColor: s.done ? cat.color : 'transparent' }}>
                      {s.done && <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                    </div>
                    <span className={`flex-1 text-[17px] leading-snug ${s.done ? 'line-through text-[var(--text-3)]' : 'text-[var(--text-1)]'}`}>{s.text}</span>
                    <button
                      onClick={() => { setSheetEditSubId(s.id); setSheetEditSubText(s.text); navigateSheet('edit-subtask') }}
                      className="w-12 h-12 flex items-center justify-center rounded-xl active:bg-[var(--bg-subtle)] transition-colors"
                      style={{ touchAction: 'manipulation' }}
                    >
                      <Pencil size={20} className="text-[var(--text-2)]" />
                    </button>
                    <button
                      onClick={() => setPendingDeleteSubId(s.id)}
                      className="w-12 h-12 flex items-center justify-center rounded-xl active:bg-rose-50 transition-colors"
                      style={{ touchAction: 'manipulation' }}
                    >
                      <Trash2 size={20} className="text-[#B42318]" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="px-4 pt-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 24px)' }}>
                {pendingDeleteSubId ? (() => {
                  const sub = subtasks.find(s => s.id === pendingDeleteSubId)
                  return (
                    <div className="view-enter">
                      <p className="text-[16px] text-[var(--text-3)] text-center mb-2.5 px-1 truncate">Remove "{sub?.text}"?</p>
                      <div className="flex gap-2">
                        <button onClick={() => setPendingDeleteSubId(null)} className="flex-1 h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors" style={{ touchAction: 'manipulation' }}>Cancel</button>
                        <button onClick={() => { onRemoveSubtask(task.id, pendingDeleteSubId); setPendingDeleteSubId(null); if (subtasks.length === 1) backToMenu() }} className="flex-1 h-14 rounded-2xl bg-rose-50 text-[18px] font-semibold text-[#B42318] active:bg-rose-100 transition-colors" style={{ touchAction: 'manipulation' }}>Remove</button>
                      </div>
                    </div>
                  )
                })() : (
                  <button onClick={backToMenu} className="w-full h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors" style={{ touchAction: 'manipulation' }}>Done</button>
                )}
              </div>
            </>}

            {/* ── Edit Subtask view ── */}
            {sheetView === 'edit-subtask' && <>
              <div className="flex items-center gap-3 px-4 pb-3 border-b border-[var(--border-sub)]">
                <button onClick={backToSubtasks} aria-label="Back" className="w-12 h-12 flex items-center justify-center rounded-xl text-[var(--text-1)] active:bg-[var(--bg-subtle)] transition-colors" style={{ touchAction: 'manipulation' }}>
                  <ChevronLeft size={26} strokeWidth={2.4} />
                </button>
                <span className="text-[20px] font-bold text-[var(--text-1)]">Edit subtask</span>
              </div>
              <div className="px-4 pt-4">
                <textarea
                  ref={sheetEditSubRef}
                  value={sheetEditSubText}
                  onChange={e => setSheetEditSubText(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (sheetEditSubText.trim()) { onEditSubtask(task.id, sheetEditSubId, sheetEditSubText); backToSubtasks() } } }}
                  rows={3}
                  className="w-full px-4 py-3 rounded-xl border text-[var(--text-1)] outline-none resize-none shadow-sm transition-colors"
                  style={{ borderColor: cat.color + '88', fontSize: 18 }}
                />
              </div>
              <div className="px-4 pt-3 flex gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
                <button
                  onClick={backToSubtasks}
                  className="flex-1 h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors"
                  style={{ touchAction: 'manipulation' }}
                >Cancel</button>
                <button
                  onClick={() => { if (sheetEditSubText.trim()) { onEditSubtask(task.id, sheetEditSubId, sheetEditSubText); backToSubtasks() } }}
                  className="flex-1 h-14 rounded-2xl text-[18px] font-semibold text-white transition-colors"
                  style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                >Save</button>
              </div>
            </>}

            </div>{/* end animated view container */}
          </div>
        </div>,
        document.body
      )}

      {/* Subtasks (desktop) */}
      {!isMobile && (subtasksOpen || subtasksClosing) && !overlay && (
        <div
          className={`ml-4 md:ml-6 mt-1.5 mb-1 space-y-1.5 ${subtasksClosing ? 'subtask-section-out' : 'subtask-section-in'}`}
        >
          {subtasks.map((s, i) => (
            <div
              key={s.id}
              className={`group/sub flex items-center gap-2.5 px-3 py-2.5 rounded-xl border ${removingSubIds.has(s.id) ? 'subtask-row-out' : 'subtask-row-in'}`}
              style={{ backgroundColor: cat.light, borderColor: cat.color + '40', animationDelay: removingSubIds.has(s.id) ? '0ms' : `${Math.min(i, 8) * 35}ms` }}
            >
              <button onClick={() => onToggleSubtask(task.id, s.id)} aria-label={s.done ? 'Mark subtask not done' : 'Mark subtask done'} className="shrink-0 -m-2.5 p-2.5 md:-m-1 md:p-1 active:scale-90 transition-transform" style={{ touchAction: 'manipulation' }}>
                <div className="w-6 h-6 md:w-5 md:h-5 rounded-full border-2 flex items-center justify-center transition-all" style={{ borderColor: s.done ? cat.color : 'var(--icon-dim)', backgroundColor: s.done ? cat.color : 'transparent' }}>
                  {s.done && <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                </div>
              </button>
              {editingSubId === s.id ? (
                <input
                  autoFocus
                  value={editSubText}
                  onChange={e => setEditSubText(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') { onEditSubtask(task.id, s.id, editSubText); setEditingSubId(null) }
                    if (e.key === 'Escape') setEditingSubId(null)
                  }}
                  onBlur={() => { onEditSubtask(task.id, s.id, editSubText); setEditingSubId(null) }}
                  className="flex-1 text-[var(--text-1)] outline-none bg-transparent border-b pb-px"
                  style={{ borderColor: cat.color, fontSize: 16 }}
                />
              ) : (
                <span
                  onDoubleClick={() => { setEditingSubId(s.id); setEditSubText(s.text) }}
                  className={`flex-1 leading-snug cursor-text text-[17px] md:text-[14px] ${s.done ? 'line-through text-[var(--text-3)]' : 'text-[var(--text-1)]'}`}
                  style={{ touchAction: 'manipulation' }}
                >{s.text}</span>
              )}
              <button onClick={() => { setEditingSubId(s.id); setEditSubText(s.text) }} className="hidden md:flex md:opacity-0 md:group-hover/sub:opacity-100 md:w-8 md:h-8 items-center justify-center rounded-lg text-[#5E6B60] hover:text-[#3F6B45] active:text-[#3F6B45] transition-all" style={{ touchAction: 'manipulation' }}>
                <Pencil size={13} />
              </button>
              <button onClick={() => handleRemoveSubtask(s.id)} className="hidden md:flex md:opacity-0 md:group-hover/sub:opacity-100 md:w-8 md:h-8 items-center justify-center rounded-lg text-[#5E6B60] hover:text-[#B42318] active:text-[#B42318] transition-all" style={{ touchAction: 'manipulation' }}>
                <X size={14} />
              </button>
            </div>
          ))}
          {addingSubtask ? (
            <form onSubmit={handleAddSubtask} className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border" style={{ backgroundColor: cat.light, borderColor: cat.color + '40' }}>
              <div className="w-5 h-5 rounded-full border-2 shrink-0" style={{ borderColor: cat.color + '80' }} />
              <input
                ref={subtaskInputRef} autoFocus
                value={newSubtaskText} onChange={e => setNewSubtaskText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Escape') { setAddingSubtask(false); setNewSubtaskText('') } }}
                onBlur={() => { if (!newSubtaskText.trim()) { if (!task.subtasks?.length) closeSubtasks(); else setAddingSubtask(false) } }}
                placeholder="Add subtask…"
                className="flex-1 text-[var(--text-1)] placeholder-[var(--text-6)] outline-none bg-transparent"
                style={{ fontSize: 16 }}
              />
              {newSubtaskText.trim() && (
                <button type="submit" className="text-[11px] font-semibold px-2.5 py-1 rounded-lg text-white shrink-0" style={{ backgroundColor: cat.color }}>Add</button>
              )}
            </form>
          ) : subtasks.length > 0 ? (
            <button onClick={() => setAddingSubtask(true)} className="flex items-center gap-1.5 w-full px-3 py-2 rounded-xl border border-dashed transition-colors" style={{ borderColor: cat.color + '55', color: cat.color, fontSize: 13, opacity: 0.7 }}>
              <Plus size={13} />Add subtask
            </button>
          ) : null}
        </div>
      )}
    </>
  )
}

// ── Archive Row ────────────────────────────────────────────────────────────

function ArchiveRow({ task, cat, onRestore, onDelete, clearing = false, clearingIndex = 0 }) {
  const subtasks = task.subtasks ?? []
  return (
    <div
      className={`px-3 md:px-3.5 py-2 md:py-3 rounded-2xl md:rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] shadow-sm ${clearing ? 'task-deleting' : ''}`}
      style={clearing ? { animationDelay: `${clearingIndex * 35}ms` } : undefined}
    >
      <div className="flex items-center gap-2.5">
        <div className="shrink-0 w-[20px] h-[20px] rounded-full flex items-center justify-center" style={{ backgroundColor: cat.color }}>
          <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <span className="flex-1 leading-snug line-through text-[var(--text-3)] select-none text-[17px] md:text-[14px]">{task.text}</span>
        <button onClick={() => onRestore(task.id)} className="text-[16px] md:text-[12px] text-[var(--accent-dark)] md:text-[var(--text-3)] hover:text-[#2E5233] px-4 md:px-3 h-12 md:h-9 rounded-xl md:rounded-lg bg-[var(--accent-tint)] md:bg-transparent hover:bg-[#EEF3EC] transition-all font-semibold md:font-medium shrink-0">
          Restore
        </button>
        <button onClick={() => onDelete(task.id)} aria-label="Delete permanently" className="w-12 h-12 md:w-9 md:h-9 flex items-center justify-center rounded-lg text-[#5E6B60] hover:text-[#B42318] active:bg-rose-50 transition-all shrink-0">
          <Trash2 size={15} />
        </button>
      </div>
      {subtasks.length > 0 && (
        <div className="ml-[28px] mt-1.5 pl-3 border-l-2 space-y-1" style={{ borderColor: cat.color + '55' }}>
          {subtasks.map(s => (
            <div key={s.id} className="flex items-center gap-2 py-0.5">
              <div className="w-3.5 h-3.5 rounded-full shrink-0 flex items-center justify-center" style={{ backgroundColor: cat.color }}>
                <svg className="w-2 h-2 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <span className="text-[12px] line-through text-[var(--text-4)] leading-snug">{s.text}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ── Search Row ─────────────────────────────────────────────────────────────

function SearchRow({ showList = true, task, cat, isEditing, editText, onEditChange, onStartEdit, onSaveEdit, onCancelEdit, onArchive, onDelete, onToggleStar, onRenameTask }) {
  const [unstarring, setUnstarring]               = useState(false)
  const [confirmDelete, setConfirmDelete]         = useState(false)
  const [actionSheetOpen, setActionSheetOpen]     = useState(false)
  const [actionSheetClosing, setActionSheetClosing] = useState(false)
  const [sheetView, setSheetView]                 = useState('menu')
  const [sheetViewDir, setSheetViewDir]           = useState('forward')
  const [sheetEditText, setSheetEditText]         = useState('')
  const [sheetKbOffset, setSheetKbOffset]         = useState(0)
  const sheetEditRef = useRef()

  const openActionSheet  = () => { setSheetView('menu'); setActionSheetOpen(true) }
  const closeActionSheet = () => {
    setActionSheetClosing(true)
    setTimeout(() => { setActionSheetOpen(false); setActionSheetClosing(false); setSheetView('menu') }, 200)
  }
  const navigateSheet = (view) => { setSheetViewDir('forward'); setSheetView(view) }
  const backToMenu    = () => { setSheetViewDir('back'); setSheetView('menu') }

  useEffect(() => {
    if (!actionSheetOpen || sheetView !== 'edit') return
    const t = setTimeout(() => sheetEditRef.current?.focus(), 50)
    return () => clearTimeout(t)
  }, [actionSheetOpen, sheetView])

  useEffect(() => {
    if (!actionSheetOpen || sheetView !== 'edit') { setSheetKbOffset(0); return }
    const update = () => {
      const vv = window.visualViewport
      setSheetKbOffset(vv ? Math.max(0, window.innerHeight - vv.offsetTop - vv.height) : 0)
    }
    window.visualViewport?.addEventListener('resize', update)
    window.visualViewport?.addEventListener('scroll', update)
    update()
    return () => {
      window.visualViewport?.removeEventListener('resize', update)
      window.visualViewport?.removeEventListener('scroll', update)
      setSheetKbOffset(0)
    }
  }, [actionSheetOpen, sheetView])

  const toggleStarWithAnim = () => {
    if (task.starred) { setUnstarring(true); setTimeout(() => onToggleStar(task.id), 200) }
    else { onToggleStar(task.id) }
  }

  return (
    <>
      <div
        onClick={e => { if (window.matchMedia('(max-width: 767px)').matches && !isEditing && !e.target.closest('button, input, textarea')) openActionSheet() }}
        className={`group flex items-center gap-1 md:gap-2.5 pl-1 pr-1 py-2 md:px-3.5 md:py-3 min-h-[72px] md:min-h-0 rounded-2xl md:rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] shadow-sm ${unstarring ? 'task-unstarring' : ''}`}
      >
        <button onClick={() => onArchive(task.id)} aria-label={`Mark “${task.text}” as done`} className="shrink-0 w-14 h-14 flex items-center justify-center md:w-auto md:h-auto md:-m-1 md:p-1 rounded-full active:scale-90 transition-transform" style={{ touchAction: 'manipulation' }}>
          <div className="w-[30px] h-[30px] border-[2.5px] md:w-[20px] md:h-[20px] md:border-2 rounded-full" style={{ borderColor: 'var(--icon-dim)' }} />
        </button>
        {isEditing ? (
          <input
            autoFocus value={editText}
            onChange={e => onEditChange(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') onSaveEdit(task.id); if (e.key === 'Escape') onCancelEdit() }}
            onBlur={() => onSaveEdit(task.id)}
            className="flex-1 text-[var(--text-1)] outline-none bg-transparent border-b pb-px"
            style={{ borderColor: cat.color, fontSize: 16 }}
          />
        ) : (
          <span className="flex-1 min-w-0 flex flex-col">
            <span className="text-[18px] md:text-[14px] text-[var(--text-1)] select-none leading-snug">{task.text}</span>
            <span className={`${showList ? 'flex' : 'hidden'} md:hidden items-center gap-1.5 mt-1 text-[15px] font-semibold`} style={{ color: cat.color }}>
              <CatIcon cat={cat} size={16} strokeWidth={2.2} />{cat.name}
            </span>
          </span>
        )}
        <div className="flex items-center gap-1 shrink-0">
          <span className="hidden md:flex text-[11px] font-semibold px-2 py-1 rounded-full items-center gap-1" style={{ backgroundColor: cat.light, color: cat.dark }}>
            <CatIcon cat={cat} size={10} />
            {cat.name}
          </span>
          {!isEditing && (
            <>
              {/* Mobile: 3-dot trigger */}
              <button onClick={openActionSheet} aria-label="More actions" className="md:hidden w-12 h-12 flex items-center justify-center rounded-xl text-[var(--text-3)] active:bg-[var(--bg-subtle)] transition-colors" style={{ touchAction: 'manipulation' }}>
                <MoreHorizontal size={26} strokeWidth={2.4} />
              </button>
              {/* Desktop: full controls */}
              <div className={`hidden md:flex items-center gap-0.5 transition-opacity ${task.starred ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                <button onClick={toggleStarWithAnim} className={`w-9 h-9 flex items-center justify-center rounded-lg transition-colors ${task.starred ? 'text-[#B8860B] hover:text-[#8A6500]' : 'text-[var(--icon-dim)] hover:text-[#B8860B]'}`}>
                  <span key={String(task.starred)} className={task.starred ? 'star-pop' : ''}>
                    <Star size={14} fill={task.starred ? 'currentColor' : 'none'} />
                  </span>
                </button>
                <button onClick={() => onStartEdit(task.id, task.text)} className="w-9 h-9 flex items-center justify-center rounded-lg text-[var(--icon-dim)] hover:text-[#3F6B45] active:bg-[#EEF3EC] transition-all">
                  <Pencil size={14} />
                </button>
                <button onClick={() => setConfirmDelete(true)} className="w-9 h-9 flex items-center justify-center rounded-lg text-[#5E6B60] hover:text-[#B42318] active:bg-rose-50 transition-all">
                  <Trash2 size={15} />
                </button>
              </div>
            </>
          )}
        </div>
        {confirmDelete && <ConfirmModal message={task.text} onConfirm={() => { setConfirmDelete(false); onDelete(task.id) }} onCancel={() => setConfirmDelete(false)} />}
      </div>

      {/* Mobile action sheet */}
      {(actionSheetOpen || actionSheetClosing) && createPortal(
        <div className="md:hidden fixed inset-0 z-50" onClick={sheetView === 'menu' ? closeActionSheet : undefined}>
          <div className="absolute inset-0 bg-black/40 transition-opacity duration-200" style={{ opacity: actionSheetClosing ? 0 : 1 }} />
          <div
            className={`absolute inset-x-0 bg-[var(--bg-surface)] rounded-t-2xl shadow-xl overflow-y-auto ${actionSheetClosing ? 'sheet-down' : 'sheet-up'}`}
            style={{
              bottom: sheetKbOffset,
              maxHeight: `calc(100vh - ${sheetKbOffset + 24}px)`,
              transition: 'bottom 0.28s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <div className="flex justify-center pt-3 pb-2"><div className="w-11 h-1.5 rounded-full bg-[#8FA390]" /></div>

            <div key={sheetView} className={`overflow-hidden ${sheetViewDir === 'forward' ? 'sheet-view-right' : 'sheet-view-left'}`}>

              {/* Menu */}
              {sheetView === 'menu' && <>
                <div className="px-5 pt-1 pb-3 flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-[21px] font-bold leading-snug text-[var(--text-1)] line-clamp-3">{task.text}</p>
                    <p className="text-[16px] text-[var(--text-3)] mt-1">In {cat.name}</p>
                  </div>
                  <button onClick={closeActionSheet} aria-label="Close" className="w-12 h-12 rounded-full bg-[var(--bg-subtle)] text-[var(--text-1)] flex items-center justify-center shrink-0" style={{ touchAction: 'manipulation' }}>
                    <X size={22} strokeWidth={2.4} />
                  </button>
                </div>
                <div className="px-5 pb-2">
                  <button
                    onClick={() => { closeActionSheet(); setTimeout(() => onArchive(task.id), 220) }}
                    className="w-full h-14 rounded-2xl text-white text-[18px] font-semibold flex items-center justify-center gap-2.5 active:opacity-90"
                    style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                  >
                    <Check size={24} strokeWidth={2.6} />Mark as done
                  </button>
                </div>
                <div className="px-5">
                  <SheetRow
                    icon={Star} fill={task.starred ? 'currentColor' : 'none'}
                    tileStyle={{ backgroundColor: '#FBF3DC', color: '#8A6500' }}
                    label={task.starred ? 'Remove star' : 'Star this task'}
                    onClick={() => { toggleStarWithAnim(); closeActionSheet() }}
                  />
                  <SheetRow icon={Pencil} label="Change wording" onClick={() => { setSheetEditText(task.text); navigateSheet('edit') }} />
                  <SheetRow icon={Trash2} danger label="Delete task" className="mt-2" onClick={() => { setConfirmDelete(true); closeActionSheet() }} />
                </div>
                <div className="px-5 pt-3" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
                  <button onClick={closeActionSheet} className="w-full h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors" style={{ touchAction: 'manipulation' }}>Cancel</button>
                </div>
              </>}

              {/* Edit */}
              {sheetView === 'edit' && <>
                <div className="flex items-center gap-3 px-4 pb-3 border-b border-[var(--border-sub)]">
                  <button onClick={backToMenu} aria-label="Back" className="w-12 h-12 flex items-center justify-center rounded-xl text-[var(--text-1)] active:bg-[var(--bg-subtle)] transition-colors" style={{ touchAction: 'manipulation' }}>
                    <ChevronLeft size={26} strokeWidth={2.4} />
                  </button>
                  <span className="text-[20px] font-bold text-[var(--text-1)]">Change wording</span>
                </div>
                <div className="px-4 py-3">
                  <textarea
                    ref={sheetEditRef}
                    value={sheetEditText}
                    onChange={e => setSheetEditText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Escape') backToMenu() }}
                    rows={2}
                    className="w-full px-4 py-3 rounded-xl border text-[var(--text-1)] outline-none resize-none shadow-sm"
                    style={{ borderColor: cat.color + 'BB', fontSize: 18 }}
                  />
                </div>
                <div className="px-4 flex flex-col gap-2" style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 20px)' }}>
                  <button
                    onClick={() => { if (sheetEditText.trim()) { onRenameTask(task.id, sheetEditText.trim()); closeActionSheet() } }}
                    className="w-full h-14 rounded-2xl text-[18px] font-semibold text-white transition-colors active:opacity-80"
                    style={{ backgroundColor: cat.color, touchAction: 'manipulation' }}
                  >Save</button>
                  <button onClick={backToMenu} className="w-full h-14 rounded-2xl bg-[var(--bg-subtle)] text-[18px] font-semibold text-[var(--text-1)] active:bg-[var(--bg-pressed)] transition-colors" style={{ touchAction: 'manipulation' }}>Cancel</button>
                </div>
              </>}

            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}

// ── New Category Form ──────────────────────────────────────────────────────

function NewCatForm({ name, setName, color, setColor, icon, setIcon, onSubmit, onClose, mobile }) {
  const PreviewIcon = ICON_MAP[icon]
  return (
    <form onSubmit={onSubmit} className={mobile ? '' : 'mx-1 mt-1 p-3 bg-[var(--bg-surface)] rounded-xl border border-[var(--border-nav)] shadow-sm'}>
      {/* Name + live icon preview */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className={`${mobile ? 'w-14 h-14 rounded-[14px]' : 'w-8 h-8 rounded-lg'} flex items-center justify-center shrink-0 transition-colors`} style={{ backgroundColor: color.light }}>
          {PreviewIcon && <PreviewIcon size={mobile ? 26 : 16} style={{ color: darkenTo(color.color, 5) }} strokeWidth={mobile ? 2 : 1.8} />}
        </div>
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Escape' && onClose()}
          placeholder="List name…"
          aria-label="List name"
          enterKeyHint="enter"
          className={`flex-1 min-w-0 text-[var(--text-1)] placeholder-[var(--text-5)] outline-none ${mobile ? 'h-14 px-4 rounded-2xl border-[1.5px] border-[var(--border-inp)]' : 'border-b border-[var(--border)] pb-1.5'}`}
          style={{ fontSize: mobile ? 18 : 16 }}
        />
      </div>

      {/* Color swatches */}
      <p className={mobile ? 'text-[16px] font-semibold text-[var(--text-1)] mb-2' : 'text-[10px] font-semibold uppercase tracking-wider text-[var(--text-3)] mb-1.5'}>Color</p>
      <div className={`flex flex-wrap ${mobile ? 'gap-2.5 mb-5' : 'gap-2 mb-3'}`}>
        {PALETTE.map(p => (
          <button
            key={p.color} type="button" onClick={() => setColor(p)}
            aria-label="Choose color" aria-pressed={color.color === p.color}
            className={`rounded-full flex items-center justify-center transition-transform hover:scale-110 active:scale-95 ${mobile ? 'w-9 h-9' : 'w-5 h-5'}`}
            style={{ backgroundColor: p.color, outline: color.color === p.color ? '2.5px solid var(--text-1)' : 'none', outlineOffset: 2 }}
          >
            {color.color === p.color && <Check size={mobile ? 20 : 12} strokeWidth={3} className="text-white" />}
          </button>
        ))}
      </div>

      {/* Icon picker */}
      <p className={mobile ? 'text-[16px] font-semibold text-[var(--text-1)] mb-2' : 'text-[10px] font-semibold uppercase tracking-wider text-[var(--text-3)] mb-1.5'}>Icon</p>
      <div className={`grid ${mobile ? 'grid-cols-6 gap-2 mb-5' : 'grid-cols-8 gap-1 mb-3'}`}>
        {CUSTOM_ICONS.map(name => {
          const Ic = ICON_MAP[name]
          if (!Ic) return null
          const selected = icon === name
          return (
            <button
              key={name} type="button" onClick={() => setIcon(name)}
              aria-label={name} aria-pressed={selected}
              className={`flex items-center justify-center transition-all active:scale-90 ${mobile ? 'w-full aspect-square rounded-xl' : 'w-7 h-7 rounded-lg'}`}
              style={{
                backgroundColor: selected ? color.color + '33' : 'transparent',
                color: selected ? darkenTo(color.color, 5) : 'var(--text-3)',
                outline: selected ? `${mobile ? 2 : 1.5}px solid ${darkenTo(color.color, 5)}` : 'none',
              }}
            >
              <Ic size={mobile ? 22 : 14} strokeWidth={mobile ? 2 : 1.8} />
            </button>
          )
        })}
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          className={`flex-1 text-white font-semibold hover:opacity-80 active:scale-95 transition-all ${mobile ? 'h-14 rounded-2xl text-[18px]' : 'py-1.5 rounded-xl text-[11px]'}`}
          style={{ backgroundColor: darkenTo(color.color, 5) }}
        >
          Add list
        </button>
        <button
          type="button" onClick={onClose}
          className={`flex-1 bg-[#F0F2EF] hover:bg-[#E5E8E4] transition-colors ${mobile ? 'h-14 rounded-2xl text-[18px] font-semibold text-[var(--text-1)]' : 'py-1.5 rounded-xl text-[11px] font-medium text-[var(--text-3)]'}`}
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

// ── Sortable category card wrapper ─────────────────────────────────────────

function SortableCatCard({ id, className = '', children }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id })
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 10 : 'auto' }}
      className={`bg-[var(--bg-surface)] rounded-[18px] md:rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden ${isDragging ? 'opacity-50 shadow-lg' : ''} ${className}`}
    >
      {children(listeners, attributes)}
    </div>
  )
}

// ── Settings Page ──────────────────────────────────────────────────────────

function SettingsPage({ categories, tasks, onUpdate, onDelete, onAdd, onReorder, onRestoreTask, onDeleteTask, user, onSignOut, clearingIds, clearingOrderMap, initialShowAdd = false }) {
  const isMobile = useIsMobile()
  const [changePwOpen, setChangePwOpen] = useState(false)
  const [pwCurrent, setPwCurrent]       = useState('')
  const [pwNew, setPwNew]               = useState('')
  const [pwConfirm, setPwConfirm]       = useState('')
  const [pwError, setPwError]           = useState('')
  const [pwSuccess, setPwSuccess]       = useState(false)
  const [pwLoading, setPwLoading]       = useState(false)

  const handleChangePw = async e => {
    e.preventDefault()
    setPwError('')
    if (pwNew.length < 6) { setPwError('Password must be at least 6 characters'); return }
    if (pwNew !== pwConfirm) { setPwError('Passwords do not match'); return }
    setPwLoading(true)
    const { error } = await supabase.auth.updateUser({ password: pwNew })
    setPwLoading(false)
    if (error) { setPwError(error.message); return }
    setPwSuccess(true)
    setPwNew(''); setPwConfirm('')
    setTimeout(() => { setPwSuccess(false); setChangePwOpen(false) }, 2000)
  }
  const [editingId, setEditingId]     = useState(null)
  const [editName, setEditName]       = useState('')
  const [editColor, setEditColor]     = useState(PALETTE[0])
  const [editIcon, setEditIcon]       = useState(CUSTOM_ICONS[0])
  const [deletingId, setDeletingId]   = useState(null)
  const [exitingCatId, setExitingCatId] = useState(null)
  const [newCatId, setNewCatId]       = useState(null)
  const [showAdd, setShowAdd]         = useState(initialShowAdd)
  const [addName, setAddName]         = useState('')
  const [addColor, setAddColor]       = useState(PALETTE[0])
  const [addIcon, setAddIcon]         = useState(CUSTOM_ICONS[0])

  const catSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor,   { activationConstraint: { delay: 200, tolerance: 8 } }),
  )

  const handleCatDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return
    const oldIdx = categories.findIndex(c => c.id === active.id)
    const newIdx = categories.findIndex(c => c.id === over.id)
    if (oldIdx === -1 || newIdx === -1) return
    const next = [...categories]
    const [moved] = next.splice(oldIdx, 1)
    next.splice(newIdx, 0, moved)
    onReorder(next)
  }

  const startEdit = cat => {
    setEditingId(cat.id)
    setEditName(cat.name)
    const stored = cat.baseColor ?? cat.color
    setEditColor(PALETTE.find(p => p.color === stored) ?? { color: stored, light: cat.light, dark: cat.baseDark ?? cat.dark })
    setEditIcon(cat.iconName ?? CUSTOM_ICONS[0])
    setDeletingId(null)
    setShowAdd(false)
  }

  const saveEdit = () => {
    if (!editName.trim()) return
    onUpdate(editingId, { name: editName.trim(), iconName: editIcon, ...editColor })
    setEditingId(null)
  }

  const handleAdd = e => {
    e.preventDefault()
    if (!addName.trim()) return
    const id = onAdd({ name: addName.trim(), iconName: addIcon, ...addColor })
    setNewCatId(id)
    setTimeout(() => setNewCatId(null), 400)
    setAddName(''); setAddColor(PALETTE[0]); setAddIcon(CUSTOM_ICONS[0]); setShowAdd(false)
  }

  return (
    <div>
      {/* Header — desktop only; mobile shows title in top bar */}
      <div className="hidden md:flex items-center gap-2.5 mb-7">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-[#EEF3EC]">
          <Settings size={20} style={{ color: '#3F6B45' }} strokeWidth={1.75} />
        </div>
        <h2 className="text-xl font-semibold text-[var(--text-1)]">Settings</h2>
      </div>

      {/* Categories section */}
      <h3 className="text-[18px] font-bold text-[var(--text-1)] mb-2.5 md:text-[10px] md:font-semibold md:uppercase md:tracking-widest md:text-[var(--text-3)] md:mb-3">Your lists</h3>
      <DndContext sensors={catSensors} collisionDetection={closestCenter} onDragEnd={handleCatDragEnd}>
        <SortableContext items={categories.map(c => c.id)} strategy={verticalListSortingStrategy}>
      <div className="space-y-2.5 md:space-y-2">
        {categories.map(cat => {
          const activeCount   = tasks.filter(t => t.category === cat.id && !t.archived).length
          const archivedCount = tasks.filter(t => t.category === cat.id &&  t.archived).length
          const isEditing  = editingId  === cat.id
          const isDeleting = deletingId === cat.id
          const previewCat = isEditing
            ? { iconName: editIcon, color: editColor.color, light: editColor.light, dark: editColor.dark }
            : cat

          return (
            <SortableCatCard key={cat.id} id={cat.id} className={newCatId === cat.id ? 'cat-entering' : exitingCatId === cat.id ? 'cat-exiting' : ''}>
              {(dragListeners, dragAttributes) => (<>

              {/* Row */}
              {!isDeleting && (
                <div className="flex items-center gap-2.5 md:gap-3 pl-1.5 pr-2 md:px-4 min-h-[76px] md:min-h-0 md:py-3.5">
                  <span
                    {...(isEditing ? {} : dragListeners)}
                    {...(isEditing ? {} : dragAttributes)}
                    aria-label="Drag to reorder"
                    className={`shrink-0 flex items-center justify-center w-8 h-12 md:w-auto md:h-auto text-[var(--text-4)] md:text-[#8FA390] touch-none select-none transition-colors md:p-1 md:-ml-1 ${isEditing ? 'opacity-0 pointer-events-none' : 'cursor-grab active:cursor-grabbing hover:text-[#5E6B60]'}`}
                  >
                    <GripVertical size={isMobile ? 22 : 16} />
                  </span>
                  <div className="w-[52px] h-[52px] rounded-[14px] md:w-9 md:h-9 md:rounded-xl flex items-center justify-center shrink-0 transition-colors" style={{ backgroundColor: previewCat.light ?? cat.light }}>
                    <CatIcon cat={previewCat} size={isMobile ? 26 : 18} style={{ color: isEditing ? darkenTo(previewCat.color, 5) : previewCat.color }} strokeWidth={isMobile ? 2 : 1.75} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[20px] font-bold md:text-[14px] md:font-medium text-[var(--text-1)] truncate">{cat.name}</p>
                    <p className="md:hidden text-[16px] text-[var(--text-3)]">{activeCount} task{activeCount !== 1 ? 's' : ''}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => isEditing ? setEditingId(null) : startEdit(cat)}
                      className="h-12 px-4 rounded-xl text-[17px] font-semibold md:h-8 md:px-3 md:rounded-lg md:text-[12px] md:font-medium transition-all"
                      style={isEditing
                        ? { color: 'var(--text-2)', backgroundColor: 'var(--bg-subtle)' }
                        : { color: 'var(--accent-dark)', backgroundColor: 'var(--accent-tint)' }
                      }
                    >
                      {isEditing ? 'Cancel' : 'Edit'}
                    </button>
                    <button
                      onClick={() => { setDeletingId(cat.id); setEditingId(null) }}
                      aria-label={`Delete ${cat.name}`}
                      className="w-12 h-12 md:w-8 md:h-8 flex items-center justify-center rounded-xl md:rounded-lg text-[#B42318] md:text-[#5E6B60] hover:text-[#B42318] hover:bg-rose-50 transition-all"
                    >
                      {isMobile ? <Trash2 size={22} strokeWidth={2.1} /> : <X size={15} />}
                    </button>
                  </div>
                </div>
              )}

              {/* Inline edit panel */}
              {isEditing && !isDeleting && (
                <div className="px-4 pb-4 border-t border-[var(--border-sub)] pt-4 md:pt-3 space-y-4 md:space-y-3">
                  <input
                    autoFocus
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter') saveEdit(); if (e.key === 'Escape') setEditingId(null) }}
                    placeholder="List name"
                    aria-label="List name"
                    className="w-full px-4 md:px-3 h-14 md:h-auto md:py-2.5 rounded-2xl md:rounded-xl border-[1.5px] md:border text-[18px] md:text-[16px] text-[var(--text-1)] outline-none transition-all"
                    style={{ borderColor: isMobile ? 'var(--border-inp)' : editColor.color + '88' }}
                  />

                  <div>
                    <p className="text-[16px] font-semibold text-[var(--text-1)] mb-2 md:text-[10px] md:uppercase md:tracking-wider md:text-[var(--text-3)]">Color</p>
                    <div className="flex gap-2.5 md:gap-2 flex-wrap">
                      {PALETTE.map(p => (
                        <button
                          key={p.color} type="button" onClick={() => setEditColor(p)}
                          aria-label="Choose color" aria-pressed={editColor.color === p.color}
                          className="w-9 h-9 md:w-6 md:h-6 rounded-full flex items-center justify-center transition-transform hover:scale-110 active:scale-95"
                          style={{ backgroundColor: p.color, outline: editColor.color === p.color ? '2.5px solid var(--text-1)' : 'none', outlineOffset: 2 }}
                        >
                          {editColor.color === p.color && <Check size={isMobile ? 20 : 14} strokeWidth={3} className="text-white" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <p className="text-[16px] font-semibold text-[var(--text-1)] mb-2 md:text-[10px] md:uppercase md:tracking-wider md:text-[var(--text-3)]">Icon</p>
                    <div className="grid grid-cols-6 md:grid-cols-8 gap-2 md:gap-1">
                      {CUSTOM_ICONS.map(name => {
                        const Ic  = ICON_MAP[name]
                        const sel = editIcon === name
                        if (!Ic) return null
                        return (
                          <button
                            key={name} type="button" onClick={() => setEditIcon(name)}
                            aria-label={name} aria-pressed={sel}
                            className="w-full aspect-square md:w-8 md:h-8 md:aspect-auto rounded-xl md:rounded-lg flex items-center justify-center transition-all active:scale-90"
                            style={{
                              backgroundColor: sel ? editColor.color + '33' : 'transparent',
                              color: sel ? darkenTo(editColor.color, 5) : 'var(--text-3)',
                              outline: sel ? `2px solid ${darkenTo(editColor.color, 5)}` : 'none',
                            }}
                          >
                            <Ic size={isMobile ? 22 : 15} strokeWidth={isMobile ? 2 : 1.8} />
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <button
                    onClick={saveEdit}
                    className="w-full h-14 md:h-auto md:py-2.5 rounded-2xl md:rounded-xl text-white text-[18px] md:text-[13px] font-semibold hover:opacity-80 active:scale-[0.98] transition-all"
                    style={{ backgroundColor: darkenTo(editColor.color, 5) }}
                  >
                    Save changes
                  </button>
                </div>
              )}

              {/* Delete confirmation */}
              {isDeleting && (
                <div className="px-4 py-4 bg-rose-50">
                  <p className="text-[19px] md:text-[13px] font-bold md:font-semibold text-[#B42318] mb-0.5">Delete "{cat.name}"?</p>
                  {(activeCount + archivedCount) > 0 && (
                    <p className="text-[16px] md:text-[12px] text-[#B42318] mb-3">
                      {activeCount + archivedCount} task{activeCount + archivedCount !== 1 ? 's' : ''} will be permanently deleted.
                    </p>
                  )}
                  {(activeCount + archivedCount) === 0 && <div className="mb-3" />}
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setExitingCatId(cat.id)
                        setTimeout(() => { onDelete(cat.id); setExitingCatId(null); setDeletingId(null) }, 220)
                      }}
                      className="flex-1 h-12 md:h-auto md:py-2 rounded-xl bg-[#B42318] hover:bg-[#912018] text-white text-[17px] md:text-[13px] font-semibold transition-colors"
                    >
                      Delete
                    </button>
                    <button
                      onClick={() => setDeletingId(null)}
                      className="flex-1 h-12 md:h-auto md:py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border)] text-[var(--text-1)] md:text-[var(--text-3)] text-[17px] md:text-[13px] font-semibold md:font-medium hover:bg-[var(--bg-base)] transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
              </>)}
            </SortableCatCard>
          )
        })}
      </div>
        </SortableContext>
      </DndContext>

        {/* Add new category */}
        <div className={`mt-3 md:mt-2 rounded-2xl overflow-hidden ${showAdd ? 'bg-[var(--bg-surface)] border border-[var(--border)] shadow-sm' : 'border-[1.5px] md:border border-dashed border-[var(--border-inp)] md:border-[#C8DAC7] md:bg-[var(--bg-surface)] md:shadow-sm'}`}>
            {showAdd ? (
              <div className="p-4">
                <p className="text-[20px] md:text-[12px] font-bold md:font-semibold text-[var(--text-1)] md:text-[var(--text-med)] mb-3">New list</p>
                <NewCatForm
                  mobile={isMobile}
                  name={addName} setName={setAddName}
                  color={addColor} setColor={setAddColor}
                  icon={addIcon}  setIcon={setAddIcon}
                  onSubmit={handleAdd}
                  onClose={() => { setShowAdd(false); setAddName('') }}
                />
              </div>
            ) : (
              <button
                onClick={() => { setShowAdd(true); setEditingId(null); setDeletingId(null) }}
                className="w-full flex items-center justify-center md:justify-start gap-2 md:gap-2.5 h-14 md:h-auto md:px-4 md:py-3.5 text-[var(--accent-dark)] md:text-[var(--text-3)] hover:text-[#3F6B45] hover:bg-[var(--bg-hover)] transition-all"
              >
                <Plus size={isMobile ? 22 : 16} strokeWidth={isMobile ? 2.6 : 2} />
                <span className="text-[18px] md:text-[13px] font-semibold md:font-medium">New list</span>
              </button>
            )}
          </div>

      {/* Account section */}
      <div className="mt-9 md:mt-8 mb-2">
        <h3 className="text-[18px] font-bold text-[var(--text-1)] mb-2.5 md:text-[10px] md:font-semibold md:uppercase md:tracking-widest md:text-[var(--text-3)] md:mb-3">Account</h3>
        <div className="bg-[var(--bg-surface)] rounded-2xl border border-[var(--border)] shadow-sm overflow-hidden">
          {/* User row */}
          <div className="flex items-center gap-3 px-3.5 md:px-4 min-h-[76px] md:min-h-0 py-3 md:py-3.5 border-b border-[var(--border-mod)]">
            <div className="w-[52px] h-[52px] rounded-[14px] md:w-9 md:h-9 md:rounded-xl bg-[var(--accent-tint)] flex items-center justify-center shrink-0">
              <span className="text-[22px] md:text-[15px] font-bold md:font-semibold text-[var(--accent-dark)]">{user?.email?.[0]?.toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[17px] md:text-[14px] font-semibold md:font-medium text-[var(--text-1)] truncate">{user?.email}</p>
              <p className="text-[15px] md:text-[11px] text-[var(--text-3)]">Signed in</p>
            </div>
            <button onClick={onSignOut} className="h-12 px-4 rounded-xl bg-rose-50 md:bg-transparent md:h-8 md:px-3 md:rounded-lg text-[17px] md:text-[12px] font-semibold md:font-medium text-[#B42318] hover:bg-rose-50 transition-all shrink-0">
              Sign out
            </button>
          </div>

          {/* Change password */}
          <button onClick={() => { setChangePwOpen(p => !p); setPwError(''); setPwSuccess(false) }} aria-expanded={changePwOpen} className="flex items-center justify-between w-full px-3.5 md:px-4 min-h-[72px] md:min-h-0 md:py-3.5 hover:bg-[var(--bg-hover)] transition-colors">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 md:w-auto md:h-auto rounded-xl bg-[var(--accent-tint)] md:bg-transparent flex items-center justify-center shrink-0">
                <KeyRound size={isMobile ? 22 : 16} style={{ color: '#3F6B45' }} />
              </span>
              <span className="text-[18px] md:text-[14px] font-medium text-[var(--text-1)]">Change password</span>
            </div>
            <ChevronDown size={isMobile ? 24 : 16} className="text-[var(--text-3)]" style={{ transform: changePwOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
          </button>

          {changePwOpen && (
            <form onSubmit={handleChangePw} className="px-4 pb-4 pt-1 border-t border-[var(--border-mod)]">
              {pwSuccess ? (
                <p className="text-[17px] md:text-[13px] text-[#3F6B45] font-medium py-2">Password updated successfully!</p>
              ) : (
                <>
                  <div className="space-y-2.5 md:space-y-2 mb-3 pt-2 md:pt-0">
                    <input
                      type="password" value={pwNew} onChange={e => setPwNew(e.target.value)}
                      placeholder="New password" required minLength={6}
                      className="w-full px-4 md:px-3 h-14 md:h-auto md:py-2.5 rounded-2xl md:rounded-xl border-[1.5px] md:border text-[18px] md:text-[15px] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none bg-[var(--bg-base)] transition-colors"
                      style={{ borderColor: isMobile ? 'var(--border-inp)' : 'var(--border)' }}
                      onFocus={e => (e.target.style.borderColor = '#3F6B45BB')}
                      onBlur={e  => (e.target.style.borderColor = isMobile ? 'var(--border-inp)' : 'var(--border)')}
                    />
                    <input
                      type="password" value={pwConfirm} onChange={e => setPwConfirm(e.target.value)}
                      placeholder="Confirm new password" required
                      className="w-full px-4 md:px-3 h-14 md:h-auto md:py-2.5 rounded-2xl md:rounded-xl border-[1.5px] md:border text-[18px] md:text-[15px] text-[var(--text-1)] placeholder-[var(--text-5)] outline-none bg-[var(--bg-base)] transition-colors"
                      style={{ borderColor: isMobile ? 'var(--border-inp)' : 'var(--border)' }}
                      onFocus={e => (e.target.style.borderColor = '#3F6B45BB')}
                      onBlur={e  => (e.target.style.borderColor = isMobile ? 'var(--border-inp)' : 'var(--border)')}
                    />
                  </div>
                  {pwError && <p className="text-[16px] md:text-[12px] text-[#B42318] mb-2">{pwError}</p>}
                  <button type="submit" disabled={pwLoading} className="w-full h-14 md:h-auto md:py-2.5 rounded-2xl md:rounded-xl text-white text-[18px] md:text-[14px] font-semibold transition-all disabled:opacity-60" style={{ backgroundColor: '#3F6B45' }}>
                    {pwLoading ? 'Updating…' : 'Update password'}
                  </button>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

// ── CatIcon helper — renders a Lucide icon if iconName is set ──────────────

function CatIcon({ cat, size = 16, style, strokeWidth = 1.75 }) {
  const Comp = cat?.iconName ? ICON_MAP[cat.iconName] : null
  if (Comp) return <Comp size={size} style={style} strokeWidth={strokeWidth} />
  // Legacy fallback for any old saved data without iconName
  return <span style={{ fontSize: size * 0.85, lineHeight: 1, ...style }}>{cat?.icon || '●'}</span>
}
