<template>
  <svg class="spa-icon" viewBox="0 0 24 24" :style="{fontSize: size}" aria-hidden="true"
       stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"
       :fill="name === 'star' ? 'currentColor' : 'none'">
    <path :d="paths[name]"/>
  </svg>
</template>
<script>
const circle = 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z'
const calendar = 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18'
const paths = {
  language: circle + 'M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  expand_more: 'M6 9l6 6 6-6',
  expand_less: 'M6 15l6-6 6 6',
  arrow_forward: 'M4 12h16m-7-7 7 7-7 7',
  arrow_back: 'M20 12H4m7-7-7 7 7 7',
  arrow_downward: 'M12 4v16m-7-7 7 7 7-7',
  arrow_upward: 'M12 20V4m-7 7 7-7 7 7',
  north_east: 'M5 19 19 5M6 5h13v13',
  menu: 'M3 5h18M3 12h18M3 19h18',
  close: 'M5 5l14 14M5 19 19 5',
  calendar_month: calendar + 'M7 14h.1m4.9 0h.1m4.9 0h.1M7 17h.1m4.9 0h.1',
  event_available: calendar + 'M9 15l2 2 4-4',
  calendar_cancel: calendar + 'M10 13l4 5m0-5-4 5',
  schedule: circle + 'M12 6v6l4 2',
  location_on: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  locate: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
  local_offer: 'M2 3h10l10 10-9 9L2 11ZM8 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z',
  phone: 'M4 3h5l1 5-3 2q2 5 7 7l2-3 5 1v5c-1 4-19-2-19-15q0-2 2-2Z',
  check: 'M4 12l5 5L20 6',
  check_circle: circle + 'M7 12l3 3 7-7',
  add_circle_outline: circle + 'M7 12h10m-5-5v10',
  circle, info: circle + 'M12 11v6m0-10v.2',
  error: circle + 'M8 8l8 8m-8 0 8-8',
  warning: 'M12 2 1 21h22ZM12 9v5m0 3v.1',
  refresh: 'M21 10a9 9 0 1 0 0 5M21 4v6h-6',
  star: 'M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM15 15l6 6',
  person_outline: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 6 0 0 1 16 0v2Z',
  people_outline: 'M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM2 20v-2a6.5 5 0 0 1 13 0v2ZM16 4a3 3 0 0 1 0 6m2 4q4 1 4 6h-4',
  shield: 'M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM8 12l3 3 5-6',
  theme: circle + 'M12 2v20m3-18v16m3-14v12',
  store: 'M4 11v10h16V11M2 10 5 3h14l3 7q-2 4-5 0-2 4-5 0-2 4-5 0-2 4-5 0ZM9 21v-6h6v6',
  spa: 'M12 21Q2 20 2 10q10 0 10 11ZM12 21q0-11 10-11 0 10-10 11ZM7 11q1-6 5-9 4 3 5 9',
  list: 'M10 6h11M10 12h11M10 18h11M2 5l2 2 3-3M2 11l2 2 3-3M2 17l2 2 3-3',
}
</script>
<script setup>
defineProps({name: String, size: String})
</script>
<style scoped>
.spa-icon { display: inline-block; width: 1em; height: 1em; flex: none; vertical-align: middle; }
</style>
