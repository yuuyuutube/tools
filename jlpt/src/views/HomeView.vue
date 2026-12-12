<script setup lang="ts">
import { ref, computed } from 'vue'
import { CalendarDays, X, Timer, Zap } from 'lucide-vue-next'
import { useQuizStore } from '@/stores/useQuizStore'
import { useSchedulerStore } from '@/stores/useSchedulerStore'
import StudyMascot from '@/components/StudyMascot.vue'

const quiz = useQuizStore()
const scheduler = useSchedulerStore()
const dialog = ref<HTMLDialogElement>()
const input = ref('')
const error = ref('')
const saving = ref(false)
const categories = [
  ['vocabulary', '語彙'], ['grammar', '文法'], ['reading', '讀解'],
] as const
const examLabel = computed(() => {
  const days = scheduler.remainingDays
  if (days === null) return '設定考期'
  if (days < 0) return '考期已過'
  return days === 0 ? '考試日' : '距考試'
})
const hasDaily = computed(() => scheduler.todayQuestionPool.length > 0)

function editDate() {
  input.value = scheduler.targetExamDate >= scheduler.date ? scheduler.targetExamDate : ''
  error.value = ''
  dialog.value?.showModal()
}
async function save(value: string) {
  saving.value = true
  error.value = ''
  try {
    await scheduler.setTargetExamDate(value)
    dialog.value?.close()
  } catch {
    error.value = '考期暫時無法儲存。'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <main class="page home">
    <h1 class="visually-hidden">日檢 N1 練習</h1>
    <div class="workspace sheet">
      <div class="stage">
        <button class="exam-tool" @click="editDate">
          <CalendarDays :size="19" />
          <span>{{ examLabel }}</span>
          <strong v-if="scheduler.remainingDays !== null && scheduler.remainingDays > 0">{{ scheduler.remainingDays }} 天</strong>
        </button>
        <StudyMascot />
        <div class="speech">{{ hasDaily ? '今天一起翻幾頁吧。' : '今天的練習都收好了。' }}</div>
      </div>

      <div class="dashboard">
        <div class="stat">
          <span>今日練習</span>
          <div><strong>{{ scheduler.dailyCompletedCount }}</strong><small> / {{ scheduler.dailyTargetCount }} 題</small></div>
          <progress aria-label="今日練習" :max="scheduler.dailyTargetCount || 1" :value="scheduler.dailyCompletedCount"/>
        </div>
        <div class="stat">
          <span>已掌握</span>
          <div><strong>{{ quiz.masteredCount }}</strong><small> / {{ quiz.totalCount }} 題</small></div>
          <progress aria-label="題庫掌握度" :max="quiz.totalCount || 1" :value="quiz.masteredCount"/>
        </div>
        <dl class="categories">
          <div v-for="[key, label] in categories" :key="key">
            <dt>{{ label }}</dt><dd>{{ quiz.masteryByCategory[key] }}%</dd>
          </div>
        </dl>
        <div class="home-actions">
          <RouterLink class="primary" :to="{ path: '/quiz', query: { mode: hasDaily ? 'daily' : 'micro' } }">
            {{ hasDaily ? '開始今日練習' : '開始快刷' }}
          </RouterLink>
          <RouterLink v-if="hasDaily" class="icon" :to="{ path: '/quiz', query: { mode: 'micro' } }" aria-label="快刷 10 題" title="快刷 10 題"><Zap /></RouterLink>
          <RouterLink class="icon" :to="{ path: '/quiz', query: { mode: 'mock' } }" aria-label="計時練習" title="計時練習"><Timer /></RouterLink>
        </div>
      </div>
    </div>

    <dialog ref="dialog">
      <form class="dialog-form" @submit.prevent="save(input)">
        <div class="toolbar"><label for="exam-date">考試日期</label><button type="button" class="icon" aria-label="關閉" @click="dialog?.close()"><X /></button></div>
        <input id="exam-date" v-model="input" type="date" :min="scheduler.date" required autofocus>
        <p v-if="error" role="alert">{{ error }}</p>
        <div class="toolbar">
          <button v-if="scheduler.targetExamDate" class="text-button" type="button" :disabled="saving" @click="save('')">移除考期</button>
          <button class="primary" :disabled="saving">儲存</button>
        </div>
      </form>
    </dialog>
  </main>
</template>
