<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-vue-next'
import { useQuizStore } from '@/stores/useQuizStore'
import StudyMascot from '@/components/StudyMascot.vue'

const quiz = useQuizStore()
const filters = [
  ['all', '錯題'], ['red', '高危'], ['yellow', '需注意'],
  ['bookmark', '收藏'], ['uncertain', '不確定'], ['note', '筆記'],
] as const
const active = ref<(typeof filters)[number][0]>('all')
const page = ref(0)
const pageSize = 8
const entries = computed(() => {
  switch (active.value) {
    case 'bookmark': return quiz.bookmarkedQuestions
    case 'uncertain': return quiz.uncertainQuestions
    case 'note': return quiz.notedQuestions
    case 'all': return quiz.wrongQuestions.map(entry => entry.question)
    default: return quiz.wrongQuestions.filter(entry => entry.risk === active.value).map(entry => entry.question)
  }
})
const count = computed(() => Math.ceil(entries.value.length / pageSize))
const visible = computed(() => entries.value.slice(page.value * pageSize, (page.value + 1) * pageSize))
const destination = computed(() => {
  const filter = active.value
  const risk = filter === 'red' || filter === 'yellow' ? filter : undefined
  return { path: '/quiz', query: { mode: filter === 'all' || risk ? 'wrong' : filter, risk } }
})
watch(active, () => { page.value = 0 })
watch(count, value => { page.value = Math.min(page.value, Math.max(0, value - 1)) })

function moveFilter(event: KeyboardEvent, index: number) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
  event.preventDefault()
  const offset = event.key === 'ArrowRight' ? 1 : -1
  const next = (index + offset + filters.length) % filters.length
  active.value = filters[next]![0]
  const controls = (event.currentTarget as HTMLElement).parentElement?.querySelectorAll('button')
  controls?.[next]?.focus()
}

function turn(direction: number) {
  page.value = Math.max(0, Math.min(count.value - 1, page.value + direction))
}
let gesture: { x: number; y: number } | undefined
function pointerDown(event: PointerEvent) {
  if (event.isPrimary) gesture = { x: event.clientX, y: event.clientY }
}
function pointerUp(event: PointerEvent) {
  if (!event.isPrimary || !gesture) return
  const x = event.clientX - gesture.x
  const y = event.clientY - gesture.y
  gesture = undefined
  if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y) * 1.5) turn(x < 0 ? 1 : -1)
}
</script>

<template>
  <main class="page study">
    <header class="toolbar page-tools">
      <RouterLink class="icon" to="/" aria-label="回首頁"><ArrowLeft /></RouterLink>
      <h1>複習本</h1>
    </header>
    <div class="book sheet">
      <div class="segments" role="group" aria-label="複習分類">
        <button v-for="([key, label], index) in filters" :key="key" :aria-pressed="active === key" @click="active = key" @keydown="moveFilter($event, index)">{{ label }}</button>
      </div>
      <div v-if="!entries.length" class="empty">
        <StudyMascot />
        <p>{{ active === 'all' ? '這一頁還沒有錯題。' : '這一頁還是空白的。' }}</p>
        <RouterLink class="primary" :to="{ path: '/quiz', query: { mode: 'micro' } }">開始快刷</RouterLink>
      </div>
      <template v-else>
        <RouterLink class="primary book-start" :to="destination">開始重測 · {{ entries.length }} 題</RouterLink>
        <ul class="book-list" @pointerdown="pointerDown" @pointerup="pointerUp" @pointercancel="gesture = undefined"
          @keydown.left.prevent="turn(-1)" @keydown.right.prevent="turn(1)">
          <li v-for="question in visible" :key="question.id">
            <RouterLink :to="{ path: '/quiz', query: { mode: 'retry', ids: question.id } }">
              <small>{{ question.subCategory }}</small>
              <span lang="ja">{{ question.question }}</span>
            </RouterLink>
            <p v-if="active === 'note'" class="note-preview">{{ quiz.getProgress(question.id).userNotes }}</p>
          </li>
        </ul>
        <div v-if="count > 1" class="pagination">
          <button class="icon" aria-label="上一頁" :disabled="page === 0" @click="turn(-1)"><ChevronLeft /></button>
          <span class="subtle" aria-live="polite">{{ page + 1 }} / {{ count }}</span>
          <button class="icon" aria-label="下一頁" :disabled="page >= count - 1" @click="turn(1)"><ChevronRight /></button>
        </div>
      </template>
    </div>
  </main>
</template>
