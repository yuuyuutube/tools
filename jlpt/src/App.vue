<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useQuizStore } from '@/stores/useQuizStore'
import { useSchedulerStore } from '@/stores/useSchedulerStore'
import AppNav from '@/components/AppNav.vue'
import { todayKey } from '@/utils/date'

const quiz = useQuizStore()
const scheduler = useSchedulerStore()
const state = ref<'loading' | 'ready' | 'error'>('loading')

async function load() {
  state.value = 'loading'
  try {
    await quiz.init()
    await scheduler.init()
    state.value = 'ready'
  } catch {
    state.value = 'error'
  }
}

function checkDay() {
  if (state.value === 'ready' && scheduler.date !== todayKey()) {
    void scheduler.refreshPlan().catch(() => { state.value = 'error' })
  }
}

let dayCheck: ReturnType<typeof setInterval>
onMounted(() => {
  void load()
  window.addEventListener('focus', checkDay)
  dayCheck = setInterval(checkDay, 60000)
})
onUnmounted(() => {
  window.removeEventListener('focus', checkDay)
  clearInterval(dayCheck)
})
</script>

<template>
  <RouterView v-if="state === 'ready'" v-slot="{ Component, route }">
    <component :is="Component" :key="route.path === '/quiz' ? route.fullPath : route.path" />
  </RouterView>
  <main v-else class="page centered">
    <div v-if="state === 'loading'" class="loading" role="status" aria-label="正在載入題庫"><i/><i/><i/></div>
    <section v-else class="sheet empty" role="alert">
      <p>題庫或進度暫時無法載入。</p>
      <button class="primary" @click="load">重試</button>
    </section>
  </main>
  <AppNav v-if="state === 'ready' && $route.path !== '/quiz'" />
</template>
