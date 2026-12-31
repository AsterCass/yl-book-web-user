<template>
  <div id="top" class="promo-page" :lang="$i18n.locale" @keydown.esc="menuOpen = false">
    <header class="promo-topbar">
      <div class="promo-container promo-bar-inner">
        <a v-if="brand || page.logo" class="promo-brand" :aria-label="brand || $t('promo.back')" href="#top" @click.prevent="jump('top')">
          <img v-if="page.logo" :src="page.logo" alt="" width="50" height="42"/>
          {{ brand }}
        </a>
        <nav id="promo-navigation" :class="{'is-open': menuOpen}">
          <a v-for="name in content.sections" :key="name" :href="'#' + name" @click.prevent="jump(name)">
            {{ $t('promo.nav.' + name) }}
          </a>
        </nav>
        <LanguageMenu @click="menuOpen = false"/>
        <button type="button" class="promo-book-btn promo-nav-book" @click="startVisit">
          <SpaIcon name="calendar_month" size="19px"/>{{ $t('promo.quick_book') }}
        </button>
        <button class="promo-menu" :aria-label="$t('promo.nav.menu')" :aria-expanded="menuOpen"
                aria-controls="promo-navigation" @click="menuOpen = !menuOpen">
          <SpaIcon :name="menuOpen ? 'close' : 'menu'" size="25px"/>
        </button>
      </div>
    </header>

    <main @click="menuOpen = false">
      <section class="promo-container promo-hero" :class="{'without-image': !page.heroImage}">
        <img v-if="page.heroImage" class="promo-illustration" :src="page.heroImage" width="1774" height="887"
             alt="" fetchpriority="high"/>
        <div class="promo-hero-content">
          <div v-if="lv(page.name)" class="promo-eyebrow">{{ lv(page.name) }}</div>
          <h1 v-if="lv(page.headline) || lv(page.highlight)" class="promo-hero-title">
            {{ lv(page.headline) }}<br v-if="lv(page.headline) && lv(page.highlight)"/><em>{{ lv(page.highlight) }}</em>
          </h1>
          <p v-if="lv(page.intro)" class="promo-intro">{{ lv(page.intro) }}</p>
          <div v-if="offerCopy" class="promo-offer">
            <strong><SpaIcon name="local_offer" size="18px"/>{{ offerCopy.title }}</strong>
            <span>{{ offerCopy.description }}</span>
          </div>
          <div class="promo-quick">
            <SpaSelect :model-value="quickStore" @update:model-value="chooseStore" class="promo-select" icon="location_on"
                       :label="$t('promo.location')" :options="locationOptions"/>
            <button type="button" class="promo-book-btn" @click="startVisit">
              {{ $t('promo.quick_book') }} <SpaIcon name="arrow_forward" size="20px"/>
            </button>
          </div>
          <div class="promo-perks">
            <span><SpaIcon name="check_circle"/>{{ $t('promo.browse') }}</span>
            <span v-if="offer || !prepaidBookingEnabled"><SpaIcon name="check_circle"/>{{ $t('promo.pay_here') }}</span>
          </div>
        </div>
      </section>

      <section v-if="serviceGroups.length" id="services" class="promo-container promo-services">
        <div class="promo-section-head">
          <h2 class="promo-h2">{{ $t('promo.explore') }}</h2>
          <button type="button" class="promo-text-button" @click="openMenu()">
            {{ $t('promo.all') }} <SpaIcon name="arrow_forward" size="18px"/>
          </button>
        </div>
        <div class="promo-treatments" :style="{'--groups': serviceGroups.length}">
          <button v-for="group in serviceGroups" :key="group.id" type="button" class="promo-treatment"
                  aria-haspopup="dialog" @click="openMenu(group.id)">
            <span class="promo-art" :class="'art-' + group.id" aria-hidden="true"></span>
            <span>{{ lv(group.shortTitle) }}</span>
          </button>
        </div>
      </section>

      <SpaDialog v-model="catalogOpen" @hide="afterCatalog" aria-labelledby="promo-catalog-heading">
        <div class="promo-catalog">
          <div class="promo-section-head">
            <h2 id="promo-catalog-heading" class="promo-h2">{{ $t('promo.services_title') }}</h2>
            <button @click="catalogOpen = false" type="button" class="promo-close" :aria-label="$t('promo.close')">
              <SpaIcon name="close" size="23px"/>
            </button>
          </div>
          <div class="promo-catalog-list">
            <p>{{ $t('home.services_note') }}</p>
            <details v-for="group in catalogGroups" :key="group.id" :open="!openedGroup || openedGroup === group.id">
              <summary>
                <span class="promo-art" :class="'art-' + group.id" aria-hidden="true"></span>
                {{ lv(group.title) }}
                <SpaIcon name="expand_more" size="22px"/>
              </summary>
              <div v-for="item in group.items" :key="item.key" class="promo-treatment-detail">
                <strong>{{ lv(item.name) }}</strong>
                <div v-if="lv(item.desc)">{{ lv(item.desc) }}</div>
              </div>
            </details>
          </div>
          <button type="button" class="promo-book-btn" @click="visitFromMenu">
            {{ $t('promo.book_btn') }} <SpaIcon name="arrow_forward" size="20px"/>
          </button>
        </div>
      </SpaDialog>

      <section v-if="content.hasStory || content.hasPhotos" id="about" class="promo-container promo-about-section">
        <div class="promo-about" :class="{'one-column': !content.hasPhotos || !content.hasStory}">
          <PromoStoreGallery v-if="content.gallery.length" :key="page.id" :images="content.gallery"/>
          <img v-else-if="content.image" class="promo-photo" :src="content.image"
               :alt="$t('promo.gallery_title')" loading="lazy" decoding="async"/>
          <div v-if="content.hasStory" class="promo-story">
            <div v-if="content.gallery.length" class="promo-eyebrow">{{ $t('promo.gallery_title') }}</div>
            <h2 v-if="content.title" class="promo-h2">{{ content.title }}</h2>
            <strong v-if="content.subtitle">{{ content.subtitle }}</strong>
            <p v-for="(paragraph, i) in moreAbout ? content.paragraphs : content.paragraphs.slice(0, 1)" :key="i">
              {{ paragraph }}
            </p>
            <button v-if="content.paragraphs.length > 1" class="promo-text-button" :aria-expanded="moreAbout"
                    @click="moreAbout = !moreAbout">
              {{ $t(moreAbout ? 'promo.less' : 'promo.more') }}
              <SpaIcon :name="moreAbout ? 'expand_less' : 'expand_more'" size="19px"/>
            </button>
          </div>
        </div>
      </section>

      <WebPromoBooking ref="bookingRef" :offer="offer" :branch-id="quickStore"
                       :checkout-enabled="checkoutEnabled" @location-change="chooseStore"/>

      <section id="locations" class="promo-container promo-block">
        <h2 class="promo-h2">{{ $t('promo.locations_title') }}</h2>
        <div class="promo-location-grid">
          <article v-for="store in storeList" :key="store.id" class="promo-location">
            <h3 v-if="lv(store.name)">{{ lv(store.name) }}</h3>
            <div v-if="store.address" class="promo-address">
              <SpaIcon name="location_on" size="19px"/>
              <a v-if="store.mapUrl" :href="store.mapUrl" target="_blank" rel="noopener">{{ store.address }}
                <SpaIcon name="north_east" size="13px"/></a>
              <span v-else>{{ store.address }}</span>
            </div>
            <div v-if="lv(store.hours)"><SpaIcon name="schedule" size="19px"/>{{ lv(store.hours) }}</div>
            <div v-if="store.phone"><SpaIcon name="phone" size="19px"/><a :href="phoneLink(store)">{{ store.phone }}</a></div>
            <div v-if="lv(store.notes)" class="promo-location-offer">
              <SpaIcon name="local_offer" size="18px"/>{{ lv(store.notes) }}
            </div>
          </article>
        </div>
        <p v-if="lv(page.membershipNote)" class="promo-muted">{{ lv(page.membershipNote) }}</p>
      </section>

      <section v-if="content.testimonials.length" id="reviews" class="promo-block promo-block-alt">
        <div class="promo-container">
          <div class="promo-section-head">
            <h2 class="promo-h2">{{ $t('promo.reviews') }}</h2>
            <div v-if="content.testimonials.length > 1" class="promo-review-nav" :class="{'mobile-only': content.testimonials.length === 2}">
              <button :aria-label="$t('booking.prev')" @click="moveReview(-1)"><SpaIcon name="arrow_back"/></button>
              <button :aria-label="$t('booking.next')" @click="moveReview(1)"><SpaIcon name="arrow_forward"/></button>
            </div>
          </div>
          <div ref="reviews" :key="page.id" class="promo-quotes" :style="{'--count': Math.min(3, content.testimonials.length)}">
            <figure v-for="tm in content.testimonials" :key="tm.id">
              <div v-if="tm.stars" class="promo-stars" :aria-label="tm.stars + '/5'">
                <SpaIcon v-for="n in tm.stars" :key="n" name="star"/>
              </div>
              <blockquote>{{ lv(tm.text) }}</blockquote>
              <figcaption v-if="tm.author">{{ tm.author }}</figcaption>
            </figure>
          </div>
        </div>
      </section>
    </main>

    <footer class="promo-footer">
      <div class="promo-container">
        <div class="promo-footer-top">
          <a v-if="footerBrand || page.logo" class="promo-brand" :aria-label="footerBrand || $t('promo.back')" href="#top" @click.prevent="jump('top')">
            <img v-if="page.logo" :src="page.logo" width="46" height="38" alt=""/>{{ footerBrand }}
          </a>
          <button type="button" class="promo-text-button" @click="jump('top')">
            {{ $t('promo.back') }} <SpaIcon name="arrow_upward" size="17px"/>
          </button>
        </div>
        <div class="promo-footer-links">
          <router-link :to="{name: 'policyTerms'}">{{ $t('policy.terms') }}</router-link>
          <router-link :to="{name: 'policyPrivacy'}">{{ $t('policy.privacy') }}</router-link>
          <router-link :to="{name: 'smsProgram'}">{{ $t('smsProgram.link') }}</router-link>
          <router-link :to="{name: 'doNotSell'}">{{ $t('doNotSell.link') }}</router-link>
        </div>
        <small>© {{ curYear }} {{ footerBrand }} · {{ $t('promo.footer.rights') }}</small>
      </div>
    </footer>
  </div>
</template>

<script setup>
import SpaIcon from '@/ui/components/SpaIcon.vue'
import SpaSelect from '@/ui/components/SpaSelect.vue'
import SpaDialog from '@/ui/components/SpaDialog.vue'
import LanguageMenu from '@/ui/components/LanguageMenu.vue'

import {computed, ref, watch, watchEffect} from "vue";
import {homeChannel} from "@/utils/landing-params.js";
import {storePath} from '@/utils/zyy-paths.js'
import {resolveOffer, offerForStore} from '@/utils/booking-links.js'
import {notifyTopWarning} from '@/utils/notification-tools.js'
import {i18n} from "@/i18n/index.js";
import {onBeforeRouteUpdate, useRoute, useRouter} from "vue-router";
import {prepaidAvailable} from '@/api/portal-booking.js';
import {prepaidBookingEnabled} from '@/constants/booking.js';
import WebPromoBooking from "@/ui/views/booking/WebPromoBooking.vue";
import PromoStoreGallery from "@/ui/components/PromoStoreGallery.vue";
import {TENANT, homeStoreFromQuery, localized, pageSections} from "@/constants/home-content.js";

const route = useRoute()
const router = useRouter()
const storeList = TENANT.stores
const channel = computed(homeChannel)
const quickStore = computed(() => route.params.branch || '')
const branch = computed(() => homeStoreFromQuery(quickStore.value))
const page = computed(() => branch.value ?? TENANT.brand)
const offer = computed(() => resolveOffer(route.query.offer, branch.value))
const offerCopy = computed(() => lv(offer.value?.content))

function chooseStore(id) {
  if (quickStore.value === id) return
  const query = offerForStore(route.query, branch.value, homeStoreFromQuery(id))
  if (query !== route.query) notifyTopWarning(i18n.global.t('booking.offer_ended'))
  router.push({path: storePath(id), query, hash: route.hash})
}

// 普通预约沿用原有预付可用性检查，线下活动独立于渠道和预付开关。
const checkoutEnabled = ref(false)
watch(() => prepaidBookingEnabled && !offer.value && channel.value !== 'google', async (enabled, _, onCleanup) => {
  checkoutEnabled.value = false
  if (!enabled) return
  let stale = false
  onCleanup(() => { stale = true })
  const result = await prepaidAvailable()
  if (!stale) checkoutEnabled.value = result?.data?.data === true
}, {immediate: true})

const content = computed(() => pageSections(page.value, i18n.global.locale.value))
const serviceGroups = computed(() => content.value.serviceGroups)
const brand = computed(() => lv(page.value.heroTitle))
const footerBrand = computed(() => lv(page.value.footerBrand))
watchEffect(() => {
  const storeName = lv(page.value.shortName)
  document.title = [storeName, brand.value, i18n.global.t('promo.booking_title')].filter(Boolean).join(' · ')
})
const locationOptions = computed(() => [
  {value: '', label: i18n.global.t('promo.location')},
  ...storeList.filter(store => lv(store.shortName)).map(store => ({value: store.id, label: lv(store.shortName)})),
])
const curYear = new Date().getFullYear()
const menuOpen = ref(false)
const moreAbout = ref(false)
const reviews = ref(null)
const bookingRef = ref(null)
// 下单过程中暂缓浏览器后退或换店，避免将已提交的订单显示成另一家店。
onBeforeRouteUpdate(() => !bookingRef.value?.submitting)
watch(page, () => { moreAbout.value = false })
const catalogOpen = ref(false)
let bookFromMenu = false
const openedGroup = ref('')
const catalogGroups = computed(() => {
  const groups = serviceGroups.value
  const chosen = groups.find(group => group.id === openedGroup.value)
  return chosen ? [chosen, ...groups.filter(group => group !== chosen)] : groups
})

function lv(field) {
  return localized(field, i18n.global.locale.value)
}

function behavior() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

function jump(id) {
  menuOpen.value = false
  document.getElementById(id)?.scrollIntoView({behavior: behavior()})
}

function moveReview(direction) {
  const el = reviews.value
  const delta = el.firstElementChild.offsetWidth + parseFloat(getComputedStyle(el).columnGap)
  const max = el.scrollWidth - el.clientWidth
  let left = el.scrollLeft + direction * delta
  if (direction === 1 && el.scrollLeft >= max - 1) left = 0
  if (direction === -1 && el.scrollLeft <= 1) left = max
  el.scrollTo({left, behavior: behavior()})
}

function openMenu(groupId = '') {
  openedGroup.value = groupId
  catalogOpen.value = true
}

// 等对话框释放滚动锁后再定位，不根据静态服务名称猜测预约项目。
function visitFromMenu() {
  bookFromMenu = true
  catalogOpen.value = false
}

function afterCatalog() {
  if (bookFromMenu) startVisit()
  bookFromMenu = false
}

function phoneLink(store) {
  return 'tel:+1' + store.phone.replace(/\D/g, '')
}

function startVisit() {
  menuOpen.value = false
  bookingRef.value?.scrollToSelf()
}

</script>

<style lang="scss" src="./promo.scss"></style>
