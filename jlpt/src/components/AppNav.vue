<script setup lang="ts">
import { Home, BookOpenCheck, Bookmark } from 'lucide-vue-next'
</script>

<template>
  <nav class="dock" aria-label="主選單">
    <RouterLink to="/" class="icon" aria-label="首頁" title="首頁"><Home /></RouterLink>
    <RouterLink :to="{ path: '/quiz', query: { mode: 'micro' } }" class="icon" aria-label="快刷" title="快刷"><BookOpenCheck /></RouterLink>
    <RouterLink to="/bookmarks" class="icon" aria-label="複習本" title="複習本"><Bookmark /></RouterLink>
  </nav>
</template>
