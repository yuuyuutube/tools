import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import db from '@/db/db'
import { useQuizStore } from '@/stores/useQuizStore'
import { todayKey, daysBetween } from '@/utils/date'

const EXAM_CONFIG_KEY = 'targetExamDate'
const DAILY_NEW_COUNT = 15

export const useSchedulerStore = defineStore('scheduler', () => {
  const quiz = useQuizStore()
  const targetExamDate = ref('')
  const date = ref(todayKey())
  const plan = ref<string[]>([])
  const remainingDays = computed(() => targetExamDate.value ? daysBetween(date.value, targetExamDate.value) : null)
  const phase = computed(() => {
    const days = remainingDays.value
    if (days === null || days < 0) return 'regular'
    if (days > 60) return 'foundation'
    if (days >= 30) return 'sprint'
    return 'rescue'
  })

  function buildPlan() {
    const wrong = quiz.wrongQuestions.map(entry => entry.question)
    const eligible = new Set(quiz.unmasteredQuestions)
    const ranked = [...new Set([...wrong, ...quiz.dueReviewQuestions, ...quiz.unmasteredQuestions])]
    const standard = [...new Set([...quiz.dueReviewQuestions, ...quiz.newQuestions.slice(0, DAILY_NEW_COUNT)])]
    if (phase.value === 'rescue') return ranked.slice(0, DAILY_NEW_COUNT)
    if (phase.value === 'sprint') {
      const target = Math.max(1, Math.ceil(eligible.size / (remainingDays.value ?? 30)))
      return ranked.slice(0, target)
    }
    return standard
  }

  async function refreshPlan(reset = false) {
    const today = todayKey()
    date.value = today
    const stat = await db.transaction('rw', db.daily_stats, async () => {
      const saved = await db.daily_stats.get(today) ?? { date: today, completedCount: 0 }
      if (!reset && saved.plan) return saved
      const updated = { ...saved, plan: buildPlan().map(question => question.id) }
      await db.daily_stats.put(updated)
      return updated
    })
    plan.value = stat.plan ?? []
    quiz.todayDate = today
    quiz.answeredToday = stat.answeredIds ?? []
  }

  async function init() {
    targetExamDate.value = (await db.exam_config.get(EXAM_CONFIG_KEY))?.targetExamDate ?? ''
    await refreshPlan()
  }

  async function setTargetExamDate(value: string) {
    await db.exam_config.put({ key: EXAM_CONFIG_KEY, targetExamDate: value })
    targetExamDate.value = value
    await refreshPlan(true)
  }

  const assigned = computed(() => {
    const questions = new Map(quiz.questions.map(question => [question.id, question]))
    return plan.value.flatMap(id => {
      const question = questions.get(id)
      return question ? [question] : []
    })
  })
  const todayQuestionPool = computed(() => {
    const completed = new Set(quiz.answeredToday)
    return assigned.value.filter(question => !completed.has(question.id))
  })
  const dailyTargetCount = computed(() => assigned.value.length)
  const dailyCompletedCount = computed(() => dailyTargetCount.value - todayQuestionPool.value.length)

  return { targetExamDate, date, remainingDays, phase, init, refreshPlan, setTargetExamDate,
    todayQuestionPool, dailyTargetCount, dailyCompletedCount }
})
