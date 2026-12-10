<script setup lang="ts">
import { onMounted, ref, useId, watch } from 'vue'

const props = withDefaults(defineProps<{
  open: boolean
  type?: 'card' | 'sheet'
  heading: string
  body?: string
  dismissible?: boolean
}>(), {
  type: 'card',
  body: '',
  dismissible: true,
})

const emit = defineEmits<{
  'update:open': [value: boolean]
  close: []
}>()

const element = ref<HTMLDialogElement | null>(null)
const headingId = useId()
const bodyId = useId()

function syncOpen() {
  const dialog = element.value
  if (!dialog) return
  if (props.open && !dialog.open) dialog.showModal()
  if (!props.open && dialog.open) dialog.close()
}

function requestClose() {
  if (!props.dismissible) return
  emit('update:open', false)
  emit('close')
}

onMounted(syncOpen)
watch(() => props.open, syncOpen, { flush: 'post' })
</script>

<template>
  <dialog
    ref="element"
    class="dialog"
    :class="`dialog--${type}`"
    :aria-labelledby="headingId"
    :aria-describedby="body ? bodyId : undefined"
    @cancel.prevent="requestClose"
  >
    <button
      v-if="dismissible"
      type="button"
      class="dialog-close"
      aria-label="关闭对话框"
      @click="requestClose"
    >
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="1.8" />
      </svg>
    </button>
    <h2 :id="headingId" class="dialog-title">{{ heading }}</h2>
    <p v-if="body" :id="bodyId" class="dialog-description">{{ body }}</p>
    <div v-if="$slots.default" class="dialog-body"><slot /></div>
    <footer v-if="$slots.actions" class="dialog-actions"><slot name="actions" /></footer>
  </dialog>
</template>

<style src="./Dialog.css"></style>
