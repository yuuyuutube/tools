import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import db, { createDefaultProgress, type UserProgress } from '@/db/db'
import type { Question, QuestionCategory } from '@/types/question'
import { todayKey } from '@/utils/date'
import { isDueForReview, riskLevel, type RiskLevel } from '@/utils/srs'

export interface WrongQuestionEntry {
  question: Question
  progress: UserProgress
  risk: RiskLevel
}

export const useQuizStore = defineStore('quiz', () => {
  const questions = ref<Question[]>([])
  const progressMap = ref<Record<string, UserProgress>>({})
  const todayDate = ref('')
  const todayCompletedCount = ref(0)
  const initialized = ref(false)
  const answeredToday = ref<string[]>([])

  async function init() {
    if (initialized.value) return

    try {
      const response = await fetch(`${import.meta.env.BASE_URL}data/n1-questions.json`)
      if (!response.ok) throw new Error('題庫下載失敗')
      const seedQuestions: Question[] = await response.json()
      if (!Array.isArray(seedQuestions) || !seedQuestions.length) throw new Error('題庫格式有誤')
      await db.questions.bulkPut(seedQuestions)
      questions.value = seedQuestions
    } catch (error) {
      questions.value = await db.questions.toArray()
      if (!questions.value.length) throw error
    }

    const progressRows = await db.user_progress.toArray()
    const map: Record<string, UserProgress> = {}
    for (const row of progressRows) map[row.questionId] = row
    for (const q of questions.value) {
      if (!map[q.id]) map[q.id] = createDefaultProgress(q.id)
    }
    progressMap.value = map

    const today = todayKey()
    const stat = await db.daily_stats.get(today)
    todayDate.value = today
    todayCompletedCount.value = stat?.completedCount ?? 0

    answeredToday.value = stat?.answeredIds ?? []
    initialized.value = true
  }

  function getProgress(questionId: string): UserProgress {
    return progressMap.value[questionId] ?? createDefaultProgress(questionId)
  }

  const totalCount = computed(() => questions.value.length)

  const masteredCount = computed(
    () => questions.value.filter((q) => getProgress(q.id).correctStreak >= 2).length,
  )

  const masteryRate = computed(() =>
    totalCount.value === 0 ? 0 : Math.round((masteredCount.value / totalCount.value) * 1000) / 10,
  )

  function masteryRateOf(category: QuestionCategory): number {
    const inCategory = questions.value.filter((q) => q.category === category)
    if (inCategory.length === 0) return 0
    const mastered = inCategory.filter((q) => getProgress(q.id).correctStreak >= 2).length
    return Math.round((mastered / inCategory.length) * 1000) / 10
  }

  const masteryByCategory = computed(() => ({
    vocabulary: masteryRateOf('vocabulary'),
    grammar: masteryRateOf('grammar'),
    reading: masteryRateOf('reading'),
  }))

  const unmasteredQuestions = computed(() =>
    questions.value.filter((q) => getProgress(q.id).correctStreak < 2),
  )

  const newQuestions = computed(() =>
    questions.value.filter((q) => !getProgress(q.id).lastAnsweredAt),
  )

  const dueReviewQuestions = computed(() =>
    questions.value.filter((q) => {
      const p = getProgress(q.id)
      return p.lastAnsweredAt !== '' && isDueForReview(p)
    }),
  )

  /** 錯題清單：wrongCount > 0 且尚未達到 correctStreak >= 2 的消除門檻 */
  const wrongQuestions = computed<WrongQuestionEntry[]>(() =>
    questions.value
      .filter((q) => {
        const p = getProgress(q.id)
        return p.wrongCount > 0 && p.correctStreak < 2
      })
      .map((q) => {
        const progress = getProgress(q.id)
        return { question: q, progress, risk: riskLevel(progress.wrongCount) }
      })
      .sort((a, b) => b.progress.wrongCount - a.progress.wrongCount),
  )

  const highRiskWrongQuestions = computed(() =>
    wrongQuestions.value.filter((w) => w.risk === 'red'),
  )

  const bookmarkedQuestions = computed(() =>
    questions.value.filter((q) => getProgress(q.id).isBookmarked),
  )

  const uncertainQuestions = computed(() =>
    questions.value.filter((q) => getProgress(q.id).isUncertain),
  )

  const notedQuestions = computed(() =>
    questions.value.filter((q) => !!getProgress(q.id).userNotes?.trim()),
  )

  async function changeProgress(questionId: string, update: (current: UserProgress) => UserProgress) {
    await db.transaction('rw', db.user_progress, async () => {
      const current = await db.user_progress.get(questionId) ?? createDefaultProgress(questionId)
      const updated = update(current)
      await db.user_progress.put(updated)
      return updated
    }).then(updated => { progressMap.value[questionId] = updated })
  }

  async function answerQuestion(questionId: string, isCorrect: boolean) {
    const now = new Date()
    const date = todayKey(now)
    const { updated, stat } = await db.transaction('rw', db.user_progress, db.daily_stats, async () => {
      const current = await db.user_progress.get(questionId) ?? createDefaultProgress(questionId)
      const updated = {
        ...current,
        wrongCount: current.wrongCount + (isCorrect ? 0 : 1),
        correctStreak: isCorrect ? current.correctStreak + 1 : 0,
        lastAnsweredAt: now.toISOString(),
      }
      const previous = await db.daily_stats.get(date) ?? { date, completedCount: 0 }
      const answeredIds = [...new Set([...(previous.answeredIds ?? []), questionId])]
      const stat = { ...previous, completedCount: previous.completedCount + 1, answeredIds }
      await db.user_progress.put(updated)
      await db.daily_stats.put(stat)
      return { updated, stat }
    })
    progressMap.value[questionId] = updated
    todayDate.value = date
    todayCompletedCount.value = stat.completedCount
    answeredToday.value = stat.answeredIds
  }

  function toggleBookmark(id: string) {
    return changeProgress(id, current => ({ ...current, isBookmarked: !current.isBookmarked }))
  }

  function toggleUncertain(id: string) {
    return changeProgress(id, current => ({ ...current, isUncertain: !current.isUncertain }))
  }

  function setNote(id: string, note: string) {
    return changeProgress(id, current => ({ ...current, userNotes: note }))
  }

  return {
    questions,
    progressMap,
    todayDate,
    answeredToday,
    todayCompletedCount,
    initialized,
    init,
    getProgress,
    answerQuestion,
    toggleBookmark,
    toggleUncertain,
    setNote,
    totalCount,
    masteredCount,
    masteryRate,
    masteryByCategory,
    unmasteredQuestions,
    newQuestions,
    dueReviewQuestions,
    wrongQuestions,
    highRiskWrongQuestions,
    bookmarkedQuestions,
    uncertainQuestions,
    notedQuestions,
  }
})
