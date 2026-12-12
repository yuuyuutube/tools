<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { Volume2, Star, CircleHelp, NotebookPen, Check } from 'lucide-vue-next'
import type { Question } from '@/types/question'

const props = defineProps<{
  question: Question
  selected: number | null
  reveal: boolean
  busy: boolean
  isBookmarked: boolean
  isUncertain: boolean
  note: string
}>()

const emit = defineEmits<{
  answer: [index: number]
  next: []
  'toggle-bookmark': []
  'toggle-uncertain': []
  'update-note': [note: string]
}>()

const showNotes = ref(false)
const noteDraft = ref(props.note)
const hasSpeech = typeof window.speechSynthesis !== 'undefined'
const answered = computed(() => props.selected !== null)
function speak() {
  const utterance = new SpeechSynthesisUtterance(props.question.question.replace(/[【】]/g, ''))
  utterance.lang = 'ja-JP'
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
}
onUnmounted(() => window.speechSynthesis?.cancel())
</script>

<template>
  <article class="sheet quiz-paper">
    <div class="toolbar card-tools">
      <span class="subtle">{{ question.subCategory }}</span>
      <div class="tools">
        <button v-if="hasSpeech" class="icon" aria-label="朗讀題目" title="朗讀題目" @click="speak"><Volume2 /></button>
        <button class="icon" aria-label="不確定" title="不確定" :aria-pressed="isUncertain" @click="emit('toggle-uncertain')"><CircleHelp /></button>
        <button class="icon" aria-label="收藏" title="收藏" :aria-pressed="isBookmarked" @click="emit('toggle-bookmark')"><Star /></button>
        <button class="icon" aria-label="筆記" title="筆記" :aria-expanded="showNotes" @click="showNotes = !showNotes"><NotebookPen /></button>
      </div>
    </div>
    <div v-if="showNotes" class="notes">
      <label for="question-note">筆記</label>
      <textarea id="question-note" v-model="noteDraft" rows="3" @input="emit('update-note', noteDraft)" />
    </div>
    <p v-if="question.readingText" class="passage" lang="ja">{{ question.readingText }}</p>
    <h2 class="question" lang="ja">{{ question.question }}</h2>
    <div class="options">
      <button v-for="(option, i) in question.options" :key="i" class="option"
        :class="{ correct: reveal && i === question.answer, incorrect: reveal && i === selected && i !== question.answer, chosen: !reveal && i === selected }"
        :disabled="busy || answered" @click="emit('answer', i)">
        <span class="option-number">{{ i + 1 }}</span><span lang="ja">{{ option }}</span>
        <Check v-if="reveal && i === question.answer" :size="19" aria-label="正確答案" />
      </button>
    </div>
    <section v-if="reveal" class="explanation" aria-label="解析">
      <strong>{{ selected === question.answer ? '答對了' : '正確答案是第 ' + (question.answer + 1) + ' 項' }}</strong>
      <p>{{ question.explanation.translation }}</p>
      <p>{{ question.explanation.detail }}</p>
      <p class="key-point">{{ question.explanation.keyPoint }}</p>
    </section>
    <button v-if="answered" class="primary next" :disabled="busy" @click="emit('next')"><slot>下一題</slot></button>
  </article>
</template>
