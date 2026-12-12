<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Bookmark, Timer } from 'lucide-vue-next'
import { useQuizStore } from '@/stores/useQuizStore'
import { useSchedulerStore } from '@/stores/useSchedulerStore'
import QuizCard from '@/components/quiz/QuizCard.vue'
import StudyMascot from '@/components/StudyMascot.vue'
import type { Question } from '@/types/question'

const route = useRoute()
const router = useRouter()
const quiz = useQuizStore()
const scheduler = useSchedulerStore()
const mode = typeof route.query.mode === 'string' ? route.query.mode : 'daily'
const titles: Record<string, string> = {
  daily: '今日練習', mock: '計時練習', micro: '快刷 10 題',
  wrong: '錯題重測', bookmark: '收藏重測', uncertain: '不確定題', note: '筆記題', retry: '本輪錯題',
}
const timed = mode === 'mock'
const questions = new Map(quiz.questions.map(question => [question.id, question]))
const key = 'n1-session:' + route.fullPath
const back = ['wrong', 'bookmark', 'uncertain', 'note'].includes(mode) ? '/bookmarks' : '/'

function sample(pool: Question[], count: number) {
  const copy = [...pool]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, count)
}

function buildQueue(): Question[] {
  const category = route.query.category
  const pool = typeof category === 'string' ? quiz.questions.filter(q => q.category === category) : quiz.questions
  switch (mode) {
    case 'daily': return scheduler.todayQuestionPool
    case 'mock': return ['vocabulary', 'grammar', 'reading'].flatMap(category =>
      sample(quiz.questions.filter(q => q.category === category), 5))
    case 'wrong': return quiz.wrongQuestions.filter(entry => !route.query.risk || entry.risk === route.query.risk).map(entry => entry.question)
    case 'bookmark': return quiz.bookmarkedQuestions
    case 'uncertain': return quiz.uncertainQuestions
    case 'note': return quiz.notedQuestions
    case 'retry': return idsToQuestions(typeof route.query.ids === 'string' ? route.query.ids.split(',') : [])
    default: return sample(pool, 10)
  }
}

function idsToQuestions(ids: string[]) {
  return [...new Set(ids)].flatMap(id => {
    const question = questions.get(id)
    return question ? [question] : []
  })
}

interface Session {
  ids: string[]
  picks: Record<string, number>
  index: number
  deadline: number | null
  date: string
}

function restore(): Session | null {
  try {
    const raw = sessionStorage.getItem(key)
    if (!raw) return null
    const saved = JSON.parse(raw) as Session
    if (mode === 'daily' && saved.date !== scheduler.date) return null
    if (saved.index >= saved.ids.length || saved.ids.some(id => !questions.has(id))) return null
    return saved
  } catch {
    return null
  }
}

function newSession(): Session {
  const queue = buildQueue()
  return { ids: queue.map(q => q.id), picks: {}, index: 0, date: scheduler.date,
    deadline: timed && queue.length ? Date.now() + queue.length * 90000 : null }
}

const session = ref(restore() ?? newSession())
const seconds = ref(0)
const expired = ref(false)
const busy = ref(false)
const error = ref('')
const heading = ref<HTMLElement>()
const queue = computed(() => idsToQuestions(session.value.ids))
const current = computed(() => queue.value[session.value.index])
const selected = computed(() => current.value ? session.value.picks[current.value.id] ?? null : null)
const finished = computed(() => queue.value.length > 0 && (expired.value || session.value.index >= queue.value.length))
const answered = computed(() => queue.value.filter(q => q.id in session.value.picks))
const missed = computed(() => answered.value.filter(q => session.value.picks[q.id] !== q.answer))
const correct = computed(() => answered.value.length - missed.value.length)
const time = computed(() => Math.floor(seconds.value / 60) + ':' + String(seconds.value % 60).padStart(2, '0'))
const categories = [['vocabulary', '語彙'], ['grammar', '文法'], ['reading', '讀解']] as const
const breakdown = computed(() => categories.flatMap(([category, label]) => {
  const rows = answered.value.filter(q => q.category === category)
  return rows.length ? [{ label, total: rows.length, correct: rows.filter(q => session.value.picks[q.id] === q.answer).length }] : []
}))

function store() {
  try {
    if (finished.value) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, JSON.stringify(session.value))
  } catch {
    // 進度已存在 IndexedDB，分頁暫存不可用時仍可繼續作答。
  }
}
function tick() {
  const deadline = session.value.deadline
  if (deadline === null || finished.value) return
  seconds.value = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
  if (seconds.value === 0 && !busy.value) {
    expired.value = true
    store()
    focusHeading()
  }
}
let timer: ReturnType<typeof setInterval>
onMounted(() => {
  tick()
  store()
  timer = setInterval(tick, 250)
})
onUnmounted(() => clearInterval(timer))

async function focusHeading() {
  await nextTick()
  heading.value?.focus()
  window.scrollTo(0, 0)
}

async function answer(index: number) {
  const question = current.value
  tick()
  if (!question || busy.value || selected.value !== null || finished.value) return
  busy.value = true
  error.value = ''
  try {
    await quiz.answerQuestion(question.id, question.answer === index)
    session.value.picks[question.id] = index
    store()
  } catch {
    error.value = '這題尚未儲存，請再選一次。'
  } finally {
    busy.value = false
    tick()
  }
}

function next() {
  if ((!timed && selected.value === null) || busy.value || finished.value) return
  session.value.index++
  store()
  focusHeading()
}

async function save(update: () => Promise<void>) {
  try {
    await update()
  } catch {
    error.value = '變更尚未儲存，請再試一次。'
  }
}

function retry() {
  const ids = missed.value.slice(0, 25).map(q => q.id).join(',')
  if (mode === 'retry' && route.query.ids === ids) {
    session.value = newSession()
    store()
    focusHeading()
    return
  }
  void router.push({ path: '/quiz', query: { mode: 'retry', ids } })
}
</script>

<template>
  <main class="page study">
    <header class="toolbar page-tools">
      <RouterLink class="icon" :to="back" :aria-label="back === '/bookmarks' ? '複習本' : '返回首頁'"><ArrowLeft /></RouterLink>
      <h1 ref="heading" tabindex="-1">{{ titles[mode] ?? '練習' }}</h1>
      <div class="tools subtle">
        <span v-if="timed && current && !finished" class="tools"><Timer :size="16" />{{ time }}</span>
        <span v-if="current && !finished">{{ session.index + 1 }} / {{ queue.length }}</span>
      </div>
      <RouterLink v-if="back !== '/bookmarks'" class="icon" to="/bookmarks" aria-label="複習本" title="複習本"><Bookmark /></RouterLink>
    </header>
    <p v-if="error" class="notice" role="alert">{{ error }}</p>

    <section v-if="!queue.length" class="sheet empty">
      <StudyMascot />
      <p>{{ mode === 'daily' ? '今天的題單已經收好了。' : '這裡還沒有題目。' }}</p>
      <RouterLink class="primary" :to="{ path: '/quiz', query: { mode: 'micro' } }" v-if="mode !== 'micro'">開始快刷</RouterLink>
      <RouterLink v-else class="primary" to="/">回首頁</RouterLink>
    </section>

    <section v-else-if="finished" class="sheet results">
      <p>{{ expired ? '時間到' : '練習完成' }}</p>
      <div class="score">{{ correct }} <small>/ {{ queue.length }}</small></div>
      <p class="subtle">答對 {{ correct }} 題 · 答錯 {{ missed.length }} 題<span v-if="answered.length < queue.length"> · 未作答 {{ queue.length - answered.length }} 題</span></p>
      <dl class="categories" v-if="breakdown.length">
        <div v-for="row in breakdown" :key="row.label"><dt>{{ row.label }}</dt><dd>{{ row.correct }} / {{ row.total }}</dd></div>
      </dl>
      <details v-for="question in timed ? queue : missed" :key="question.id" class="result-detail">
        <summary lang="ja">{{ question.question }}</summary>
        <p v-if="question.readingText" class="passage" lang="ja">{{ question.readingText }}</p>
        <p>你的答案 <span lang="ja">{{ question.options[session.picks[question.id]!] ?? '未作答' }}</span></p>
        <p>正確答案 <span lang="ja">{{ question.options[question.answer] }}</span></p>
        <p>{{ question.explanation.detail }}</p>
        <p>{{ question.explanation.keyPoint }}</p>
      </details>
      <div class="result-actions">
        <button v-if="missed.length" class="primary" @click="retry">重練錯題{{ missed.length > 25 ? '（前 25 題）' : '' }}</button>
        <RouterLink :class="missed.length ? 'outline' : 'primary'" to="/">回首頁</RouterLink>
      </div>
    </section>

    <QuizCard v-else-if="current" :key="current.id" :question="current"
      :selected="selected" :reveal="!timed && selected !== null" :busy="busy"
      :is-bookmarked="quiz.getProgress(current.id).isBookmarked"
      :is-uncertain="quiz.getProgress(current.id).isUncertain"
      :note="quiz.getProgress(current.id).userNotes ?? ''"
      @answer="answer" @next="next"
      @toggle-bookmark="save(() => quiz.toggleBookmark(current!.id))"
      @toggle-uncertain="save(() => quiz.toggleUncertain(current!.id))"
      @update-note="save(() => quiz.setNote(current!.id, $event))">
      {{ session.index + 1 === queue.length ? '看結果' : '下一題' }}
    </QuizCard>
    <button v-if="timed && current && !finished && selected === null" class="text-button skip" :disabled="busy" @click="next">跳過這題</button>
  </main>
</template>
