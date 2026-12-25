<template>

  <!-- 推广页（/promo）：版式/配色/图片参照 buildhealth 官网（Inter 字体、#cc2e2d 主色、白底分区、灰色页脚），
       数据（门店/服务/评价）全部来自 constants/home-content.js 配置 -->
  <div class="promo-page column relative-position">

    <!-- 顶部悬浮：语言切换 + 账户入口（压在 Hero 图上）。
         预约按钮已改为滚到页内预约区，故这里保留进「我的预约」/ 登录的入口 -->
    <div class="promo-topbar full-width row items-center q-px-md">
      <q-btn no-caps unelevated class="component-none-btn-grow q-mx-xs" @click="switchLanguage()">
        <q-icon name="fa-solid fa-language" size="1.6rem"/>
      </q-btn>
      <q-space/>
    </div>

    <!-- Hero：整幅实景 + 站点图标 + 品牌名（i18n） + 预约按钮（参照其样式但更醒目）。
         带 ?store= 且该店配了 hero 时换成该店的底图（行内样式压过样式表里的默认图） -->
    <div class="promo-hero column items-center justify-center text-center q-px-md"
         :style="storeHero ? { backgroundImage: `url('${storeHero}')` } : null">
      <div class="row items-center justify-center no-wrap">
        <img src="/favicon.svg" alt="" class="promo-hero-icon q-mr-md"/>
        <!-- 首页大标题单独用一个键：main_login_title 还挂在页签标题、取消预约页、
             不出售页与页脚上，那些地方仍用全称，这里只改 Hero 这一处的文案 -->
        <h1 class="promo-hero-title">{{ storeHeroTitle || $t('promo.hero_title') }}</h1>
      </div>
      <!-- 标题与这行小字：带 ?store= 且该店配了 heroTitle / heroTagline 时换成该店的 -->
      <div class="promo-hero-tagline q-mt-sm">{{ storeHeroTagline || $t('promo.tagline') }}</div>
      <!-- VIP 专属优惠横幅（红 + 金，白底保证压图可读）。Google 落地页不参与本站活动，横幅与说明都不展示 -->
      <template v-if="showOffer">
        <div class="promo-vip-banner q-mt-md">
          <span class="promo-vip-pre">{{ $t('promo.vip_offer_pre') }}</span>
          <span class="promo-vip-off">&nbsp;{{ $t('promo.vip_offer_off') }}</span>
        </div>
        <!-- 半价的适用条件（限周一、周二、周四 / 限首单 / 一单只折一个项目）合成一段写在横幅正下方，
             免得客户按「全单半价、任意一天」的预期下单，到店才发现对不上 -->
        <div class="promo-vip-note q-mt-sm">
          {{ $t(prepaidBookingEnabled ? 'promo.vip_offer_note' : 'promo.in_store_offer_note') }}
        </div>
      </template>
      <button class="promo-book-btn promo-book-btn-hero q-mt-lg" @click="goBook">
        {{ $t('promo.book_btn') }}
      </button>
    </div>

    <!-- About Us：带 ?store= 且该店配了 about 时换成该店的图和正文，否则是默认内容；标题不变。
         门店图在桌面端（两栏并排）与右侧文字等高：高度跟文字走，宽度占满左栏，比例对不上时居中裁掉两侧；
         手机上上下排，按原始比例显示 -->
    <div class="promo-block promo-block-alt">
      <div class="promo-container row" :class="storeAbout ? 'promo-about-store' : 'items-center'">
        <div class="col-12 col-md-5 q-pa-md" :class="{ 'promo-about-store-media': storeAbout }">
          <img v-if="storeAbout" :src="storeAbout.image" alt="" class="promo-photo promo-about-store-img"/>
          <q-img v-else src="/img/promo/promo-about.jpg" :ratio="1" fit="cover" class="promo-photo"/>
        </div>
        <div class="col-12 col-md-7 q-pa-md">
          <h2 class="promo-h2">{{ $t('promo.about_title') }}</h2>
          <template v-if="storeAbout">
            <p v-if="storeAbout.subtitle" class="promo-about-subtitle">{{ lv(storeAbout.subtitle) }}</p>
            <p v-for="(p, i) in storeAbout.paragraphs" :key="i" class="promo-paragraph">{{ lv(p) }}</p>
          </template>
          <template v-else>
            <p class="promo-paragraph">{{ $t('promo.about.p1') }}</p>
            <p class="promo-paragraph">{{ $t('promo.about.p2') }}</p>
            <p class="promo-paragraph">{{ $t('promo.about.p3') }}</p>
          </template>
        </div>
      </div>
    </div>

    <!-- 门店实景：只在带 ?store= 且该店配了 gallery 时出现；单独一块深色底，与上下两块区分开。
         图片条只占内容区宽度（与上下模块对齐），放得下就居中静止，放不下就在内容区里自动循环滚动 -->
    <div v-if="storeGallery.length" class="promo-block promo-gallery-block">
      <div class="promo-container">
        <h2 class="promo-h2 text-center">{{ $t('promo.gallery_title') }}</h2>
        <promo-store-gallery :images="storeGallery"/>
      </div>
    </div>

    <!-- Our Locations（配置驱动，多门店自动扩展） -->
    <div class="promo-block">
      <div class="promo-container">
        <h2 class="promo-h2 text-center">{{ $t('promo.locations_title') }}</h2>
        <div class="row justify-center">
          <!-- 每行张数随门店数变：两家以内一行两张，三家起桌面一行三张、平板两张（固定 col-md-6 时第三家孤零零掉到下一行） -->
          <div v-for="store in storeList" :key="store.id" :class="storeCardCol" class="col-12 q-pa-md">
            <div class="promo-store-card column full-height">
              <q-img src="/img/promo/promo-store.webp" :ratio="16/9" fit="cover"/>
              <div class="q-pa-lg column col">
                <div class="promo-store-name q-mb-sm">{{ lv(store.name) }}</div>
                <div class="row items-start q-my-xs">
                  <q-icon name="fa-solid fa-location-dot" size=".95rem" class="q-mr-sm q-mt-xs promo-accent"/>
                  <!-- 配置了 mapUrl 才有点击交互（新标签页打开谷歌商家页），未配置为纯文本 -->
                  <div class="col" :class="store.mapUrl ? 'promo-map-link' : ''"
                       @click="store.mapUrl && openLink(store.mapUrl)">
                    {{ store.address }}
                    <q-icon v-if="store.mapUrl" name="fa-solid fa-arrow-up-right-from-square"
                            size=".7rem" class="q-ml-xs"/>
                  </div>
                </div>
                <div class="row items-center q-my-xs">
                  <q-icon name="fa-solid fa-phone" size=".95rem" class="q-mr-sm promo-accent"/>
                  <div>{{ store.phone }}</div>
                </div>
                <div class="row items-center q-my-xs">
                  <q-icon name="fa-regular fa-clock" size=".95rem" class="q-mr-sm promo-accent"/>
                  <div>{{ lv(store.hours) }}</div>
                </div>
                <div v-if="store.notes" class="row items-start q-my-xs">
                  <q-icon name="fa-solid fa-ticket" size=".95rem" class="q-mr-sm q-mt-xs promo-accent"/>
                  <div class="col">{{ lv(store.notes) }}</div>
                </div>
                <q-space/>
                <!-- 门店卡片的预约按钮：除滚动外，还会按该店电话自动选中预约区里的同一家店 -->
                <button class="promo-book-btn promo-book-btn-block q-mt-md" @click="goBookStore(store)">
                  {{ $t('promo.book_btn') }}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Services（配置驱动，仅展示服务全集，不含价格/时长） -->
    <div class="promo-block promo-block-alt">
      <div class="promo-container">
        <h2 class="promo-h2 text-center">{{ $t('promo.services_title') }}</h2>

        <div class="promo-notes q-pa-md q-mb-lg">
          <div v-for="key in noteKeys" :key="key" class="row items-start q-my-xs">
            <q-icon name="fa-solid fa-circle-info" size=".85rem" class="q-mr-sm q-mt-xs promo-accent"/>
            <div class="col">{{ $t(key) }}</div>
          </div>
          <div class="row items-start q-my-xs">
            <q-icon name="fa-solid fa-circle-info" size=".85rem" class="q-mr-sm q-mt-xs promo-accent"/>
            <div class="col">{{ $t('home.services_note') }}</div>
          </div>
        </div>

        <div class="row">
          <div v-for="group in serviceGroups" :key="group.id" class="col-12 col-md-6 q-pa-md">
            <div class="promo-price-card full-height">
              <div class="promo-price-head row items-center">
                <q-icon :name="group.icon" size="1rem" class="q-mr-sm"/>
                <div>{{ lv(group.title) }}</div>
              </div>
              <div v-for="item in group.items" :key="item.key" class="promo-price-row">
                <div>{{ lv(item.name) }}</div>
                <div v-if="item.desc" class="promo-muted q-mt-xs" style="font-size: .8rem">{{ lv(item.desc) }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Testimonials（配置驱动） -->
    <div class="promo-block">
      <div class="promo-container">
        <h2 class="promo-h2 text-center">{{ $t('promo.testimonials_title') }}</h2>
        <div class="text-center promo-muted q-mb-md">{{ $t('promo.testimonials_sub') }}</div>
        <div class="row">
          <div v-for="tm in testimonialList" :key="tm.id" class="col-12 col-md-6 q-pa-md">
            <div class="promo-quote-card column full-height">
              <q-icon name="fa-solid fa-quote-left" size="1.4rem" class="promo-accent q-mb-sm"/>
              <div class="col" style="line-height: 1.75">{{ lv(tm.text) }}</div>
              <div class="row items-center justify-between q-mt-md">
                <div style="font-weight: 600">{{ tm.author }}</div>
                <div class="row">
                  <q-icon v-for="n in tm.stars" :key="n" name="fa-solid fa-star" size=".85rem" class="promo-accent"/>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 在线预约区：点「Book now」不再跳转登录页，而是滚到这里就地完成预约（免登录浏览，下单时才验证身份） -->
    <web-promo-booking ref="bookingRef" :channel="channel" :show-offer="showOffer"/>

    <!-- 页脚（参照官网：灰底、链接、门店信息；门店同样来自配置） -->
    <div class="promo-footer">
      <div class="promo-container row">
        <div class="col-12 col-md-3 q-pa-md">
          <div class="row items-center no-wrap">
            <img src="/favicon.svg" alt="" style="width: 2rem; height: 2rem" class="q-mr-sm"/>
            <!-- 品牌名与小字：带 ?store= 且该店配了 heroTitle / heroTagline 时同大图一起换 -->
            <div style="font-weight: 700; font-size: 1.1rem">{{ storeHeroTitle || $t('main_login_title') }}</div>
          </div>
          <div class="promo-footer-muted q-mt-sm">{{ storeHeroTagline || $t('promo.tagline') }}</div>
        </div>
        <!-- 门店栏占品牌与链接之外的全部宽度、里面各店等分：原先每店固定 col-md-3，品牌 4 + 两店 6 + 链接 2 正好 12，
             第三家店一加就超 12 换行、整行错位 -->
        <div class="col-12 col-md row">
          <div v-for="store in storeList" :key="store.id" class="col-12 col-sm q-pa-md">
            <div class="promo-footer-title">{{ lv(store.name) }}</div>
            <div class="promo-footer-muted q-mt-xs" :class="store.mapUrl ? 'promo-map-link' : ''"
                 @click="store.mapUrl && openLink(store.mapUrl)">
              {{ store.address }}
              <q-icon v-if="store.mapUrl" name="fa-solid fa-arrow-up-right-from-square" size=".65rem" class="q-ml-xs"/>
            </div>
            <div class="promo-footer-muted q-mt-xs">{{ store.phone }}</div>
            <div class="promo-footer-muted q-mt-xs">{{ lv(store.hours) }}</div>
          </div>
        </div>
        <div class="col-12 col-sm-6 col-md-2 q-pa-md">
          <div class="promo-footer-title">{{ $t('promo.footer.links') }}</div>
          <router-link :to="{name: 'policyTerms'}" class="promo-footer-link q-mt-xs">{{ $t('policy.terms') }}</router-link>
          <router-link :to="{name: 'policyPrivacy'}" class="promo-footer-link q-mt-xs">{{ $t('policy.privacy') }}</router-link>
          <!-- 短信项目说明：A2P 审核要求 opt-in 方式可被独立核验 -->
          <router-link :to="{name: 'smsProgram'}" class="promo-footer-link q-mt-xs">{{
              $t('smsProgram.link')
            }}</router-link>
          <!-- 广告衡量退出入口：州法要求「不出售/不分享」链接在首页可直达 -->
          <router-link :to="{name: 'doNotSell'}" class="promo-footer-link q-mt-xs">{{
              $t('doNotSell.link')
            }}</router-link>
        </div>
      </div>
      <div class="text-center promo-footer-copy q-py-md">
        © {{ curYear }} {{ storeHeroTitle || $t('main_login_title') }} · {{ $t('promo.footer.rights') }}
      </div>
    </div>

    <!-- 常驻悬浮预约按钮：比官网的更醒目（更大 + 白描边 + 呼吸光晕）。
         预约区本身已在视口内时隐藏，免得压住区内的「下一步 / 立即预约」按钮 -->
    <button v-show="!bookingInView" class="promo-book-btn promo-book-float" @click="goBook">
      <q-icon name="fa-regular fa-calendar-check" size="1.1rem" class="q-mr-sm"/>
      {{ $t('promo.book_btn') }}
    </button>

  </div>

</template>


<script setup>

import {computed, onBeforeUnmount, onMounted, ref} from "vue";
import {switchLanguage} from "@/utils/global-tools.js";
import {openLink} from "@/utils/base-tools.js";
import {useGlobalStateStore} from "@/utils/global-state.js";
import {homeChannel} from "@/utils/landing-params.js";
import {displayStore} from "@/utils/zyy-paths.js";
import {i18n} from "@/i18n/index.js";
import {useRoute} from "vue-router";
import {prepaidAvailable} from '@/api/portal-booking.js';
import {prepaidBookingEnabled} from '@/constants/booking.js';
import WebPromoBooking from "@/ui/views/booking/WebPromoBooking.vue";
import PromoStoreGallery from "@/ui/components/PromoStoreGallery.vue";
import {homeServiceGroups, homeStoreFromQuery, HOME_STORES, HOME_TESTIMONIALS} from "@/constants/home-content.js";

const props = defineProps({
  /**
   * 页面版本：空 = 首页（/）；'google' = Google 落地页（/google）。内容与首页相同，但不展示本站活动（半价横幅、
   * 确认步骤的半价须知），下单固定记「Google预约」来源、不带推荐码——Google 是独立渠道，不参与本站活动。
   * 首页没带 ?platform= / ?ref= 时也按 Google 渠道处理（2026-11-23，见下方 channel）
   */
  variant: {
    type: String,
    default: '',
  },
})

// 本页渠道（2026-11-23）：/google 固定 Google；首页没带 ?platform= / ?ref= 时也按 Google（见 landing-params 的 homeChannel）
const channel = computed(() => props.variant === 'google' ? 'google' : homeChannel())

// 到店活动只看来源。预付模式还要等后端确认，不因接口失败切换为到店优惠。
const checkoutEnabled = ref(false)
const showOffer = computed(() => channel.value !== 'google' && (!prepaidBookingEnabled || checkoutEnabled.value))
onMounted(async () => {
  if (prepaidBookingEnabled && channel.value !== 'google') {
    checkoutEnabled.value = (await prepaidAvailable())?.data?.data === true
  }
})

const globalState = useGlobalStateStore()

// 页内预约区（组件对外暴露 scrollToSelf）
const bookingRef = ref(null)
// 预约区是否在视口内（决定悬浮预约按钮的显隐）
const bookingInView = ref(false)
let bookingObserver = null

onMounted(() => {
  const el = document.getElementById('promo-book')
  if (!el || !window.IntersectionObserver) {
    return
  }
  bookingObserver = new IntersectionObserver(
      entries => (bookingInView.value = entries.some(e => e.isIntersecting)))
  bookingObserver.observe(el)
})

onBeforeUnmount(() => {
  if (bookingObserver) {
    bookingObserver.disconnect()
    bookingObserver = null
  }
})

const route = useRoute()

// 门店专属内容（?store=<门店 id>，首页与 /google 都认，不分大小写）：按门店展示服务、底图、About Us 和门店实景；
// 不带 / 不认识 / 该店没配 = 默认内容。不影响预约区：不自动选门店（两家店离得近，替顾客选容易约错）
const pageStore = computed(() => homeStoreFromQuery(import.meta.env.MODE === 'aws'
    ? displayStore(route.path, route.query.store)
    : route.query.store))
const storeHero = computed(() => pageStore.value && pageStore.value.hero ? pageStore.value.hero : null)
// 大图上的标题与小字（按当前语言取；没配返回空串，模板里回落默认文案）
const storeHeroTitle = computed(() => pageStore.value && pageStore.value.heroTitle ? lv(pageStore.value.heroTitle) : '')
const storeHeroTagline = computed(() => pageStore.value && pageStore.value.heroTagline ? lv(pageStore.value.heroTagline) : '')
const storeAbout = computed(() => pageStore.value && pageStore.value.about ? pageStore.value.about : null)
const storeGallery = computed(() => pageStore.value && pageStore.value.gallery ? pageStore.value.gallery : [])

const storeList = HOME_STORES
const storeCardCol = storeList.length >= 3 ? 'col-sm-6 col-md-4' : 'col-md-6'
const serviceGroups = computed(() => homeServiceGroups(pageStore.value))
const testimonialList = HOME_TESTIMONIALS
const noteKeys = ['promo.notes.n3']
const curYear = new Date().getFullYear()

// 配置中的可本地化字段（{zh, en}）按当前语言取值
function lv(field) {
  return field[i18n.global.locale.value === 'zh' ? 'zh' : 'en']
}

// 「Book now」（Hero / 门店卡片 / CTA 横幅 / 页脚 / 悬浮按钮共用）：
// 不再跳转，直接滚到页内预约区（放得下就居中，放不下则贴顶）。浏览门店/项目/时间都无需登录，
// 只有最后提交预约时才在该区域内验证邮箱+手机并自动登录
function goBook() {
  if (bookingRef.value) {
    bookingRef.value.scrollToSelf()
  }
}

// 门店卡片的「Book now」：滚到预约区之外，再按该店电话自动选中预约区里的同一家门店。
// 传电话而不是名称/地址：各店对外名称可能相同、地址写法两边有差异，电话归一化后才是唯一可靠的键
function goBookStore(store) {
  if (bookingRef.value) {
    bookingRef.value.scrollToStore(store.phone)
  }
}


</script>


<style lang="scss">

// 推广页固定配色（参照官网：Inter、#cc2e2d 主色、白底、灰页脚），不随站内主题切换
$promo-red: #cc2e2d;

.promo-page {
  min-height: 100vh;
  background-color: #fff;
  color: #232323;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

.promo-topbar {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 3;
  height: 4rem;
  color: #fff;
}

.promo-accent {
  color: $promo-red;
}

// 配置了 mapUrl 的门店地址：可点击（悬停下划线；亮色分区内悬停变主色）
.promo-map-link {
  cursor: pointer;
  color: $promo-red;


  &:hover {
    text-decoration: underline;
  }
}

.promo-store-card .promo-map-link:hover {
  color: $promo-red;
}

.promo-muted {
  color: #6f788b;
}

// ===== Hero =====
.promo-hero {
  position: relative;
  min-height: 88vh;
  background-image: url('/img/promo/promo-hero.webp');
  background-size: cover;
  background-position: center;
  color: #fff;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(rgba(0, 0, 0, .35), rgba(0, 0, 0, .55));
  }

  > * {
    position: relative;
    z-index: 1;
  }
}

.promo-hero-icon {
  width: clamp(5rem, 15vw, 8rem);
  height: auto;
}

.promo-hero-title {
  margin: 0 !important;
  font-size: clamp(2rem, 6vw, 4.5rem) !important;
  font-weight: 800 !important;
  text-shadow: 0 2px 14px rgba(0, 0, 0, .55);
}

.promo-hero-tagline {
  font-size: clamp(.95rem, 2.5vw, 1.2rem);
  opacity: .95;
  text-shadow: 0 1px 8px rgba(0, 0, 0, .5);
}

// ===== VIP 优惠横幅：红 + 金双色（对应宣传图），无底色，白色描边保证压图可读 =====
// 用 8 向 text-shadow 模拟描边：不吃字形、各浏览器表现一致（-webkit-text-stroke 居中描边会侵蚀笔画）
.promo-vip-banner {
  font-weight: 800;
  font-size: clamp(1.05rem, 3.5vw, 1.7rem);
  letter-spacing: .02em;
  text-transform: uppercase;
  text-shadow:
    -2px -2px 0 #fff, 2px -2px 0 #fff, -2px 2px 0 #fff, 2px 2px 0 #fff,
    -2px 0 0 #fff, 2px 0 0 #fff, 0 -2px 0 #fff, 0 2px 0 #fff;
}

.promo-vip-pre {
  color: $promo-red;
}

.promo-vip-off {
  color: #c9971e;
}

// 横幅下的小字条件说明：压在实景图上，沿用 tagline 的白字 + 投影口径保证可读
.promo-vip-note {
  max-width: 36rem;
  font-size: clamp(.72rem, 1.9vw, .88rem);
  line-height: 1.5;
  opacity: .95;
  text-shadow: 0 1px 8px rgba(0, 0, 0, .6);
}

// ===== 预约按钮：官网同款（红底白字白描边），但更大、更醒目 =====
.promo-book-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background-color: $promo-red;
  color: #fff;
  border: 4px solid #fff;
  border-radius: .6rem;
  font-family: inherit;
  font-size: 1.25rem;
  font-weight: 700;
  padding: .85rem 2.4rem;
  cursor: pointer;
  transition: transform .25s ease, box-shadow .25s ease, background-color .25s ease;;

  &:hover {
    transform: translateY(-2px) scale(1.03);
    background-color: #b52827;
  }
}

.promo-book-btn-hero {
  font-size: 1.4rem;
  padding: 1rem 3rem;
}

.promo-book-btn-block {
  width: 100%;
  font-size: 1.05rem;
  padding: .6rem 1rem;
  border-width: 3px;
}

// 红色横幅内用白底红字反色
.promo-book-btn-invert {
  background-color: #fff;
  color: $promo-red;
  border-color: #fff;
  box-shadow: 0 6px 22px rgba(0, 0, 0, .3);

  &:hover {
    background-color: #f3f3f3;
  }
}

// 常驻悬浮：呼吸光晕
.promo-book-float {
  position: fixed;
  right: 1.25rem;
  bottom: 1.25rem;
  z-index: 10;
  font-size: 1.05rem;
  padding: .7rem 1.6rem;
  border-width: 3px;
  border-radius: 999px;
  animation: promo-pulse 2.2s ease-in-out infinite;
}

@keyframes promo-pulse {
  0%, 100% {
    box-shadow: 0 6px 22px rgba(204, 46, 45, .45);
  }
  50% {
    box-shadow: 0 6px 30px rgba(204, 46, 45, .85);
  }
}

// ===== 分区 =====
.promo-block {
  padding: 3.5rem 1rem;
}

.promo-block-alt {
  background-color: #f7f7f8;
}

.promo-container {
  width: min(94vw, 1080px);
  margin: 0 auto;
}

.promo-h2 {
  font-size: clamp(1.6rem, 4vw, 2.3rem) !important;
  font-weight: 800 !important;
  margin: 0 0 1.2rem 0 !important;
}

.promo-paragraph {
  color: #4d5460;
  line-height: 1.85;
  margin-bottom: .9rem !important;
}

.promo-photo {
  border-radius: 1rem;
  box-shadow: 0 10px 34px rgba(0, 0, 0, .16);
}

// 门店专属 About 图：手机上（上下排）按原始比例铺满宽度
.promo-about-store-img {
  display: block;
  width: 100%;
  height: auto;
}

.promo-about-subtitle {
  font-size: 1.15rem;
  font-weight: 700;
  margin-bottom: .9rem !important;
}

// 文字最后一段不留下边距：图与文字等高时，图的下沿对齐最后一行字，而不是对齐一段空白
.promo-about-store .promo-paragraph:last-child {
  margin-bottom: 0 !important;
}

// 桌面端两栏并排（col-md 起，≥1024px）：图片脱离文档流，左栏高度只由整行（= 右侧文字）决定，
// 图片铺满左栏内容区（扣掉 q-pa-md 的 16px）→ 高度与文字一致；比例对不上时 cover 居中裁两侧
@media (min-width: 1024px) {
  .promo-about-store {
    align-items: stretch;
  }

  .promo-about-store-media {
    position: relative;

    .promo-about-store-img {
      position: absolute;
      top: 16px;
      left: 16px;
      width: calc(100% - 32px);
      height: calc(100% - 32px);
      object-fit: cover;
      object-position: center;
    }
  }
}

// 门店实景：单独一块深色底，与上面的 About Us（浅灰）、下面的 Our Locations（白）都区分开，
// 不改其余各块的底色交替。
// 宽度钉死为页宽：.promo-page 是 Quasar 的 column（flex 换行），不钉的话这一块会被图片条撑到图片条那么宽，
// 整页出现横向滚动，图片条也量不出「放不下」、不会滚动
.promo-gallery-block {
  width: 100%;
  min-width: 0;
  background-color: #26262a;

  .promo-h2 {
    color: #fff;
  }
}

// ===== 门店卡片 =====
.promo-store-card {
  background: #fff;
  border: 1px solid #e6e8ec;
  border-radius: 1rem;
  overflow: hidden;
  box-shadow: 0 6px 20px rgba(0, 0, 0, .07);
}

.promo-store-name {
  font-size: 1.2rem;
  font-weight: 700;
}

// ===== 价格表 =====
.promo-notes {
  background: #fdf3f3;
  border: 1px solid rgba(204, 46, 45, .25);
  border-radius: .8rem;
  color: #4d5460;
}

.promo-price-card {
  background: #fff;
  border: 1px solid #e6e8ec;
  border-radius: 1rem;
  overflow: hidden;
}

.promo-price-head {
  background-color: $promo-red;
  color: #fff;
  font-weight: 700;
  padding: .7rem 1.1rem;
}

.promo-price-row {
  padding: .7rem 1.1rem;
  border-top: 1px solid #eef0f3;

  &:first-of-type {
    border-top: none;
  }
}

// ===== Google 数据使用说明 =====
.promo-google-card {
  background: #fff;
  border: 1px solid #e6e8ec;
  border-radius: 1rem;
  padding: 1.4rem;
  color: #4d5460;
  line-height: 1.75;
}

// ===== 顾客评价 =====
.promo-quote-card {
  background: #fff;
  border: 1px solid #e6e8ec;
  border-radius: 1rem;
  padding: 1.4rem;
  box-shadow: 0 6px 20px rgba(0, 0, 0, .06);
  color: #4d5460;
}

// ===== 红色 CTA 横幅 =====
.promo-cta-band {
  background-color: $promo-red;
  color: #fff;
  padding: 3rem 1rem;
}

.promo-cta-title {
  margin: 0 !important;
  font-size: clamp(1.4rem, 4vw, 2.1rem) !important;
  font-weight: 800 !important;
}

// ===== 页脚（参照官网灰底） =====
.promo-footer {
  background-color: rgb(111, 111, 111);
  color: #fff;
  padding-top: 1.5rem;
}

.promo-footer-title {
  font-weight: 700;
}

.promo-footer-muted {
  color: rgba(255, 255, 255, .8);
  font-size: .88rem;
}

.promo-footer-link {
  display: block;
  color: #fff !important;
  cursor: pointer;
  font-size: .9rem;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
}

.promo-footer-copy {
  border-top: 1px solid rgba(255, 255, 255, .25);
  margin-top: 1rem;
  color: rgba(255, 255, 255, .85);
  font-size: .85rem;
}

</style>
