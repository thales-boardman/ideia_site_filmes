import { useState, useEffect, useRef } from 'react'
import './App.css'

interface Film {
  id: string
  title: string
  director: string
  genre: string
  runtime: number
  rating: number
  cover: string
  color: string
  label: string
  rewatched: number
  anoAssistido?: number
  streaming?: string
  notasPessoais?: string
}

interface FilmForm {
  title: string
  director: string
  runtime: string
  genre: string
  rating: string
  cover: string
  label: string
  rewatched: string
  anoAssistido?: number
  streaming?: string
  notasPessoais?: string
}

interface Resenha {
  id: string
  filmeId: string
  titulo: string
  texto: string
  estrelas: number
  data: string
  spoiler: boolean
}

interface Ticket {
  id: string
  date: string
  filmes: number
  minutos: number
  memoria?: string
}

interface Memoria {
  id: string
  filmeId: string | null
  titulo: string
  texto: string
  sentimento: string
  foto?: string
  privada: boolean
  data: string
}

interface Conquista {
  id: string
  titulo: string
  descricao: string
  icone: string
  requisito: number
  tipo: 'filmes' | 'minutos' | 'dias' | 'resenhas' | 'favoritos'
}

const CONQUISTAS: Conquista[] = [
  { id: 'primeiro', titulo: 'Primeira Sessão', descricao: 'Registre seu primeiro filme no diário.', icone: '🎟', requisito: 1, tipo: 'filmes' },
  { id: 'maratona', titulo: 'Maratonista', descricao: 'Assista a 10 filmes no total.', icone: '🎬', requisito: 10, tipo: 'filmes' },
  { id: 'cinefilo', titulo: 'Cinéfilo', descricao: 'Assista a 50 filmes no total.', icone: '🍿', requisito: 50, tipo: 'filmes' },
  { id: 'minutos', titulo: 'Horas de Cinema', descricao: 'Acumule 100 horas assistidas.', icone: '⏱', requisito: 6000, tipo: 'minutos' },
  { id: 'constante', titulo: 'Presença Constante', descricao: 'Registre assistência em 7 dias diferentes.', icone: '📅', requisito: 7, tipo: 'dias' },
  { id: 'crítico', titulo: 'Crítico', descricao: 'Escreva 5 resenhas.', icone: '📝', requisito: 5, tipo: 'resenhas' },
  { id: 'gosto', titulo: 'Lista de Gosto', descricao: 'Escolha 4 filmes favoritos.', icone: '★', requisito: 4, tipo: 'favoritos' }
]

interface Perfil {
  nome?: string
  apelido?: string
  idade?: string
  cidade?: string
  generoFavorito?: string
  filmeFavorito?: string
  citacao?: string
  bio?: string
  foto?: string
}

const GENRES = ['Ação','Comédia','Drama','Suspense','Terror','Fantasia','Ficção científica','Documentário','Anime','Clássicos','Romance','Outros']

const initialFilms: Film[] = []

const COPIES = 6
const ANO_ATUAL = new Date().getFullYear()
const DEFAULT_POSTER = 'https://media.themoviedb.org/t/p/w500/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg'
const FILME_PADRAO = 'Interestelar'
const DIRETOR_PADRAO = 'Christopher Nolan'

const storage = {
  films: 'yasmin-filmes',
  listas: 'yasmin-listas-filmes',
  meta: 'yasmin-meta-filmes',
  perfil: 'yasmin-perfil-filmes',
  resenhas: 'yasmin-resenhas-filmes',
  favoritos: 'yasmin-favoritos-filmes',
  memorias: 'yasmin-memorias-filmes',
}

const formatarMinutos = (minutos: number) => {
  const horas = Math.floor(minutos / 60)
  const restante = minutos % 60
  return horas > 0 ? `${horas}h${restante ? ` ${restante} min` : ''}` : `${restante} min`
}

export default function App() {
  const [films, setFilms] = useState<Film[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storage.films) || 'null')
      return data ? data.map((f: Film) => ({ ...f, label: f.label || 'Quero assistir', rewatched: f.rewatched ?? 0 })) : initialFilms
    } catch {
      return initialFilms
    }
  })
  const [selected, setSelected] = useState<Film | null>(null)
  const [hovered, setHovered] = useState<Film | null>(null)
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0 })
  const [previewVisible, setPreviewVisible] = useState(false)
  const [detailFilm, setDetailFilm] = useState<Film | null>(null)
  const [spinResult, setSpinResult] = useState<Film | null>(null)
  const [spinning, setSpinning] = useState(false)
  const [spinX, setSpinX] = useState(0)
  const [spinTransition, setSpinTransition] = useState('none')
  const [showForm, setShowForm] = useState(false)
  const [isAdmin, setIsAdmin] = useState(false)
  const [showAdminLogin, setShowAdminLogin] = useState(false)
  const [adminPassword, setAdminPassword] = useState('')
  const [editFilm, setEditFilm] = useState<Film | null>(null)
  const [editingDetail, setEditingDetail] = useState(false)
  const [diary, setDiary] = useState<Record<string, { filmes: number; minutos: number }>>({})
  const ingressos: Ticket[] = Object.entries(diary)
    .filter(([, v]) => v.filmes > 0)
    .map(([date, v]) => ({
      id: `ing-${date}`,
      date,
      filmes: v.filmes,
      minutos: v.minutos
    }))
    .sort((a, b) => b.date.localeCompare(a.date))
  const [diaryEdit, setDiaryEdit] = useState<string | null>(null)
  const [diaryFilmes, setDiaryFilmes] = useState('0')
  const [diaryMinutos, setDiaryMinutos] = useState('0')
  const [timelineYear, setTimelineYear] = useState(ANO_ATUAL)
  const [retroYear, setRetroYear] = useState(ANO_ATUAL)
  const [listas, setListas] = useState<{ id: string; nome: string; filmes: string[] }[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storage.listas) || '[]')
    } catch {
      return []
    }
  })
  const [listaNome, setListaNome] = useState('')
const [listaSearch, setListaSearch] = useState('')
  const [listaAtiva, setListaAtiva] = useState<string | null>(null)
  const [resenhas, setResenhas] = useState<Resenha[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storage.resenhas) || '[]')
    } catch {
      return []
    }
  })
  const [favoritos, setFavoritos] = useState<string[]>(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storage.favoritos) || '[]')
      return Array.isArray(data) ? data.slice(0, 4) : []
    } catch {
      return []
    }
  })
  const [memorias, setMemorias] = useState<Memoria[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storage.memorias) || '[]')
    } catch {
      return []
    }
  })
  const [memoriaEdit, setMemoriaEdit] = useState<Memoria | null>(null)
  const [showMemoriaForm, setShowMemoriaForm] = useState(false)
  const [memoriaForm, setMemoriaForm] = useState<Memoria>({ id: '', filmeId: null, titulo: '', texto: '', sentimento: '', privada: true, data: new Date().toISOString() })
  const [favoritoSelecao, setFavoritoSelecao] = useState<number | null>(null)
  const [showFavoritoMenu, setShowFavoritoMenu] = useState(false)
  const totalMinutos = films.reduce((s, f) => s + f.runtime, 0)
  const totalDiasDiario = Object.keys(diary).length
  const conquistas = CONQUISTAS.map(c => {
    let atual = 0
    if (c.tipo === 'filmes') atual = films.length
    if (c.tipo === 'minutos') atual = totalMinutos
    if (c.tipo === 'dias') atual = totalDiasDiario
    if (c.tipo === 'resenhas') atual = resenhas.length
    if (c.tipo === 'favoritos') atual = favoritos.length
    return { ...c, atual, progresso: Math.min((atual / c.requisito) * 100, 100), desbloqueada: atual >= c.requisito }
  })
  const [showReviewEditor, setShowReviewEditor] = useState(false)
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null)
  const [reviewForm, setReviewForm] = useState<{ filmeId: string; titulo: string; texto: string; estrelas: number; spoiler: boolean }>({ filmeId: '', titulo: '', texto: '', estrelas: 0, spoiler: false })
  const [confetti, setConfetti] = useState(false)
  const confCanvasRef = useRef<HTMLCanvasElement>(null)
  const confAnimRef = useRef<number>(0)
  const frameRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const [metaAnual, setMetaAnual] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(storage.meta) || '12')
    } catch {
      return 12
    }
  })
  const [metaYear, setMetaYear] = useState(ANO_ATUAL)
  const [editingMeta, setEditingMeta] = useState(false)
  const [view, setView] = useState('Início')
  const [sort, setSort] = useState('az')
  const [addMode, setAddMode] = useState<'search' | 'manual'>('search')
const [movieSearch, setMovieSearch] = useState('')
const [movieResults, setMovieResults] = useState<any[]>([])
const [searching, setSearching] = useState(false)
const [form, setForm] = useState<FilmForm>({ title:'', director:'', runtime:'', genre:'Drama', rating:'', cover:'', label:'Quero assistir', rewatched:'0', streaming:'', notasPessoais:'' })
  const [searchQuery, setSearchQuery] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [perfil, setPerfil] = useState<Perfil | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(storage.perfil) || 'null')
    } catch {
      return null
    }
  })
  const [editingPerfil, setEditingPerfil] = useState(false)
  const [perfilForm, setPerfilForm] = useState<Perfil>({ nome:'', apelido:'', idade:'', cidade:'', generoFavorito:'', filmeFavorito:'', citacao:'', bio:'' })

  const assistidos = films.filter(f => f.label === 'Assistido')
  const assistindo = films.filter(f => f.label === 'Assistindo' || f.label === 'Reassistindo')
  const desejos = films.filter(f => f.label === 'Quero assistir')
  const filmesParaSortear = desejos

  const anos = ANO_ATUAL
  const mesesNomes = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro']
  let diasAssistidos = 0
  let diasNaoAssistidos = 0
  let maxStreak = 0
  let streak = 0
  const mesFilmes = Array(12).fill(0)
  for (let m = 0; m < 12; m++) {
    const daysInMonth = new Date(anos, m + 1, 0).getDate()
    for (let d = 1; d <= daysInMonth; d++) {
      const date = `${anos}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      const entry = diary[date]
      const n = (entry && typeof entry === 'object' ? entry.filmes : entry) ?? 0
      if (n > 0) {
        diasAssistidos++
        mesFilmes[m] += n
        streak++
        if (streak > maxStreak) maxStreak = streak
      } else {
        diasNaoAssistidos++
        streak = 0
      }
    }
  }
  const maxMes = Math.max(...mesFilmes)
  const minMes = Math.min(...mesFilmes)
  const diarioStats = {
    diasAssistidos,
    diasNaoAssistidos,
    maxStreak,
    mesMais: mesesNomes[mesFilmes.indexOf(maxMes)],
    mesMenos: mesesNomes[mesFilmes.indexOf(minMes)]
  }
  const anosDoDiario = [...new Set(Object.keys(diary).map(d => new Date(d).getFullYear()))]
  const anosDisponiveis = [...new Set([ANO_ATUAL, ...anosDoDiario])].sort((a, b) => b - a)
  const filmesAno = (ano: number) => Object.entries(diary).reduce((s, [date, v]) => new Date(date).getFullYear() === ano ? s + v.filmes : s, 0)
  const minutosAno = (ano: number) => Object.entries(diary).reduce((s, [date, v]) => new Date(date).getFullYear() === ano ? s + v.minutos : s, 0)
  const posteresAno = (ano: number) => films.filter(f => f.anoAssistido === ano && f.cover)
  const progressoMeta = Math.min((filmesAno(metaYear) / metaAnual) * 100, 100)
  const anosDiario = [...new Set(Object.keys(diary).map(d => new Date(d).getFullYear()))].sort((a, b) => a - b)
  const mesesDoAno = (ano: number) => {
    const meses: Record<string, { date: string; filmes: number; minutos: number }[]> = {}
    Object.entries(diary).forEach(([date, v]) => {
      if (new Date(date).getFullYear() === ano && v.filmes > 0) {
        const m = new Date(date).getMonth()
        if (!meses[m]) meses[m] = []
        meses[m].push({ date, filmes: v.filmes, minutos: v.minutos })
      }
    })
    return Object.entries(meses)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([m, entradas]) => [
        ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][Number(m)] as string,
        entradas.sort((x, y) => x.date.localeCompare(y.date))
      ] as [string, { date: string; filmes: number; minutos: number }[]])
  }
  const sortFilms = (list: Film[]) => {
    const arr = [...list]
    if (sort === 'az') return arr.sort((a, b) => a.title.localeCompare(b.title))
    if (sort === 'za') return arr.sort((a, b) => b.title.localeCompare(a.title))
    if (sort === 'recent') return arr.sort((a, b) => Number(b.id) - Number(a.id))
    if (sort === 'old') return arr.sort((a, b) => Number(a.id) - Number(b.id))
    if (sort === 'fav') return arr.sort((a, b) => b.rating - a.rating || a.title.localeCompare(b.title))
    return arr
  }

  const minutosAssistidos = assistidos.reduce((s, f) => s + f.runtime, 0)
  const minutosOutros = films.filter(f => f.label !== 'Assistido').reduce((s, f) => s + f.runtime, 0)
  const minutosTotais = films.reduce((s, f) => s + f.runtime, 0)

  const filteredFilms = searchQuery.trim() === '' ? films : films.filter(f =>
    f.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.director.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.genre.toLowerCase().includes(searchQuery.toLowerCase())
  )
  const sortedFilms = filteredFilms.slice().sort((a, b) => a.title.localeCompare(b.title))

  useEffect(() => {
    localStorage.setItem(storage.films, JSON.stringify(films))
  }, [films])
  useEffect(() => {
    localStorage.setItem(storage.listas, JSON.stringify(listas))
  }, [listas])
  useEffect(() => {
    localStorage.setItem(storage.meta, String(metaAnual))
  }, [metaAnual])
  useEffect(() => {
    localStorage.setItem(storage.perfil, JSON.stringify(perfil))
  }, [perfil])
  useEffect(() => {
    localStorage.setItem(storage.favoritos, JSON.stringify(favoritos))
  }, [favoritos])
  useEffect(() => {
    localStorage.setItem(storage.memorias, JSON.stringify(memorias))
  }, [memorias])
  useEffect(() => {
    if (confetti) {
      const t = setTimeout(() => setConfetti(false), 6000)
const canvas = confCanvasRef.current
if (!canvas) return
const ctx = canvas.getContext('2d')
if (!ctx) return
const rect = canvas.parentElement?.getBoundingClientRect()
const W = rect ? rect.width : window.innerWidth
const H = rect ? rect.height : window.innerHeight
canvas.width = W
canvas.height = H
      const pieces: any[] = []
const colors = [
  '#c9a24a','#e8cf92','#8a1b2c','#5b0f1c','#f1e6d2',
  '#0a0808','#c94b4b','#2b1a1e','#d9b46a','#2f4858',
  '#ffd700','#ff6b6b','#ffffff','#ffcc00','#ff4444'
]
const origins = [
  {x:W*0.1, y:H*0.15}, {x:W*0.3, y:H*0.05}, {x:W*0.5, y:0},
  {x:W*0.7, y:H*0.05}, {x:W*0.9, y:H*0.15},
  {x:W*0.2, y:H*0.4}, {x:W*0.5, y:H*0.35}, {x:W*0.8, y:H*0.4},
  {x:W*0.35, y:H*0.7}, {x:W*0.65, y:H*0.7}
]
for (let i = 0; i < 60; i++) {
  const o = origins[Math.floor(Math.random()*origins.length)]
  const isGlitter = Math.random() > 0.5
  pieces.push({
    x: o.x + (Math.random() - 0.5) * 250,
    y: o.y + (Math.random() - 0.5) * 180,
    vx: (Math.random() - 0.5) * 40,
    vy: -6 - Math.random() * 20,
    rot: Math.random() * 360,
    vrot: (Math.random() - 0.5) * 50,
    life: 1.0,
    color: colors[Math.floor(Math.random() * colors.length)],
    size: isGlitter ? 1.5 + Math.random() * 3 : 4 + Math.random() * 12,
    shape: isGlitter ? 'glitter' : (Math.random() > 0.6 ? 'rect' : 'circle'),
    glitter: isGlitter
  })
}
  let frame = 0
      const draw = () => {
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = 'rgba(10,8,8,.25)'
        ctx.fillRect(0, 0, W, H)
        let active = 0
        for (let i = pieces.length - 1; i >= 0; i--) {
          const p = pieces[i]
          p.x += p.vx
          p.y += p.vy
          p.vx *= 0.99
          p.vy += 0.25 + Math.random() * 0.1
          p.rot += p.vrot
          p.vrot *= 0.98
          p.life -= 0.01
          if (p.life <= 0) { pieces.splice(i, 1); continue }
          active++
          ctx.save()
          ctx.translate(p.x, p.y)
          ctx.rotate((p.rot * Math.PI) / 180)
ctx.globalAlpha = p.life
ctx.fillStyle = p.color
ctx.shadowBlur = p.glitter ? 20 : 14
ctx.shadowColor = p.color
if (p.shape === 'glitter') {
  ctx.beginPath()
  ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2)
  ctx.fill()
  // sparkle cross
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 0.5
  ctx.globalAlpha = p.life * 0.8
  ctx.beginPath()
  ctx.moveTo(-p.size, 0); ctx.lineTo(p.size, 0)
  ctx.moveTo(0, -p.size); ctx.lineTo(0, p.size)
  ctx.stroke()
} else if (p.shape === 'rect') {
  ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size)
} else {
  ctx.beginPath(); ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2); ctx.fill()
}
ctx.restore()
ctx.shadowBlur = 0
        }
        ctx.globalAlpha = 1
        frame++
        if (active > 0 && frame < 600) {
          confAnimRef.current = requestAnimationFrame(draw)
        } else {
          ctx.clearRect(0, 0, W, H)
        }
      }
      confAnimRef.current = requestAnimationFrame(draw)
      return () => {
        clearTimeout(t)
        cancelAnimationFrame(confAnimRef.current)
      }
    }
  }, [confetti])

  const spin = () => {
    if (spinning || filmesParaSortear.length === 0) return
    setSpinning(true)
    const candidates = filmesParaSortear
    if (candidates.length === 0) { setSpinning(false); return }
    const pick = candidates[Math.floor(Math.random() * candidates.length)]
    const idx = filmesParaSortear.indexOf(pick)

    setSpinTransition('none')
    setSpinX(0)

    setTimeout(() => {
      const frame = frameRef.current
      const track = trackRef.current
      if (!frame || !track) { setSpinning(false); return }
      const covers = track.querySelectorAll('.roleta-cover')
      const frameRect = frame.getBoundingClientRect()
      const frameCenter = frameRect.left + frameRect.width / 2

      const coverCenterAt = (globalIndex: number) => {
        const rect = covers[globalIndex]?.getBoundingClientRect()
        if (!rect) return 0
        return rect.left + rect.width / 2
      }

      const targetFor = (globalIndex: number) => frameCenter - coverCenterAt(globalIndex)

      const middleCopy = Math.floor(COPIES / 2)
      const bookIdxInMiddle = middleCopy * filmesParaSortear.length + idx
      const targetX = targetFor(bookIdxInMiddle)

      const bookPositions: number[] = []
      for (let i = 0; i < filmesParaSortear.length; i++) {
        bookPositions.push(targetFor(middleCopy * filmesParaSortear.length + i))
      }

      let currentJump = 0
      const totalJumps = 20

      const jump = () => {
        if (currentJump < totalJumps - 1) {
          const randPos = Math.floor(Math.random() * bookPositions.length)
          setSpinX(bookPositions[randPos])
          currentJump++
          const interval = 30 + currentJump * 10
          setTimeout(jump, interval)
        } else {
          setSpinTransition('transform 0.6s ease-out')
          setSpinX(targetX)
          setTimeout(() => {
            setSpinResult(pick)
            setConfetti(true)
            setSpinning(false)
          }, 600)
        }
      }
      jump()
    }, 50)
  }

  const exportarFilmes = () => {
    const data = JSON.stringify(films, null, 2)
    const blob = new Blob([data], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'minha-cinepedia.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const exportarIngresso = (id: string) => {
    const t = ingressos.find(x => x.id === id)
    if (!t) return
    const canvas = document.createElement('canvas')
    canvas.width = 400
    canvas.height = 260
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    // fundo escuro (preto/vinho)
    ctx.fillStyle = '#140a0a'
    ctx.fillRect(0, 0, 400, 260)
    // borda dourada
    ctx.strokeStyle = '#c9a24a'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, 384, 244)
    // cabeçalho
    ctx.fillStyle = '#c9a24a'
    ctx.font = 'bold 18px serif'
    ctx.fillText('MINHA CINEPÉDIA', 110, 40)
    ctx.fillStyle = '#8b1a1a'
    ctx.font = '14px serif'
    ctx.fillText(`INGRESSO #${t.id.slice(-4)}`, 20, 70)
    ctx.fillText(`Data: ${t.date}`, 220, 70)
    // separador
    ctx.strokeStyle = '#c9a24a'
    ctx.beginPath()
    ctx.moveTo(20, 85)
    ctx.lineTo(380, 85)
    ctx.stroke()
    // corpo
    ctx.fillStyle = '#f0e6d2'
    ctx.font = '16px serif'
    ctx.fillText('Sessão de Cinema', 20, 115)
    ctx.fillStyle = '#b5a894'
    ctx.font = '13px serif'
    ctx.fillText(`${t.filmes} filme${t.filmes !== 1 ? 's' : ''} · ${formatarMinutos(t.minutos)}`, 20, 135)
    ctx.fillText(`Sessão: ${t.date}`, 20, 155)
    // rodapé
    ctx.fillStyle = '#8b1a1a'
    ctx.font = 'italic 12px serif'
    ctx.fillText('Minha Cinepédia — Entre filmes e memórias', 80, 240)
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `ingresso-${t.date}.png`
    a.click()
  }

  const exportarRetrospectiva = (ano: number) => {
    const posters = posteresAno(ano)
    const cols = 4
    const cellW = 160
    const cellH = 240
    const rows = Math.ceil(posters.length / cols)
    const canvas = document.createElement('canvas')
    canvas.width = cols * cellW + 40
    canvas.height = 200 + rows * cellH
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#140a0a'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#c9a24a'
    ctx.lineWidth = 4
    ctx.strokeRect(8, 8, canvas.width - 16, canvas.height - 16)
    ctx.fillStyle = '#c9a24a'
    ctx.font = 'bold 24px serif'
    ctx.fillText(`RETROSPECTIVA ${ano}`, 100, 50)
    ctx.fillStyle = '#f0e6d2'
    ctx.font = '14px serif'
    ctx.fillText(`${filmesAno(ano)} filmes · ${formatarMinutos(minutosAno(ano))}`, 100, 80)
    posters.forEach((f, i) => {
      const x = 20 + (i % cols) * cellW
      const y = 120 + Math.floor(i / cols) * cellH
      ctx.fillStyle = '#241414'
      ctx.fillRect(x, y, cellW - 10, cellH - 10)
      if (f.cover) {
        const img = new Image()
        img.crossOrigin = 'anonymous'
        img.onload = () => { ctx.drawImage(img, x + 5, y + 5, cellW - 20, cellH - 40) }
        img.src = f.cover
      }
      ctx.fillStyle = '#f0e6d2'
      ctx.font = 'bold 12px serif'
      ctx.fillText(f.title.slice(0, 18), x + 5, y + cellH - 25)
    })
    const url = canvas.toDataURL('image/png')
    const a = document.createElement('a')
    a.href = url
    a.download = `retrospectiva-${ano}.png`
    a.click()
  }

  const importarFilmes = () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e: any) => {
      const file = e.target.files[0]
      if (!file) return
      const reader = new FileReader()
      reader.onload = (ev: any) => {
        try {
          const data = JSON.parse(ev.target.result)
          if (Array.isArray(data)) setFilms(data)
          else alert('Arquivo inválido')
        } catch {
          alert('Arquivo inválido')
        }
      }
      reader.readAsText(file)
    }
    input.click()
  }

  const handleSaveFilm = () => {
    if (!form.title) return
    setFilms(prev => [...prev, {
      id: String(Date.now()),
      title: form.title,
      director: form.director,
      genre: form.genre,
      runtime: Number(form.runtime) || 0,
      rating: Number(form.rating) || 0,
      cover: form.cover,
      label: form.label,
      color: '#4b4b4b',
      rewatched: Number(form.rewatched) || 0,
      anoAssistido: form.anoAssistido,
      streaming: form.streaming || '',
      notasPessoais: form.notasPessoais || ''
    }])
    setShowForm(false)
    setForm({ title:'', director:'', runtime:'', genre:'Drama', rating:'', cover:'', label:'Quero assistir', rewatched:'0', anoAssistido: undefined, streaming:'', notasPessoais:'' })
  }

  const adicionarFilmeLista = (listaId: string, filmeId: string) => {
    setListas(prev => prev.map(l => {
      if (l.id !== listaId) return l
      if (l.filmes.includes(filmeId)) return l
      return { ...l, filmes: [...l.filmes, filmeId] }
    }))
  }

  const removerFilmeLista = (listaId: string, filmeId: string) => {
    setListas(prev => prev.map(l => {
      if (l.id !== listaId) return l
      return { ...l, filmes: l.filmes.filter(id => id !== filmeId) }
    }))
  }

  const excluirFilme = (id: string) => {
    if (!confirm('Tem certeza que deseja excluir este filme?')) return
    setFilms(prev => prev.filter(f => f.id !== id))
    setResenhas(prev => prev.filter(r => r.filmeId !== id))
    setEditFilm(null)
  }

  const obterResenha = (filmeId: string) => resenhas.find(r => r.filmeId === filmeId) || null

  const salvarResenha = () => {
    const { filmeId, titulo, texto, estrelas, spoiler } = reviewForm
    if (!titulo.trim() || !texto.trim()) return
    const now = new Date().toISOString()
    if (editingReviewId) {
      setResenhas(prev => prev.map(r => r.id === editingReviewId ? { ...r, titulo, texto, estrelas, spoiler } : r))
      setEditingReviewId(null)
    } else {
      setResenhas(prev => [...prev, { id: String(Date.now()), filmeId, titulo, texto, estrelas, data: now, spoiler }])
    }
    setReviewForm({ filmeId: '', titulo: '', texto: '', estrelas: 0, spoiler: false })
    setShowReviewEditor(false)
  }

  const excluirResenha = (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta resenha?')) return
    setResenhas(prev => prev.filter(r => r.id !== id))
  }

  const salvarMemoria = () => {
    const m = { ...memoriaForm, id: memoriaForm.id || String(Date.now()) }
    if (!memoriaEdit) {
      setMemorias(prev => [...prev, m])
    } else {
      setMemorias(prev => prev.map(x => x.id === memoriaEdit.id ? m : x))
    }
    setMemoriaEdit(null)
    setShowMemoriaForm(false)
  }

  const excluirMemoria = (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta memória?')) return
    setMemorias(prev => prev.filter(m => m.id !== id))
  }

  const movimentarFavorito = (dragId: string, dropId: string) => {
    setFavoritos(prev => {
      const from = prev.indexOf(dragId)
      if (from === -1) return prev
      const arr = [...prev]
      arr.splice(from, 1)
      const to = arr.indexOf(dropId)
      arr.splice(to < 0 ? arr.length : to, 0, dragId)
      return arr.slice(0, 4)
    })
  }

  const adicionarFavorito = (filmeId: string) => {
    if (favoritos.includes(filmeId)) return
    if (favoritos.length >= 4) {
      setFavoritoSelecao(null)
      setShowFavoritoMenu(false)
      return
    }
    setFavoritos(prev => [...prev, filmeId])
    setShowFavoritoMenu(false)
  }

  const substituirFavorito = (pos: number, filmeId: string) => {
    setFavoritos(prev => {
      const arr = [...prev]
      if (filmeId) {
        if (arr.includes(filmeId)) {
          arr.splice(arr.indexOf(filmeId), 1)
          arr.splice(pos, 0, filmeId)
        } else {
          arr[pos] = filmeId
        }
      } else {
        arr.splice(pos, 1)
      }
      return arr.slice(0, 4)
    })
    setShowFavoritoMenu(false)
  }

  const tituloFavorito = (perfil?.filmeFavorito || '').trim()
  const favorito = tituloFavorito
    ? films.find(f => f.title.toLowerCase() === tituloFavorito.toLowerCase()) || null
    : films.find(f => f.title === FILME_PADRAO) || films[0] || null

  return (
    <div className="app">
      <header className="hero">
        <p className="eyebrow">Cinefilia Pessoal</p>
        <h1>MINHA CINEPÉDIA</h1>
        <p className="owner">de <span className="hand">Yasmin Rolim Duarte</span></p>
        <nav className="menu">
          <div className="menu-secao">
            <span className="menu-rotulo">BIBLIOTECA</span>
            <button key="Início" className={view === 'Início' ? 'ativo' : ''} onClick={() => setView('Início')}>Início</button>
            <button key="Catálogo" className={view === 'Categoria' ? 'ativo' : ''} onClick={() => setView('Categoria')}>Catálogo</button>
            <button key="Favoritos" className={view === 'Favoritos' ? 'ativo' : ''} onClick={() => setView('Favoritos')}>Minha Lista</button>
          </div>
          <div className="menu-secao">
            <span className="menu-rotulo">DIÁRIO E MEMÓRIAS</span>
            <button key="Diário" className={view === 'Diário' ? 'ativo' : ''} onClick={() => setView('Diário')}>Diário</button>
            <button key="Linha do Tempo" className={view === 'Linha do Tempo' ? 'ativo' : ''} onClick={() => setView('Linha do Tempo')}>Linha do Tempo</button>
            <button key="Ingressos" className={view === 'Ingressos' ? 'ativo' : ''} onClick={() => setView('Ingressos')}>Ingressos</button>
            <button key="Memórias" className={view === 'Memórias' ? 'ativo' : ''} onClick={() => setView('Memórias')}>Memórias de Cinema</button>
          </div>
          <div className="menu-secao">
            <span className="menu-rotulo">RESENHAS E CONQUISTAS</span>
            <button key="Resenhas" className={view === 'Resenhas' ? 'ativo' : ''} onClick={() => setView('Resenhas')}>Resenhas</button>
            <button key="Conquistas" className={view === 'Conquistas' ? 'ativo' : ''} onClick={() => setView('Conquistas')}>Conquistas</button>
            <button key="Retrospectiva" className={view === 'Retrospectiva' ? 'ativo' : ''} onClick={() => setView('Retrospectiva')}>Retrospectiva</button>
          </div>
          <div className="menu-secao">
            <span className="menu-rotulo">FERRAMENTAS</span>
            <button key="Roleta" className={view === 'Roleta' ? 'ativo' : ''} onClick={() => setView('Roleta')}>Roleta</button>
            <button key="Citações" className={view === 'Citações' ? 'ativo' : ''} onClick={() => setView('Citações')}>Citações</button>
            <button key="Listas" className={view === 'Listas' ? 'ativo' : ''} onClick={() => setView('Listas')}>Listas</button>
          </div>
          <div className="menu-secao">
            <span className="menu-rotulo">PERFIL</span>
            <button key="Sobre mim" className={view === 'Sobre mim' ? 'ativo' : ''} onClick={() => setView('Sobre mim')}>Sobre mim</button>
          </div>
        </nav>
        <div className="busca-global" onClick={() => setShowSuggestions(true)}>
          <input type="text" placeholder="Pesquisar por título, diretor, gênero..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} onFocus={() => setShowSuggestions(true)} />
          <div className="sugestoes" style={{ display: showSuggestions && searchQuery.trim() ? 'block' : 'none' }}>
            {sortedFilms.slice(0, 6).map(f => (
              <div key={f.id} className="sugestao-item" onClick={() => { setDetailFilm(f); setView('Detalhe'); setShowSuggestions(false); setSearchQuery(''); }}>
                {f.cover ? <img src={f.cover} alt={f.title} className="sugestao-cover" /> : <div className="sugestao-cover ph">Sem pôster</div>}
                <div className="sugestao-info">
                  <div className="sugestao-titulo">{f.title}</div>
                  <div className="sugestao-detalhe">{f.director} · {f.runtime} min</div>
                </div>
              </div>
            ))}
            {searchQuery.trim() && sortedFilms.slice(0, 6).length === 0 && <div className="sugestao-item" style={{ cursor: 'default', color: '#8a7a64' }}>Nenhum filme encontrado</div>}
          </div>
        </div>
        <button className="btn admin-btn" onClick={() => isAdmin ? setIsAdmin(false) : setShowAdminLogin(true)}>{isAdmin ? 'Sair do admin' : 'Admin'}</button>
      </header>

      <main className="main">
        {(view === 'Início') && (
          <>
            <div className="stats-row">
              <div className="stat"><span className="num">{formatarMinutos(minutosAssistidos)}</span><span className="lbl">minutos assistidos</span></div>
              <div className="stat"><span className="num">{formatarMinutos(minutosOutros)}</span><span className="lbl">minutos não assistidos</span></div>
              <div className="stat"><span className="num">{formatarMinutos(minutosTotais)}</span><span className="lbl">minutos na coleção</span></div>
              <div className="stat"><span className="num">{assistidos.length}</span><span className="lbl">filmes assistidos</span></div>
              <div className="stat"><span className="num">{films.length - assistidos.length}</span><span className="lbl">filmes não assistidos</span></div>
            </div>

            {isAdmin && (
              <div className="library-actions">
                <button className="btn" onClick={() => setShowForm(true)}>+ Adicionar filme</button>
                <button className="btn" onClick={exportarFilmes}>Exportar filmes</button>
                <button className="btn" onClick={importarFilmes}>Importar filmes</button>
              </div>
            )}

            <div className="meta-row">
              <div className="meta-card">
                <div className="meta-header">
                  <h3>Meta anual de assistir</h3>
                  <select value={metaYear} onChange={e => setMetaYear(Number(e.target.value))} className="meta-year-select">
                    {anosDisponiveis.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                  {editingMeta ? (
                    <div className="meta-edit">
                      <input type="number" value={metaAnual} onChange={e => setMetaAnual(Math.max(1, Number(e.target.value) || 1))} min="1" />
                      <button className="btn-salvar-meta" onClick={() => setEditingMeta(false)}>Salvar</button>
                    </div>
                  ) : (
                    isAdmin && <button className="btn-editar-meta" onClick={() => setEditingMeta(true)}>Editar meta</button>
                  )}
                </div>
                <div className="meta-progress-wrap">
                  <div className="meta-progress-bar">
                    <div className="meta-progress-fill" style={{ width: `${progressoMeta}%` }}></div>
                  </div>
                  <div className="meta-numbers">
                    <span>{filmesAno(metaYear)} de {metaAnual} filmes · {progressoMeta.toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="lendo-agora">
              <h3>Assistindo agora</h3>
              <div className="lendo-grid">
                {assistindo.map(f => (
                  <div key={f.id} className="lendo-card" onClick={() => { setDetailFilm(f); setView('Detalhe') }}>
                    {f.cover ? <img src={f.cover} alt={f.title} className="lendo-cover" /> : <div className="lendo-cover ph">Sem pôster</div>}
                    <h4>{f.title}</h4>
                    <p>{f.director}</p>
                  </div>
                ))}
                {assistindo.length === 0 && <p className="muted">Nenhum filme marcado como assistindo no momento.</p>}
              </div>
            </div>

            <div className="cover-band">
              {['Assistido','Assistindo','Quero assistir','Reassistindo','Abandonado'].map(label => {
                const group = filteredFilms.filter(f => f.label === label)
                if (group.length === 0) return null
                return (
                  <div key={label} className="cover-group">
                    <span className="cover-group-label">{label}</span>
                    <div className="cover-group-items">
                      {group.map(f => (
                        <div key={f.id} className="cover-item" onClick={() => setSelected(f)}>
                          {f.cover ? <img src={f.cover} alt={f.title} /> : <div className="ph">Sem pôster</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}

        {(view === 'Categoria') && (
          <>
            <div className="section-head">
              <h2>Categorias</h2>
              <p className="muted">Explore os filmes por gênero. Cada capa está apresentada como um disco.</p>
            </div>
            <div className="niches">
              {GENRES.map((g, i) => {
                const slice = filteredFilms.filter(f => f.genre === g)
                return (
                  <div key={i} className="niche">
                    <div className="niche-label">{g}</div>
                    <div className="cover-row">
                      {slice.map(f => (
                        <div
                          key={f.id}
                          className="cover-card"
                          onMouseEnter={() => { setHovered(f); setPreviewVisible(true) }}
                          onMouseMove={e => setPreviewPos({ x: e.clientX, y: e.clientY })}
                          onMouseLeave={() => { setHovered(null); setPreviewVisible(false) }}
                          onClick={() => { setDetailFilm(f); setView('Detalhe') }}
                          onTouchStart={() => setHovered(f)}
                          onTouchEnd={() => setHovered(null)}
                        >
                          {f.cover ? <img src={f.cover} alt={f.title} /> : <div className="cover-card-ph">Sem pôster</div>}
                          <div className="cover-info">
                            <strong>{f.title}</strong>
                            <span>{f.director}</span>
                          </div>
                        </div>
                      ))}
                      {slice.length === 0 && <p className="muted cover-empty">Nenhum filme neste gênero.</p>}
                    </div>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </main>

      {editingPerfil && (
        <div className="modal-backdrop" onClick={() => setEditingPerfil(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setEditingPerfil(false)}>×</button>
            <h2>Editar Perfil</h2>
            <div className="perfil-form">
              <label>Nome</label>
              <input value={perfilForm.nome} onChange={e => setPerfilForm({ ...perfilForm, nome: e.target.value })} />
              <label>Apelido</label>
              <input value={perfilForm.apelido} onChange={e => setPerfilForm({ ...perfilForm, apelido: e.target.value })} />
              <label>Idade</label>
              <input type="number" value={perfilForm.idade} onChange={e => setPerfilForm({ ...perfilForm, idade: e.target.value })} />
              <label>Cidade</label>
              <input value={perfilForm.cidade} onChange={e => setPerfilForm({ ...perfilForm, cidade: e.target.value })} />
              <label>Gênero favorito</label>
              <input value={perfilForm.generoFavorito} onChange={e => setPerfilForm({ ...perfilForm, generoFavorito: e.target.value })} />
              <label>Filme favorito</label>
              <input value={perfilForm.filmeFavorito} onChange={e => setPerfilForm({ ...perfilForm, filmeFavorito: e.target.value })} />
              <label>Citação favorita</label>
              <input value={perfilForm.citacao} onChange={e => setPerfilForm({ ...perfilForm, citacao: e.target.value })} />
              <label>Sobre mim</label>
              <textarea value={perfilForm.bio} onChange={e => setPerfilForm({ ...perfilForm, bio: e.target.value })} rows={3} />
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => {
                setPerfil({ ...perfil, ...perfilForm, foto: perfil?.foto })
                setEditingPerfil(false)
              }}>Salvar</button>
              <button className="btn-outline" onClick={() => setEditingPerfil(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {view === 'Detalhe' && detailFilm && (
        <div className="detail-page">
          <div className="detail-card">
            <div className="detail-cover-wrap">
              {detailFilm.cover ? <img src={detailFilm.cover} alt={detailFilm.title} className="detail-cover" /> : <div className="detail-cover ph">Sem pôster</div>}
            </div>
            <div className="detail-secoes">
              <section className="detail-sec-geral">
                <h3>Informações Gerais</h3>
                <div className="detalhe-grid">
                  <div className="detalhe-item">
                    <span className="detalhe-label">Título</span>
                    <span className="detalhe-valor">{detailFilm.title}</span>
                  </div>
                  <div className="detalhe-item">
                    <span className="detalhe-label">Diretor</span>
                    <span className="detalhe-valor">{detailFilm.director}</span>
                  </div>
                  <div className="detalhe-item">
                    <span className="detalhe-label">Gênero</span>
                    <span className="detalhe-valor">{detailFilm.genre}</span>
                  </div>
                  <div className="detalhe-item">
                    <span className="detalhe-label">Duração</span>
                    <span className="detalhe-valor">{detailFilm.runtime} min</span>
                  </div>
                  <div className="detalhe-item">
                    <span className="detalhe-label">Nota</span>
                    <span className="detalhe-valor">{'★'.repeat(detailFilm.rating) + '☆'.repeat(5 - detailFilm.rating)} ({detailFilm.rating}/5)</span>
                  </div>
                  <div className="detalhe-item">
                    <span className="detalhe-label">Status</span>
                    <span className="detalhe-valor">{detailFilm.label}</span>
                  </div>
                  <div className="detalhe-item">
                    <span className="detalhe-label">Streaming</span>
                    <span className="detalhe-valor">{detailFilm.streaming || 'Não informado'}</span>
                  </div>
                </div>
              </section>

              <section className="detail-sec-pessoal">
                <h3>Informações Pessoais</h3>
                {editingDetail ? (
                  <div className="detalhe-edit-form">
                    <label>Status
                      <select value={detailFilm.label} onChange={e => setDetailFilm({ ...detailFilm, label: e.target.value })}>
                        <option>Assistido</option>
                        <option>Assistindo</option>
                        <option>Quero assistir</option>
                        <option>Reassistindo</option>
                        <option>Abandonado</option>
                      </select>
                    </label>
                    <label>Streaming
                      <input placeholder="ex: Netflix, Amazon Prime" value={detailFilm.streaming || ''} onChange={e => setDetailFilm({ ...detailFilm, streaming: e.target.value })} />
                    </label>
                    <label>Reassistido (vezes)
                      <input type="number" value={detailFilm.rewatched} onChange={e => setDetailFilm({ ...detailFilm, rewatched: Number(e.target.value) || 0 })} />
                    </label>
                    <label>Ano assistido
                      <input type="number" min="1900" max="2100" value={String(detailFilm.anoAssistido ?? '')} onChange={e => setDetailFilm({ ...detailFilm, anoAssistido: e.target.value ? Number(e.target.value) : undefined })} />
                    </label>
                    <label>Notas pessoais
                      <textarea value={detailFilm.notasPessoais || ''} onChange={e => setDetailFilm({ ...detailFilm, notasPessoais: e.target.value })} rows={3} />
                    </label>
                    <div className="detalhe-edit-actions">
                      <button className="btn" onClick={() => {
                        setFilms(prev => prev.map(f => f.id === detailFilm.id ? detailFilm : f))
                        setEditingDetail(false)
                      }}>Salvar</button>
                      <button className="btn-outline" onClick={() => setEditingDetail(false)}>Cancelar</button>
                    </div>
                  </div>
                ) : (
                  <div className="detalhe-info-pessoal">
                    <div className="detalhe-grid">
                      <div className="detalhe-item">
                        <span className="detalhe-label">Reassistido</span>
                        <span className="detalhe-valor">{detailFilm.rewatched} vez{detailFilm.rewatched !== 1 ? 'es' : ''}</span>
                      </div>
                      <div className="detalhe-item">
                        <span className="detalhe-label">Ano assistido</span>
                        <span className="detalhe-valor">{detailFilm.anoAssistido || '—'}</span>
                      </div>
                      <div className="detalhe-item" style={{ gridColumn: '1 / -1' }}>
                        <span className="detalhe-label">Notas pessoais</span>
                        <span className="detalhe-valor">{detailFilm.notasPessoais || 'Sem notas.'}</span>
                      </div>
                    </div>
                    {isAdmin && <button className="btn-editar-meta" onClick={() => setEditingDetail(true)}>Editar ficha</button>}
                  </div>
                )}
              </section>
            </div>
            {isAdmin && (
              <div className="detail-acoes">
                <button className="btn-excluir" onClick={() => { if (confirm('Excluir este filme?')) { excluirFilme(detailFilm.id); setView('Categoria'); setDetailFilm(null) } }}>Excluir filme</button>
              </div>
            )}
          </div>
          <button className="btn-back" onClick={() => { setView('Categoria'); setDetailFilm(null) }}>← Voltar para a categoria</button>
        </div>
      )}

      {view === 'Resenhas' && (
        <div className="resenhas">
          <div className="resenhas-toolbar">
            <select value={sort} onChange={e => setSort(e.target.value)} className="sort-select">
              <option value="az">A-Z</option>
              <option value="za">Z-A</option>
              <option value="recent">Mais recentes</option>
              <option value="old">Mais antigos</option>
              <option value="fav">Favoritos</option>
            </select>
            {isAdmin && <button className="btn" onClick={() => { setEditingReviewId(null); setReviewForm({ filmeId: '', titulo: '', texto: '', estrelas: 0, spoiler: false }); setShowReviewEditor(true) }}>+ Nova resenha</button>}
          </div>
          {sortFilms(films).map(f => {
            const r = obterResenha(f.id)
            return (
              <div key={f.id} className="resenha-row">
                <div className="resenha-cover" onMouseEnter={() => { setHovered(f); setPreviewVisible(true) }} onMouseMove={e => setPreviewPos({ x: e.clientX, y: e.clientY })} onMouseLeave={() => { setHovered(null); setPreviewVisible(false) }} onClick={() => setSelected(f)} onTouchStart={() => { setHovered(f); setPreviewVisible(true) }} onTouchEnd={() => { setHovered(null); setPreviewVisible(false) }}>
                  {f.cover ? <img src={f.cover} alt={f.title} /> : <div className="resenha-cover-ph">Sem pôster</div>}
                  <div className="stars">{'★'.repeat(f.rating) + '☆'.repeat(5 - f.rating)}</div>
                </div>
                <div className="resenha-info">
                  <h3>{f.title}</h3>
                  <p className="genre">{f.genre}</p>
                  {r ? (
                    <div className="resenha-texto">
                      {r.spoiler && <div className="spoiler-aviso">⚠ Contém spoilers</div>}
                      <p className="review">{r.titulo}</p>
                      <div className="review-conteudo" dangerouslySetInnerHTML={{ __html: r.texto }} />
                    </div>
                  ) : (
                    <p className="review">Resenha pessoal: em breve.</p>
                  )}
                  {isAdmin && (
                    <div className="resenha-acoes">
                      {r ? <button className="btn-editar-meta" onClick={() => { setEditingReviewId(r.id); setReviewForm({ filmeId: f.id, titulo: r.titulo, texto: r.texto, estrelas: r.estrelas, spoiler: r.spoiler }); setShowReviewEditor(true) }}>Editar</button>
                          : <button className="btn" onClick={() => { setEditingReviewId(null); setReviewForm({ filmeId: f.id, titulo: '', texto: '', estrelas: f.rating, spoiler: false }); setShowReviewEditor(true) }}>Escrever resenha</button>}
                      {r && <button className="btn-excluir" onClick={() => excluirResenha(r.id)}>Excluir</button>}
                    </div>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showReviewEditor && (
        <div className="modal-backdrop" onClick={() => setShowReviewEditor(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setShowReviewEditor(false)}>×</button>
            <h2>{editingReviewId ? 'Editar resenha' : 'Nova resenha'}</h2>
            <div className="resenha-form">
              <label>Filme
                <select value={reviewForm.filmeId} onChange={e => setReviewForm({ ...reviewForm, filmeId: e.target.value })}>
                  <option value="">Selecione um filme</option>
                  {sortFilms(films).map(f => <option key={f.id} value={f.id}>{f.title}</option>)}
                </select>
              </label>
              <label>Título
                <input placeholder="Título da resenha" value={reviewForm.titulo} onChange={e => setReviewForm({ ...reviewForm, titulo: e.target.value })} />
              </label>
              <div className="editor-barras">
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => document.execCommand('bold')}><b>N</b></button>
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => document.execCommand('italic')}><i>I</i></button>
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => document.execCommand('formatBlock', false, 'p')}>¶</button>
                <button type="button" onMouseDown={e => e.preventDefault()} onClick={() => {
                  const sel = window.getSelection()
                  if (sel && sel.rangeCount > 0) {
                    const range = sel.getRangeAt(0)
                    const span = document.createElement('span')
                    span.className = 'spoiler-tags'
                    span.textContent = '⚠ Spoiler'
                    range.surroundContents(span)
                  }
                }}>Spoiler</button>
              </div>
              <div className="editor-texto" contentEditable suppressContentEditableWarning spellCheck={false} onBlur={e => setReviewForm({ ...reviewForm, texto: e.currentTarget.innerHTML })} onInput={e => setReviewForm({ ...reviewForm, texto: e.currentTarget.innerHTML })} dangerouslySetInnerHTML={{ __html: editingReviewId ? (resenhas.find(r => r.id === editingReviewId)?.texto || '') : '' }} />
              <label>Avaliação
                <select value={reviewForm.estrelas} onChange={e => setReviewForm({ ...reviewForm, estrelas: Number(e.target.value) })}>
                  <option value="0">Sem nota</option>
                  <option value="1">★</option>
                  <option value="2">★★</option>
                  <option value="3">★★★</option>
                  <option value="4">★★★★</option>
                  <option value="5">★★★★★</option>
                </select>
              </label>
              <label className="checkbox-row">
                <input type="checkbox" checked={reviewForm.spoiler} onChange={e => setReviewForm({ ...reviewForm, spoiler: e.target.checked })} />
                Este conteúdo contém spoilers
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={salvarResenha}>Salvar</button>
              <button className="btn-outline" onClick={() => setShowReviewEditor(false)}>Cancelar</button>
            </div>
          </div>
        </div>
      )}

      {view === 'Roleta' && (
        <div className="roleta">
          <h2>Qual será meu próximo filme?</h2>
          <div className="roleta-frame" ref={frameRef}>
            <div className="roleta-selector"></div>
            <div className="roleta-track" ref={trackRef} style={{ transform: `translateX(${spinX}px)`, transition: spinTransition }}>
              {Array.from({ length: COPIES }).flatMap((_, copy) => filmesParaSortear.map((f, i) => (
                <div key={`${copy}-${i}`} className="roleta-item">
                  {f.cover ? <img src={f.cover} alt={f.title} className="roleta-cover" /> : <div className="roleta-cover ph">Sem pôster</div>}
                  <span className="roleta-title" title={f.title}>{f.title}</span>
                </div>
              )))}
            </div>
          </div>
          {!spinning && !spinResult && (
            filmesParaSortear.length === 0
              ? <p className="muted">Adicione filmes à lista “Quero assistir” para usar a roleta.</p>
              : <button className="btn" onClick={spin} disabled={spinning}>Sortear filme</button>
          )}
          {spinResult && (
            <div className="roleta-result">
              {spinResult.cover ? <img src={spinResult.cover} alt={spinResult.title} className="result-cover" /> : <div className="result-cover ph">Sem pôster</div>}
              <h3>{spinResult.title}</h3>
              <p>{spinResult.director} · {spinResult.genre}</p>
              <div className="result-actions">
                <button className="btn" onClick={() => setSelected(spinResult)}>Ver ficha</button>
                <button className="btn" onClick={spin}>Sortear novamente</button>
          </div>
        </div>
      )})()
          {confetti && <div className="confetti-canvas"><canvas className="confetti" ref={confCanvasRef} /></div>}
          <p className="quote">“Quando a indecisão falar mais alto, deixe o acaso escolher o próximo filme.”</p>
        </div>
      )}

       {showAdminLogin && (
        <div className="modal-backdrop" onClick={() => setShowAdminLogin(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setShowAdminLogin(false)}>×</button>
            <h2>Admin</h2>
            <div className="form-grid">
              <label>Senha
                <input type="password" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { if (adminPassword === '17011982') { setIsAdmin(true); setShowAdminLogin(false); setAdminPassword('') } else { alert('Senha incorreta') } } }} />
              </label>
            </div>
            <div className="modal-actions">
              <button className="btn" onClick={() => { if (adminPassword === '17011982') { setIsAdmin(true); setShowAdminLogin(false); setAdminPassword('') } else { alert('Senha incorreta') } }}>Entrar</button>
            </div>
          </div>
        </div>
      )}
        {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setShowForm(false)}>×</button>
            <h2>Adicionar filme</h2>
            <div className="add-mode-tabs">
              <button className={addMode === 'search' ? 'active' : ''} onClick={() => setAddMode('search')}>Pesquisar</button>
              <button className={addMode === 'manual' ? 'active' : ''} onClick={() => setAddMode('manual')}>Manual</button>
            </div>
            {addMode === 'search' && (
              <>
                <div className="search-row">
                  <input placeholder="Nome do filme..." value={movieSearch} onChange={e => setMovieSearch(e.target.value)} />
                  <button className="btn" onClick={async () => {
                    if (!movieSearch.trim()) return
                    setSearching(true)
                    try {
                      const res = await fetch(`https://api.themoviedb.org/3/search/movie?api_key=8265bd1679663a7ea12ac168da84d2e8&query=${encodeURIComponent(movieSearch)}&language=pt-BR`)
                      const data = await res.json()
                      setMovieResults(data.results || [])
                    } catch {
                      setMovieResults([])
                    }
                    setSearching(false)
                  }}>Buscar</button>
                </div>
                {searching && <p className="muted">Buscando...</p>}
                {movieResults.length > 0 && (
                  <div className="search-results">
                    {movieResults.slice(0, 8).map(m => (
                      <div key={m.id} className="search-result-item" onClick={async () => {
                        try {
                          const res = await fetch(`https://api.themoviedb.org/3/movie/${m.id}?api_key=8265bd1679663a7ea12ac168da84d2e8&language=pt-BR`)
                          const d = await res.json()
                          const credRes = await fetch(`https://api.themoviedb.org/3/movie/${m.id}/credits?api_key=8265bd1679663a7ea12ac168da84d2e8`)
                          const cred = await credRes.json()
                          const director = cred.crew?.find((c: any) => c.job === 'Director')?.name || ''
                          const genreMap: Record<number, string> = { 28:'Ação', 12:'Aventura', 16:'Animação', 35:'Comédia', 80:'Crime', 99:'Documentário', 18:'Drama', 10751:'Família', 14:'Fantasia', 36:'História', 27:'Terror', 10402:'Música', 9648:'Mistério', 10749:'Romance', 878:'Ficção científica', 10770:'Cinema TV', 53:'Suspense', 10752:'Guerra', 37:'Faroeste' }
                          const genre = d.genres?.length ? (genreMap[d.genres[0].id] || d.genres[0].name) : 'Drama'
                          setForm({
                            title: d.title || m.title || '',
                            director,
                            runtime: d.runtime ? String(d.runtime) : '',
                            genre,
                            rating: '',
                            cover: d.poster_path ? `https://image.tmdb.org/t/p/w500${d.poster_path}` : (m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : ''),
                            label: 'Quero assistir',
                            rewatched: '0'
                          })
                        } catch {
                          setForm({
                            title: m.title || '',
                            director: '',
                            runtime: '',
                            genre: 'Drama',
                            rating: '',
                            cover: m.poster_path ? `https://image.tmdb.org/t/p/w500${m.poster_path}` : '',
                            label: 'Quero assistir',
                            rewatched: '0',
                            streaming: '',
                            notasPessoais: ''
                          })
                        }
                        setAddMode('manual')
                        setMovieResults([])
                      }}>
                        {m.poster_path && <img src={`https://image.tmdb.org/t/p/w92${m.poster_path}`} alt={m.title} />}
                        <div>
                          <strong>{m.title}</strong>
                          <span>{m.release_date?.slice(0,4)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            {addMode === 'manual' && (
              <>
                <input placeholder="Título" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                <input placeholder="Diretor" value={form.director} onChange={e => setForm({ ...form, director: e.target.value })} />
                <input placeholder="Duração (min)" type="number" value={form.runtime} onChange={e => setForm({ ...form, runtime: e.target.value })} />
                <select value={form.genre} onChange={e => setForm({ ...form, genre: e.target.value })}>
                  {GENRES.map(g => (<option key={g} value={g}>{g}</option>))}
                </select>
                <input placeholder="Avaliação (1-5)" type="number" value={form.rating} onChange={e => setForm({ ...form, rating: e.target.value })} />
                <label>Status</label>
                <select value={form.label} onChange={e => setForm({ ...form, label: e.target.value })}>
                  <option>Assistido</option>
                  <option>Assistindo</option>
                  <option>Quero assistir</option>
                  <option>Reassistindo</option>
                  <option>Abandonado</option>
                </select>
                <input placeholder="Pôster (URL)" value={form.cover} onChange={e => setForm({ ...form, cover: e.target.value })} />
                <label>Reassistido (vezes)</label>
                <input placeholder="0" type="number" value={form.rewatched} onChange={e => setForm({ ...form, rewatched: e.target.value })} />
                <label>Ano assistido</label>
                <input placeholder="2026" type="number" min="1900" max="2100" value={form.anoAssistido ?? ''} onChange={e => setForm({ ...form, anoAssistido: e.target.value ? Number(e.target.value) : undefined })} />
                <label>Streaming</label>
                <input placeholder="ex: Netflix, Amazon Prime" value={form.streaming} onChange={e => setForm({ ...form, streaming: e.target.value })} />
                <label>Notas pessoais</label>
                <textarea value={form.notasPessoais} onChange={e => setForm({ ...form, notasPessoais: e.target.value })} rows={2} />
                <button className="btn" onClick={handleSaveFilm}>Salvar</button>
              </>
            )}
          </div>
        </div>
      )}

      {editFilm && (
        <div className="modal-backdrop" onClick={() => setEditFilm(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setEditFilm(null)}>×</button>
            <h2>Editar filme</h2>
            <input placeholder="Título" value={editFilm.title} onChange={e => setEditFilm({ ...editFilm, title: e.target.value })} />
            <input placeholder="Diretor" value={editFilm.director} onChange={e => setEditFilm({ ...editFilm, director: e.target.value })} />
            <input placeholder="Duração (min)" type="number" value={editFilm.runtime} onChange={e => setEditFilm({ ...editFilm, runtime: Number(e.target.value) })} />
            <select value={editFilm.genre} onChange={e => setEditFilm({ ...editFilm, genre: e.target.value })}>
              {GENRES.map(g => (<option key={g} value={g}>{g}</option>))}
            </select>
            <input placeholder="Avaliação (1-5)" type="number" value={editFilm.rating} onChange={e => setEditFilm({ ...editFilm, rating: Number(e.target.value) })} />
            <label>Status</label>
            <select value={editFilm.label} onChange={e => setEditFilm({ ...editFilm, label: e.target.value })}>
              <option>Assistido</option>
              <option>Assistindo</option>
              <option>Quero assistir</option>
              <option>Reassistindo</option>
              <option>Abandonado</option>
            </select>
            <input placeholder="Pôster (URL)" value={editFilm.cover} onChange={e => setEditFilm({ ...editFilm, cover: e.target.value })} />
            <label>Reassistido (vezes)</label>
            <input placeholder="0" type="number" value={String(editFilm.rewatched)} onChange={e => setEditFilm({ ...editFilm, rewatched: Number(e.target.value) || 0 })} />
            <label>Ano assistido</label>
            <input placeholder="2026" type="number" min="1900" max="2100" value={String(editFilm.anoAssistido ?? '')} onChange={e => setEditFilm({ ...editFilm, anoAssistido: e.target.value ? Number(e.target.value) : undefined })} />
            <label>Streaming</label>
            <input placeholder="ex: Netflix, Amazon Prime" value={editFilm.streaming || ''} onChange={e => setEditFilm({ ...editFilm, streaming: e.target.value })} />
            <label>Notas pessoais</label>
            <textarea value={editFilm.notasPessoais || ''} onChange={e => setEditFilm({ ...editFilm, notasPessoais: e.target.value })} rows={2} />
            <button className="btn" onClick={() => {
              setFilms(prev => prev.map(f => f.id === editFilm.id ? editFilm : f))
              setEditFilm(null)
            }}>Salvar</button>
            <button className="btn-excluir" onClick={() => excluirFilme(editFilm.id)}>Excluir filme</button>
          </div>
        </div>
      )}

      {view === 'Citações' && (
        <div className="citacoes">
          <h2>Mural de Citações</h2>
          <p className="muted">Frases e títulos favoritos do cinema.</p>
          <select value={sort} onChange={e => setSort(e.target.value)} className="sort-select">
            <option value="az">A-Z</option>
            <option value="za">Z-A</option>
            <option value="recent">Mais recentes</option>
            <option value="old">Mais antigos</option>
            <option value="fav">Favoritos</option>
          </select>
          {sortFilms(films).filter(f => f.cover).map(f => (
            <div key={f.id} className="citacao-card">
              <p className="citacao-text">"{f.title}"</p>
              <p className="citacao-author">— {f.director}</p>
            </div>
          ))}
          {films.length === 0 && <p className="muted">Nenhuma citação ainda.</p>}
        </div>
      )}

      {view === 'Favoritos' && (
        <div className="favoritos">
          <h2>Quatro Favoritos</h2>
          <p className="muted">Selecione 4 filmes manualmente, reordene arrastando, substitua ou remova sem excluir da biblioteca.</p>
          {showFavoritoMenu && (
            <div className="fav-menu-backdrop" onClick={() => setShowFavoritoMenu(false)} />
          )}
          {favoritoSelecao !== null && showFavoritoMenu && (
            <div className="fav-menu">
              <p className="muted">Substituir o {favoritos[favoritoSelecao] ? films.find(x => x.id === favoritos[favoritoSelecao])?.title : ''} por:</p>
              {sortFilms(films.filter(f => !favoritos.includes(f.id))).map(f => (
                <button key={f.id} className="fav-opcao" onClick={() => substituirFavorito(favoritoSelecao, f.id)}>
                  {f.cover ? <img src={f.cover} alt={f.title} /> : <span className="ph">Sem pôster</span>}
                  <span>{f.title}</span>
                </button>
              ))}
              <button className="fav-opcao fav-opcao-null" onClick={() => substituirFavorito(favoritoSelecao, '')}>
                <span>Remover favorito</span>
              </button>
            </div>
          )}
          <div className="fav-grid" onDragOver={e => e.preventDefault()}>
            {favoritos.map((id, idx) => {
              const f = films.find(x => x.id === id)
              if (!f) return null
              return (
                <div key={id + idx} className="fav-card" draggable onDragStart={e => { e.dataTransfer.setData('text/fav', id); e.dataTransfer.effectAllowed = 'move' }} onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const drag = e.dataTransfer.getData('text/fav'); if (drag && drag !== id) movimentarFavorito(drag, id) }}>
                  <span className="fav-pos">{idx + 1}</span>
                  <div className="fav-cover-wrap" onMouseEnter={() => { setHovered(f); setPreviewVisible(true) }} onMouseMove={e => setPreviewPos({ x: e.clientX, y: e.clientY })} onMouseLeave={() => { setHovered(null); setPreviewVisible(false) }} onClick={() => setSelected(f)} onTouchStart={() => { setHovered(f); setPreviewVisible(true) }} onTouchEnd={() => { setHovered(null); setPreviewVisible(false) }}>
                    {f.cover ? <img src={f.cover} alt={f.title} /> : <div className="fav-cover-ph">Sem pôster</div>}
                    <div className="stars">{'★'.repeat(f.rating) + '☆'.repeat(5 - f.rating)}</div>
                  </div>
                  <p>{f.title}</p>
                  <div className="fav-acoes">
                    <button className="btn-toggle" onClick={() => { setFavoritoSelecao(idx); setShowFavoritoMenu(true) }}>Substituir</button>
                    <button className="btn-excluir" onClick={() => substituirFavorito(idx, '')}>Remover</button>
                  </div>
                </div>
              )
            })}
            {favoritos.length < 4 && Array.from({ length: 4 - favoritos.length }).map((_, i) => (
              <div key={`vazio-${i}`} className="fav-card fav-vazio" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); const drag = e.dataTransfer.getData('text/fav'); if (drag && !favoritos.includes(drag)) { setFavoritos(prev => [...prev, drag].slice(0, 4)) } }}>
                + Adicionar favorito
              </div>
            ))}
          </div>
          {favoritos.length === 0 && <p className="muted">Nenhum favorito selecionado.</p>}
          <div className="fav-selecionar">
            <h4>Escolher filmes para favoritos</h4>
            <div className="fav-grid">
              {films.filter(f => !favoritos.includes(f.id)).slice(0, 12).map(f => (
                <div key={f.id} className="fav-card fav-agregar" onClick={() => adicionarFavorito(f.id)}>
                  {f.cover ? <img src={f.cover} alt={f.title} /> : <div className="fav-cover-ph">Sem pôster</div>}
                  <p>{f.title}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {view === 'Listas' && (
        <div className="listas">
          <h2>Listas Cinematográficas</h2>
          <p className="muted">Crie listas personalizadas de filmes.</p>
          {isAdmin && <div className="lista-form">
            <input placeholder="Nome da lista" value={listaNome} onChange={e => setListaNome(e.target.value)} />
            <button className="btn" onClick={() => {
              if (!listaNome.trim()) return
              setListas(prev => [...prev, { id: String(Date.now()), nome: listaNome.trim(), filmes: [] }])
              setListaNome('')
            }}>Criar lista</button>
          </div>}
          {listas.length === 0 && <p className="muted">Nenhuma lista criada ainda.</p>}
          {listas.map(l => {
            const filmesLista = films.filter(f => l.filmes.includes(f.id))
            const filmesNaoNaLista = films.filter(f => !l.filmes.includes(f.id))
            const aberta = listaAtiva === l.id
            return (
              <div key={l.id} className="lista-card">
                  <div className="lista-header">
                    <h3>{l.nome}</h3>
                    {isAdmin && <button className="btn-toggle" onClick={() => setListaAtiva(aberta ? null : l.id)}>
                      {aberta ? 'Fechar' : 'Editar filmes'}
                    </button>}
                    {isAdmin && <button className="btn-excluir" onClick={() => { if (confirm('Excluir lista?')) setListas(prev => prev.filter(x => x.id !== l.id)) }}>Excluir lista</button>}
                  </div>
                <p className="muted">{l.filmes.length} filme{l.filmes.length !== 1 ? 's' : ''}</p>
                {filmesLista.length > 0 && (
                  <div className="lista-capa-row">
                    {filmesLista.slice(0, 5).map(f => (
                      <div key={f.id} className="lista-capa-wrap">
                        {f.cover ? <img src={f.cover} alt={f.title} className="lista-capa-mini" /> : <div className="lista-capa-mini ph">Sem pôster</div>}
                        <div className="lista-preview">
{f.cover ? <img src={f.cover} alt={f.title} /> : <div className="lista-preview-ph">Sem pôster</div>}
                          <span>{f.director}</span>
                        </div>
                      </div>
                    ))}
                    {filmesLista.length > 5 && <span className="lista-capa-mais">+{filmesLista.length - 5}</span>}
                  </div>
                )}
                {aberta && (
                  <div className="lista-books">
                    {filmesLista.length === 0 ? (
                      <p className="muted">Nenhum filme nesta lista ainda.</p>
                    ) : (
                      <>
                        <p className="muted" style={{ marginBottom: '0.6rem' }}>Filmes na lista:</p>
                        <div className="lista-livros-grid">
                          {filmesLista.map(f => (
                            <div key={f.id} className="lista-livro-item">
                              {f.cover ? <img src={f.cover} alt={f.title} className="lista-livro-cover" /> : <div className="lista-livro-cover ph">Sem pôster</div>}
                              <span className="lista-livro-title">{f.title}</span>
                              <button className="btn-remover" onClick={() => removerFilmeLista(l.id, f.id)} title="Remover">×</button>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
<hr className="lista-divider" />
                    <p className="muted" style={{ marginBottom: '0.6rem' }}>Adicionar filme:</p>
                    <div className="lista-add-search">
                      <input placeholder="Pesquisar filme..." value={listaSearch} onChange={e => setListaSearch(e.target.value)} className="search-bar-input" />
                    </div>
                    <div className="lista-add-grid">
                      {filmesNaoNaLista.filter(f => f.title.toLowerCase().includes(listaSearch.toLowerCase())).length === 0 ? (
                        <p className="muted">Nenhum filme encontrado.</p>
                      ) : (
                        filmesNaoNaLista.filter(f => f.title.toLowerCase().includes(listaSearch.toLowerCase())).map(f => (
                          <div key={f.id} className="lista-add-item">
                            {f.cover ? <img src={f.cover} alt={f.title} className="lista-add-cover" /> : <div className="lista-add-cover ph">Sem pôster</div>}
                            <span className="lista-add-title">{f.title}</span>
                            <button className="btn-adicionar" onClick={() => adicionarFilmeLista(l.id, f.id)} title="Adicionar">+</button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {view === 'Diário' && (
        <div className="diario">
          <h2>Calendário {ANO_ATUAL}</h2>
          <p className="muted">Clique em um dia para registrar quantos filmes assistiu.</p>
          <p className="diario-total">Filmes assistidos em {ANO_ATUAL}: <strong>{Object.values(diary).reduce((s, v) => s + v.filmes, 0)}</strong> · Tempo total: <strong>{formatarMinutos(Object.values(diary).reduce((s, v) => s + v.minutos, 0))}</strong></p>
          <div className="diario-stats">
            <div className="stat"><span className="num">{diarioStats.diasAssistidos}</span><span className="lbl">dias assistidos</span></div>
            <div className="stat"><span className="num">{diarioStats.diasNaoAssistidos}</span><span className="lbl">dias não assistidos</span></div>
            <div className="stat"><span className="num">{diarioStats.maxStreak}</span><span className="lbl">dias consecutivos</span></div>
            <div className="stat"><span className="num">{diarioStats.mesMais}</span><span className="lbl">mês mais assistido</span></div>
            <div className="stat"><span className="num">{diarioStats.mesMenos}</span><span className="lbl">mês menos assistido</span></div>
          </div>
          <div className="calendar">
            {Array.from({ length: 12 }).map((_, m) => {
              const days = new Date(ANO_ATUAL, m + 1, 0).getDate()
              const first = new Date(ANO_ATUAL, m, 1).getDay()
              return (
                <div key={m} className="month">
                  <h3>{['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][m]}</h3>
                  <div className="week">{['D','S','T','Q','Q','S','S'].map((d, i) => <span key={i}>{d}</span>)}</div>
                  <div className="days">
                    {Array.from({ length: first }).map((_, i) => <span key={`e${i}`} className="empty" />)}
                    {Array.from({ length: days }).map((_, i) => {
                      const date = `${ANO_ATUAL}-${String(m + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`
                      const entry = diary[date]
                      const n = entry?.filmes ?? 0
                      const mins = entry?.minutos ?? 0
                      const diaObj = new Date(date)
                      const hoje = new Date()
                      hoje.setHours(0, 0, 0, 0)
                      const passou = diaObj < hoje
                      let classe = 'day '
                      if (n === 0 && mins === 0) {
                        classe += passou ? 'missed' : 'read'
                      } else if (n === 1 && mins === 0) {
                        classe += 'one'
                      } else if (n === 2 && mins === 0) {
                        classe += 'two'
                      } else if (mins > 0 || n > 2) {
                        classe += 'many'
                      } else {
                        classe += 'read'
                      }
                      const fmtMin = (t: number) => t >= 60 ? `${Math.floor(t / 60)}h${t % 60 ? ' ' + (t % 60) + 'min' : ''}` : `${t}min`
                      return (
                        <button key={date} className={classe} title={`${n} filme${n !== 1 ? 's' : ''} • ${fmtMin(mins)}`} onClick={() => { if (isAdmin) { setDiaryEdit(date); setDiaryFilmes(String(n)); setDiaryMinutos(String(mins)) } }}>
                          <span className="dn">{i + 1}</span>
                          {n ? <span className="pn">{n}</span> : null}
                          {mins > 0 ? <span className="pt">{fmtMin(mins)}</span> : null}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {view === 'Ingressos' && (
        <div className="ingressos">
          <h2>Ingressos</h2>
          <p className="muted">Cada sessão registrada no diário gera um ingresso personalizado.</p>
          {ingressos.length === 0 ? (
            <p className="muted">Nenhum ingresso ainda. Registre sessões no Diário para gerar ingressos.</p>
          ) : (
            <div className="ingresso-grid">
              {ingressos.map(t => (
                <div key={t.id} className="ingresso-card">
                  <div className="ingresso-stub">
                    <div className="ingresso-top">
                      <span className="ingresso-codigo">ING #{t.id.slice(-4)}</span>
                      <span className="ingresso-data">{t.date}</span>
                    </div>
                    <div className="ingresso-corpo">
                      <div className="ingresso-filme">
                        <div className="ingresso-capa ph">🎬</div>
                        <div className="ingresso-info">
                          <div className="ingresso-titulo">Sessão de Cinema</div>
                          <div className="ingresso-diretor">Diário · {t.date}</div>
                          <div className="ingresso-detalhe">{t.filmes} filme{t.filmes !== 1 ? 's' : ''} · {formatarMinutos(t.minutos)}</div>
                        </div>
                      </div>
                      <div className="ingresso-linha"></div>
                      <div className="ingresso-assento">
                        <span className="ingresso-label">Sessão</span>
                        <span className="ingresso-valor">{t.date}</span>
                      </div>
                    </div>
                    <div className="ingresso-barra"></div>
                  </div>
                  <div className="ingresso-acoes">
                    <button className="btn-ingresso" onClick={() => exportarIngresso(t.id)}>Exportar imagem</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'Linha do Tempo' && (
        <div className="timeline">
          <h2>Linha do Tempo Cinematográfica</h2>
          <p className="muted">Todas as sessões do diário em ordem cronológica.</p>
          <div className="timeline-toolbar">
            <select value={timelineYear} onChange={e => setTimelineYear(Number(e.target.value))} className="timeline-year-select">
              {anosDiario.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          {anosDiario.length === 0 ? (
            <p className="muted">Nenhum registro no diário ainda.</p>
          ) : (
            <div className="timeline-anos">
              {anosDiario.map(ano => (
                <div key={ano} className={ano === timelineYear ? 'timeline-ano ativo' : 'timeline-ano'}>
                  <h3>{ano}</h3>
                  <div className="timeline-meses">
                    {mesesDoAno(ano).map(([mes, entradas]) => (
                      <div key={mes} className="timeline-mes">
                        <h4>{mes}</h4>
                        {entradas.map(e => (
                          <div key={e.date} className="timeline-entrada">
                            <span className="timeline-data">{e.date}</span>
                            <span className="timeline-detalhe">{e.filmes} filme{e.filmes !== 1 ? 's' : ''} · {formatarMinutos(e.minutos)}</span>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'Conquistas' && (
        <div className="conquistas">
          <h2>Conquistas</h2>
          <p className="muted">Desbloqueie medalhas conforme sua jornada cinematográfica avança.</p>
          <div className="conquistas-grid">
            {conquistas.map(c => (
              <div key={c.id} className={`conquista-card ${c.desbloqueada ? 'desbloqueada' : 'bloqueada'}`}>
                <div className="conquista-medalha">{c.icone}</div>
                <div className="conquista-info">
                  <div className={`conquista-titulo ${c.desbloqueada ? '' : 'bloqueada'}`}>{c.titulo}</div>
                  <div className="conquista-descricao">{c.descricao}</div>
                  <div className="conquista-requisito">{c.atual} / {c.requisito}</div>
                </div>
                <div className="conquista-progresso">
                  <div className="conquista-barra">
                    <div className="conquista-preenchimento" style={{ width: `${c.progresso}%` }}></div>
                  </div>
                  <span className="conquista-pct">{c.progresso.toFixed(0)}%</span>
                </div>
              </div>
            ))}
          </div>
          <p className="muted">{conquistas.filter(c => c.desbloqueada).length} de {conquistas.length} conquistas desbloqueadas.</p>
        </div>
      )}

      {view === 'Retrospectiva' && (
        <div className="retrospectiva">
          <h2>Retrospectiva Cinematográfica</h2>
          <p className="muted">Revise sua jornada ano a ano com estatísticas e colagem de pôsteres.</p>
          <div className="retro-toolbar">
            <select value={retroYear} onChange={e => setRetroYear(Number(e.target.value))} className="retro-year-select">
              {anosDisponiveis.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>
          {anosDisponiveis.length === 0 ? (
            <p className="muted">Nenhum registro para exibir.</p>
          ) : (
            <>
              <div className="retro-estats">
                <div className="retro-stat">
                  <span className="retro-num">{filmesAno(retroYear)}</span>
                  <span className="retro-lbl">filmes assistidos</span>
                </div>
                <div className="retro-stat">
                  <span className="retro-num">{formatarMinutos(minutosAno(retroYear))}</span>
                  <span className="retro-lbl">tempo total</span>
                </div>
                <div className="retro-stat">
                  <span className="retro-num">{progressoMeta.toFixed(0)}%</span>
                  <span className="retro-lbl">progresso da meta</span>
                </div>
                <div className="retro-stat">
                  <span className="retro-num">{resenhas.filter(r => r.data.startsWith(String(retroYear))).length}</span>
                  <span className="retro-lbl">resenhas escritas</span>
                </div>
              </div>
              <div className="retro-colagem">
                <h3>Colagem de Pôsteres — {retroYear}</h3>
                <div className="retro-posteres">
                  {posteresAno(retroYear).map(f => (
                    <div key={f.id} className="retro-poster">
                      {f.cover ? <img src={f.cover} alt={f.title} className="retro-capa" /> : <div className="retro-capa ph">Sem pôster</div>}
                      <span className="retro-titulo">{f.title}</span>
                    </div>
                  ))}
                  {posteresAno(retroYear).length === 0 && <p className="muted">Nenhum pôster neste ano.</p>}
                </div>
                <button className="btn-retro" onClick={() => exportarRetrospectiva(retroYear)}>Exportar retrospectiva como imagem</button>
              </div>
            </>
          )}
        </div>
      )}

      {view === 'Memórias' && (
        <div className="memorias">
          <h2>Memórias de Cinema</h2>
          <p className="muted">Registre sentimentos, lembranças, fotografias e reflexões vinculadas a filmes.</p>
          {isAdmin && (
            <div className="memoria-toolbar">
              <button className="btn" onClick={() => { setMemoriaEdit(null); setMemoriaForm({ id: '', filmeId: null, titulo: '', texto: '', sentimento: '', privada: true, data: new Date().toISOString() }); setShowMemoriaForm(true) }}>+ Nova memória</button>
            </div>
          )}
          {memorias.length === 0 ? (
            <p className="muted">Nenhuma memória registrada ainda.</p>
          ) : (
            <div className="memoria-grid">
              {memorias.map(m => {
                const f = films.find(x => x.id === m.filmeId)
                return (
                  <div key={m.id} className={`memoria-card ${m.privada ? 'privada' : ''}`}>
                    <div className="memoria-header">
                      <h3>{m.titulo || 'Sem título'}</h3>
                      {m.privada && <span className="memoria-privada">Privada</span>}
                      <span className="memoria-data">{new Date(m.data).toLocaleDateString('pt-BR')}</span>
                    </div>
                    {f && (
                      <div className="memoria-filme">
                        <div className="memoria-capa">{f.cover ? <img src={f.cover} alt={f.title} /> : <span className="ph">🎬</span>}</div>
                        <span className="memoria-filme-titulo">{f.title}</span>
                      </div>
                    )}
                    <div className="memoria-sentimento">{m.sentimento ? `Sentimento: ${m.sentimento}` : ''}</div>
                    <div className="memoria-texto">{m.texto}</div>
                    {m.foto && <img src={m.foto} className="memoria-foto" alt="Memória" />}
                    {isAdmin && (
                      <div className="memoria-acoes">
                        <button className="btn-editar-meta" onClick={() => { setMemoriaEdit(m); setMemoriaForm({ ...m }); setShowMemoriaForm(true) }}>Editar</button>
                        <button className="btn-excluir" onClick={() => excluirMemoria(m.id)}>Excluir</button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
          {showMemoriaForm && (
            <div className="modal-backdrop" onClick={() => setShowMemoriaForm(false)}>
              <div className="modal" onClick={e => e.stopPropagation()}>
                <button className="close" onClick={() => setShowMemoriaForm(false)}>×</button>
                <h2>{memoriaEdit ? 'Editar memória' : 'Nova memória'}</h2>
                <div className="memoria-form">
                  <label>Título
                    <input value={memoriaForm.titulo} onChange={e => setMemoriaForm({ ...memoriaForm, titulo: e.target.value })} />
                  </label>
                  <label>Filme (opcional)
                    <select value={memoriaForm.filmeId || ''} onChange={e => setMemoriaForm({ ...memoriaForm, filmeId: e.target.value || null })}>
                      <option value="">Sem filme vinculado</option>
                      {films.map(f => <option key={f.id} value={f.id}>{f.title}</option>)}
                    </select>
                  </label>
                  <label>Sentimento
                    <input value={memoriaForm.sentimento} placeholder="ex: alegria, nostalgia, melancolia" onChange={e => setMemoriaForm({ ...memoriaForm, sentimento: e.target.value })} />
                  </label>
                  <label>Texto / reflexão
                    <textarea value={memoriaForm.texto} rows={4} onChange={e => setMemoriaForm({ ...memoriaForm, texto: e.target.value })} />
                  </label>
                  <label>Foto da memória
                    <input type="file" accept="image/*" onChange={e => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      const reader = new FileReader()
                      reader.onload = () => setMemoriaForm({ ...memoriaForm, foto: reader.result as string })
                      reader.readAsDataURL(file)
                    }} />
                  </label>
                  <label className="checkbox-row">
                    <input type="checkbox" checked={memoriaForm.privada} onChange={e => setMemoriaForm({ ...memoriaForm, privada: e.target.checked })} />
                    Manter privada
                  </label>
                </div>
                <div className="modal-actions">
                  <button className="btn" onClick={salvarMemoria}>Salvar</button>
                  <button className="btn-outline" onClick={() => setShowMemoriaForm(false)}>Cancelar</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {view === 'Sobre mim' && (
        <div className="sobre">
          <div className="profile-card">
            <div className="profile-header">
              <div className="profile-avatar" onClick={() => { if (isAdmin) document.getElementById('profile-foto-input')?.click() }} style={{ cursor: isAdmin ? 'pointer' : 'default' }}>
                <img src={perfil?.foto || "https://i.pravatar.cc/300?img=11"} alt={perfil?.nome || 'Yasmin Rolim Duarte'} />
                {isAdmin && <input id="profile-foto-input" type="file" accept="image/*" style={{ display: 'none' }} onChange={e => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const reader = new FileReader()
                  reader.onload = () => setPerfil(prev => ({ ...(prev || {}), foto: reader.result as string }))
                  reader.readAsDataURL(file)
                }} />}
              </div>
              <div className="profile-name-group">
                <h2 className="profile-name">{perfil?.nome || 'Yasmin Rolim Duarte'}</h2>
                <p className="profile-apelido">« {perfil?.apelido || 'Yas'} »</p>
              </div>
              {isAdmin && <button className="btn-editar-perfil" onClick={() => {
                setPerfilForm({
                  nome: perfil?.nome || '',
                  apelido: perfil?.apelido || '',
                  idade: perfil?.idade || '',
                  cidade: perfil?.cidade || '',
                  generoFavorito: perfil?.generoFavorito || '',
                  filmeFavorito: perfil?.filmeFavorito || '',
                  citacao: perfil?.citacao || '',
                  bio: perfil?.bio || ''
                })
                setEditingPerfil(true)
               }}>✎ Editar</button>}
            </div>
            <div className="profile-meta">
              <div className="profile-item">
                <span className="profile-item-label">Idade</span>
                <span className="profile-item-value">{perfil?.idade || '24'} anos</span>
              </div>
              <div className="profile-item">
                <span className="profile-item-label">Cidade</span>
                <span className="profile-item-value">{perfil?.cidade || 'São Paulo, SP'}</span>
              </div>
              <div className="profile-item">
                <span className="profile-item-label">Gênero favorito</span>
                <span className="profile-item-value">{perfil?.generoFavorito || 'Ficção científica'}</span>
              </div>
              <div className="profile-item">
                <span className="profile-item-label">Filmes assistidos</span>
                <span className="profile-item-value">{assistidos.length}</span>
              </div>
              <div className="profile-item">
                <span className="profile-item-label">Estrelas doadas</span>
                <span className="profile-item-value">{films.reduce((s, f) => s + f.rating, 0)}★</span>
              </div>
            </div>
            <div className="profile-fav-book">
              <span className="profile-item-label">Filme favorito</span>
              <div className="profile-fav-wrap">
                <img className="profile-fav-cover" src={favorito?.cover || DEFAULT_POSTER} alt={favorito?.title || tituloFavorito || FILME_PADRAO} />
                <div className="profile-fav-info">
                  <span className="profile-fav-title">{favorito?.title || tituloFavorito || FILME_PADRAO}</span>
                  <span className="profile-fav-author">
                    {favorito ? `— ${favorito.director}` : tituloFavorito ? '— não encontrado na coleção' : `— ${DIRETOR_PADRAO}`}
                  </span>
                </div>
              </div>
            </div>
            <div className="profile-quote">
              <span className="profile-item-label">Citação favorita</span>
              <p className="profile-quote-text">"{perfil?.citacao || 'O cinema é a arte de contar histórias com luz e som.'}" — {perfil?.nome || 'Yasmin Rolim Duarte'}</p>
            </div>
            <div className="profile-bio">
              <span className="profile-item-label">Sobre mim</span>
              <p className="profile-bio-text">{perfil?.bio || 'Apaixonada por filmes que guardam segredos entre as cenas. Cineclube-assim, colecionadora de edições especiais e acredita que todo filme tem uma cena que muda a vida.'}</p>
            </div>
            <div className="profile-stats">
              <div className="profile-stat">
                <span className="profile-stat-num">{assistidos.length}</span>
                <span className="profile-stat-lbl">filmes assistidos</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat-num">{films.filter(f => f.label === 'Assistido' && f.anoAssistido === 2027).length}</span>
                <span className="profile-stat-lbl">assistidos em 2027</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat-num">{films.length}</span>
                <span className="profile-stat-lbl">filmes na coleção</span>
              </div>
              <div className="profile-stat">
                <span className="profile-stat-num">{desejos.length}</span>
                <span className="profile-stat-lbl">na fila de assistir</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="footer">
        <p>Entre imagens e memórias.</p>
        <p>Minha Cinepédia · Yasmin Rolim Duarte</p>
      </footer>

      {diaryEdit && (
        <div className="modal-backdrop" onClick={() => setDiaryEdit(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setDiaryEdit(null)}>×</button>
            <h2>{diaryEdit}</h2>
            <label className="perfil-form-label">Filmes assistidos</label>
            <input type="number" min="0" value={diaryFilmes} onChange={e => setDiaryFilmes(e.target.value)} />
            <label className="perfil-form-label">Tempo assistido (minutos)</label>
            <input type="number" min="0" value={diaryMinutos} onChange={e => setDiaryMinutos(e.target.value)} />
            <div className="modal-actions">
              <button className="btn-outline" onClick={() => setDiaryEdit(null)}>Cancelar</button>
              <button className="btn" onClick={() => {
                setDiary(prev => ({ ...prev, [diaryEdit!]: { filmes: Math.max(0, Number(diaryFilmes) || 0), minutos: Math.max(0, Number(diaryMinutos) || 0) } }))
                setDiaryEdit(null)
              }}>Salvar</button>
            </div>
          </div>
        </div>
      )}

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <button className="close" onClick={() => setSelected(null)}>×</button>
            {selected.cover && <img className="modal-cover" src={selected.cover} alt={selected.title} />}
            <h2>{selected.title}</h2>
            <p className="genre">{selected.genre} · {selected.director}</p>
            <p className="stars">{'★'.repeat(selected.rating) + '☆'.repeat(5 - selected.rating)}</p>
            <p className="review">{selected.runtime} min · {selected.label}</p>
            <p className="review">Resenha pessoal: em breve.</p>
            {isAdmin && <button className="btn" onClick={() => { setEditFilm(selected); setSelected(null) }}>Editar</button>}
          </div>
        </div>
      )}

      {hovered && (
        <div
          className={`preview-float ${previewVisible ? 'show' : ''}`}
          style={{
            left: Math.max(10, Math.min(window.innerWidth - 170, previewPos.x + 16)),
            top: Math.max(10, Math.min(window.innerHeight - 240, previewPos.y + 16)),
          }}
        >
          {hovered.cover ? <img src={hovered.cover} alt={hovered.title} /> : <div className="cover-card-ph">Sem pôster</div>}
          <strong>{hovered.title}</strong>
          <span>{hovered.director}</span>
          <span>{hovered.runtime} min</span>
          <span>{'★'.repeat(hovered.rating) + '☆'.repeat(5 - hovered.rating)}</span>
        </div>
      )}
    </div>
  )
}
