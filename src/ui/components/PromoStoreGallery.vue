<template>
  <div class="store-photos" :aria-label="$t('promo.gallery_title')" role="group">
    <div ref="strip" class="photo-strip" :class="{single: images.length === 1}"
         @pointerdown="startDrag" @pointermove="drag" @pointerup="endDrag" @pointercancel="endDrag">
      <div ref="track" class="photo-track">
        <template v-for="copy in (images.length > 1 ? 2 : 1)" :key="copy">
          <button v-for="(src, index) in images" :key="index" type="button"
                  :aria-hidden="copy === 2 || undefined" :tabindex="copy === 2 ? -1 : 0"
                  :aria-label="photoLabel(index)" aria-haspopup="dialog"
                  @focus="revealFocus($event, index)" @click="openPhoto(index, $event)">
            <img :src="src" alt="" fetchpriority="low" decoding="async" draggable="false"/>
            <span class="expand-photo"><SpaIcon name="expand" size="17px"/></span>
          </button>
        </template>
      </div>
    </div>
  </div>

  <SpaDialog v-model="open" :aria-label="$t('promo.gallery_title')" class="photo-dialog"
             @keydown.left.prevent="move(-1)" @keydown.right.prevent="move(1)">
    <div class="photo-viewer">
      <img :src="images[current]" :alt="photoLabel(current)" @touchstart.passive="startSwipe" @touchend.passive="endSwipe"/>
      <div class="photo-toolbar">
        <button type="button" autofocus :aria-label="$t('promo.close')" @click="open = false">
          <SpaIcon name="close" size="21px"/>
        </button>
        <span aria-live="polite">{{ current + 1 }} / {{ images.length }}</span>
        <button type="button" :aria-label="$t('booking.prev')" @click="move(-1)">
          <SpaIcon name="arrow_back" size="20px"/>
        </button>
        <button type="button" :aria-label="$t('booking.next')" @click="move(1)">
          <SpaIcon name="arrow_forward" size="20px"/>
        </button>
      </div>
    </div>
  </SpaDialog>
</template>

<script setup>
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import SpaDialog from './SpaDialog.vue'
import SpaIcon from './SpaIcon.vue'

const props = defineProps({
  images: {type: Array, required: true},
  speed: {type: Number, default: 36},
})
const {t} = useI18n()
const open = ref(false)
const current = ref(0)
let touch

// 浏览器合成层负责匀速平移。只在尺寸或图片组变化时测量一轮的宽度。
const strip = ref(null)
const track = ref(null)
const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
let observer
let animation
let duration = 0
let pointer = null
let dragged = false

function startLoop() {
  const count = props.images.length
  const progress = animation?.effect.getComputedTiming().progress || 0
  animation?.cancel()
  animation = null
  if (motion.matches || count < 2) return

  const cells = track.value.children
  const width = cells[count].getBoundingClientRect().left - cells[0].getBoundingClientRect().left
  if (!width) return
  duration = width * 1000 / props.speed
  animation = track.value.animate([
    {transform: 'translate3d(0, 0, 0)'},
    {transform: `translate3d(-${width}px, 0, 0)`},
  ], {duration, iterations: Infinity, easing: 'linear'})
  animation.currentTime = progress * duration
}

onMounted(() => {
  observer = new ResizeObserver(startLoop)
  observer.observe(strip.value)
  motion.addEventListener('change', startLoop)
})
watch(() => props.images, startLoop, {flush: 'post'})
onBeforeUnmount(() => {
  observer?.disconnect()
  animation?.cancel()
  motion.removeEventListener('change', startLoop)
})

function startDrag(event) {
  dragged = false
  if (!animation || !event.isPrimary || event.button !== 0) return
  pointer = {id: event.pointerId, x: event.clientX}
  const target = event.target.closest('button') || strip.value
  target.setPointerCapture(event.pointerId)
}

function drag(event) {
  if (!animation || pointer?.id !== event.pointerId) return
  const dx = event.clientX - pointer.x
  if (!dragged && Math.abs(dx) < 6) return
  dragged = true
  pointer.x = event.clientX
  // 拖动时调整播放位置，自动滚动始终继续。
  const time = animation.currentTime - dx * 1000 / props.speed
  animation.currentTime = ((time % duration) + duration) % duration
}

function endDrag(event) {
  if (pointer?.id === event.pointerId) pointer = null
}

function revealFocus(event, index) {
  if (animation && event.target.matches(':focus-visible')) {
    animation.currentTime = duration * index / props.images.length
  }
}

function photoLabel(index) {
  return t('promo.gallery_title') + ' ' + (index + 1) + ' / ' + props.images.length
}
function openPhoto(index, event) {
  if (dragged && event.detail) return
  current.value = index
  open.value = true
}
function move(direction) {
  const count = props.images.length
  current.value = (current.value + direction + count) % count
}
function startSwipe(event) {
  touch = event.touches.length === 1 ? event.touches[0] : null
}
function endSwipe(event) {
  if (!touch) return
  const end = event.changedTouches[0]
  const dx = end.clientX - touch.clientX
  if (Math.abs(dx) > Math.max(45, Math.abs(end.clientY - touch.clientY))) move(dx < 0 ? 1 : -1)
  touch = null
}
</script>

<style scoped lang="scss">
.store-photos {
  position: relative;
  min-width: 0;
}
.photo-strip {
  width: 100%;
  aspect-ratio: 1.95;
  overflow: clip;
  touch-action: pan-y pinch-zoom;
  border-radius: clamp(12px, 1.3vw, 18px);
  &.single .photo-track { grid-auto-columns: 100%; }
}
.photo-track {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 64%;
  grid-template-rows: minmax(0, 1fr);
  gap: clamp(8px, 1vw, 14px);
  height: 100%;
  border-radius: inherit;
  user-select: none;
  button {
    position: relative;
    overflow: hidden;
    border: 0;
    border-radius: inherit;
    background: #f8efeb;
    padding: 0;
    cursor: zoom-in;
    &:focus-visible { outline-offset: -4px; }
  }
  img { display: block; width: 100%; height: 100%; object-fit: cover; }
}
.expand-photo {
  display: grid;
  place-items: center;
  position: absolute;
  left: 12px;
  bottom: 12px;
  color: white;
  background: #25131291;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  pointer-events: none;
}
@media (hover: hover) {
  .expand-photo { opacity: 0; }
  button:hover .expand-photo, button:focus-visible .expand-photo { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .photo-strip { overflow-x: auto; touch-action: auto; }
  .photo-track button[aria-hidden] { display: none; }
}
.photo-dialog { max-width: 94vw; }
.photo-viewer {
  background: #fff;
  color: #352828;
  width: min(94vw, 880px);
  img {
    width: 100%;
    display: block;
    height: min(76vw, 68dvh);
    object-fit: contain;
    background: #211b1a;
  }
}
.photo-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  font-variant-numeric: tabular-nums;
  span { margin-right: auto; }
  button {
    display: grid;
    place-items: center;
    width: 42px;
    height: 42px;
    border: 1px solid #ecdfdd;
    border-radius: 50%;
    background: #fff;
    &:hover { color: #cc2e2d; background: #fff7f6; }
  }
}
</style>
