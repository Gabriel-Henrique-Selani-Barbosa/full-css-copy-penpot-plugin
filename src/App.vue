<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { createT, resolveLocale } from './locales'

interface ShapeData {
  name: string
  type: string
  css: string
}

const currentData = ref<ShapeData[]>([])
const copiedIndex = ref<number | null>(null)
const copiedAll = ref(false)
const copyError = ref('')

const locale = ref(resolveLocale(navigator.language || (navigator.languages && navigator.languages[0])))
const t = computed(() => createT(locale.value))

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

function highlightCss(css: string): string {
  return css
    .split('\n')
    .map((line) => {
      if (line.trim().startsWith('/*'))
        return `<span class="comment">${escHtml(line)}</span>`
      const m = line.match(/^(\s*)([\w-]+)(\s*:\s*)(.+?)(;?\s*)$/)
      if (m) {
        return (
          escHtml(m[1]!) +
          `<span class="prop">${escHtml(m[2]!)}</span>` +
          escHtml(m[3]!) +
          `<span class="value">${escHtml(m[4]!)}</span>` +
          `<span class="semi">${escHtml(m[5]!)}</span>`
        )
      }
      return escHtml(line)
    })
    .join('\n')
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {}
  try {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0;'
    document.body.appendChild(ta)
    ta.focus()
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}

async function doCopy(text: string, target: 'all' | number) {
  const ok = await copyToClipboard(text)
  if (ok) {
    flashCopied(target)
  } else {
    copyError.value = t.value('copyError')
  }
}

function copyOne(index: number) {
  const item = currentData.value[index]
  if (item) doCopy(item.css, index)
}

function copyAll() {
  const all = currentData.value
    .map((d) => `/* ${d.name} (${d.type}) */\n${d.css}`)
    .join('\n\n')
  doCopy(all, 'all')
}

function flashCopied(target: 'all' | number) {
  if (target === 'all') {
    copiedAll.value = true
    setTimeout(() => (copiedAll.value = false), 2000)
  } else {
    copiedIndex.value = target
    setTimeout(() => (copiedIndex.value = null), 2000)
  }
}

function onMessage(e: MessageEvent) {
  const msg = e.data
  if (!msg) return

  if (msg.type === 'clear') {
    currentData.value = []
  } else if (msg.type === 'update') {
    currentData.value = msg.payload || []
    copyError.value = ''
  }
}

onMounted(() => window.addEventListener('message', onMessage))
onUnmounted(() => window.removeEventListener('message', onMessage))
</script>

<template>
  <div class="plugin-wrap">
    <div class="header">
      <div class="logo">
        <div class="logo-icon">⧉</div>
        <div class="logo-name">Full <span>CSS</span> Copy</div>
      </div>
      <div class="badge">v1.0</div>
    </div>

    <div v-if="currentData.length === 0" class="empty">
      <div class="empty-icon">⬡</div>
      <p>{{ t('empty') }}</p>
    </div>

    <div v-else class="cards">
      <div v-for="(item, i) in currentData" :key="i" class="card">
        <div class="card-header">
          <div class="card-meta">
            <span class="type-tag">{{ item.type }}</span>
            <span class="card-name" :title="item.name">{{ item.name }}</span>
          </div>
          <button
            class="copy-btn"
            :class="{ copied: copiedIndex === i }"
            @click="copyOne(i)"
          >
            <svg
              v-if="copiedIndex !== i"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
            >
              <rect x="5" y="5" width="9" height="9" rx="1.5" />
              <path
                d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"
              />
            </svg>
            <svg
              v-else
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            >
              <polyline points="2 8 6 12 14 4" />
            </svg>
            {{ copiedIndex === i ? t('copied') : t('copy') }}
          </button>
        </div>
        <div class="code-block">
          <template v-if="item.css">
            <span v-html="highlightCss(item.css)"></span>
          </template>
          <span v-else class="comment">/* {{ t('noProps') }} */</span>
        </div>
      </div>
    </div>

    <div v-if="currentData.length > 0" class="footer">
      <span class="footer-info">
        {{
          copyError ||
          (currentData.length === 1
            ? t('selectedOne')
            : t('selectedMany', { count: currentData.length }))
        }}
      </span>
      <button
        class="copy-all-btn"
        :class="{ copied: copiedAll }"
        @click="copyAll"
      >
        <svg
          v-if="!copiedAll"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
        >
          <rect x="5" y="5" width="9" height="9" rx="1.5" />
          <path
            d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5"
          />
        </svg>
        <svg
          v-else
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
        >
          <polyline points="2 8 6 12 14 4" />
        </svg>
        {{ copiedAll ? t('copied') : t('copyAll') }}
      </button>
    </div>
  </div>
</template>

<style scoped>
.plugin-wrap {
  display: flex;
  flex-direction: column;
  height: 100vh;
  padding: 16px;
  gap: 12px;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  display: flex;
  align-items: center;
  gap: 8px;
}

.logo-icon {
  width: 28px;
  height: 28px;
  background: linear-gradient(135deg, var(--accent) 0%, #b06cff 100%);
  border-radius: 7px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
}

.logo-name {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.04em;
}
.logo-name span {
  color: var(--accent);
}

.badge {
  font-family: 'JetBrains Mono', monospace;
  font-size: 10px;
  padding: 2px 7px;
  border-radius: 99px;
  background: var(--tag-bg);
  color: var(--tag-text);
  letter-spacing: 0.06em;
}

.empty {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: var(--muted);
  text-align: center;
  padding: 24px;
}
.empty-icon {
  font-size: 32px;
  opacity: 0.5;
}
.empty p {
  font-size: 12px;
  line-height: 1.6;
  max-width: 180px;
}

.cards {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 10px;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
}

.card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  overflow: hidden;
  transition: border-color 0.2s;
}
.card:hover {
  border-color: var(--accent);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: var(--surface2);
  border-bottom: 1px solid var(--border);
  gap: 8px;
}

.card-meta {
  display: flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
}

.type-tag {
  font-family: 'JetBrains Mono', monospace;
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 4px;
  background: var(--tag-bg);
  color: var(--tag-text);
  flex-shrink: 0;
}

.card-name {
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.copy-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: transparent;
  color: var(--text);
  font-family: 'Syne', sans-serif;
  font-size: 11px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.copy-btn:hover {
  background: var(--accent-glow);
  border-color: var(--accent);
  color: var(--accent);
}
.copy-btn.copied {
  background: rgba(61, 219, 160, 0.12);
  border-color: var(--green);
  color: var(--green);
}
.copy-btn svg {
  width: 12px;
  height: 12px;
  flex-shrink: 0;
}

.code-block {
  padding: 10px 12px;
  font-family: 'JetBrains Mono', monospace;
  font-size: 11px;
  line-height: 1.7;
  color: #c8c8e0;
  white-space: pre;
  overflow-x: auto;
  scrollbar-width: thin;
  scrollbar-color: var(--border) transparent;
  max-height: 180px;
  overflow-y: auto;
}

.code-block :deep(.prop) {
  color: #a09bff;
}
.code-block :deep(.value) {
  color: #3ddba0;
}
.code-block :deep(.semi) {
  color: #555570;
}
.code-block :deep(.comment) {
  color: #44445a;
  font-style: italic;
}

.footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-top: 6px;
  border-top: 1px solid var(--border);
}
.footer-info {
  font-size: 10px;
  color: var(--muted);
}

.copy-all-btn {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 7px;
  border: none;
  background: var(--accent);
  color: #fff;
  font-family: 'Syne', sans-serif;
  font-size: 11px;
  font-weight: 700;
  cursor: pointer;
  transition: opacity 0.15s, transform 0.1s;
}
.copy-all-btn:hover {
  opacity: 0.85;
}
.copy-all-btn:active {
  transform: scale(0.97);
}
.copy-all-btn.copied {
  background: var(--green);
  color: #0f1a14;
}
</style>
