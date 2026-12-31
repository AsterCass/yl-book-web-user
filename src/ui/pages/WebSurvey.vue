<template>

  <!-- 服务评价页（/survey/:token）：免登录，凭邮件链接 token 访问；提交后链接失效。
       样式跟随首页推广风格（WebPromo）：固定亮色、Inter 字体、#cc2e2d 主色、白底卡片，不随站内主题切换 -->
  <div class="survey-page column items-center">

    <!-- 顶部：语言切换（同首页仅语言，页面固定亮色无需主题切换） -->
    <div class="survey-topbar full-width row items-center px-md">
      <LanguageMenu/>
    </div>

    <!-- 品牌头（同首页 Hero 的图标 + 品牌名，白底紧凑版） -->
    <div class="column items-center px-md text-center">
      <img src="/favicon.svg" alt="" class="survey-brand-icon"/>
      <div class="row items-center justify-center no-wrap">
        <h4 class="survey-brand-title">{{ $t('main_login_title') }}</h4>
      </div>
      <div class="survey-subtitle mt-md">{{ $t('survey.title') }}</div>
    </div>

    <div class="survey-card column my-lg">

      <div v-if="pageState === 'loading'" class="row justify-center py-xl">
        <span class="spinner survey-accent" style="font-size: 50px" role="status" :aria-label="$t('loading')"/>
      </div>

      <!-- 链接无效/已过期/已提交 -->
      <div v-else-if="pageState === 'invalid'" class="column items-center py-xl">
        <SpaIcon name="error" size="3rem" class="survey-muted"/>
        <div class="survey-h5 mt-md">{{ $t('survey.invalid') }}</div>
        <div class="survey-muted mt-sm text-center">{{ $t('survey.invalid_desc') }}</div>
      </div>

      <!-- 提交成功 -->
      <div v-else-if="pageState === 'submitted'" class="column items-center py-xl">
        <SpaIcon name="check_circle" size="3rem" class="survey-accent"/>
        <div class="survey-h5 mt-md">{{ $t('survey.submitted') }}</div>
        <div class="survey-muted mt-sm text-center">{{ $t('survey.submitted_desc') }}</div>
      </div>

      <!-- 评价表单 -->
      <div v-else class="column">
        <div class="survey-muted mb-md text-center">{{ $t('survey.intro') }}</div>

        <!-- 本次到店信息（仅对外名称，未设置的字段整行隐藏）：首页 notes 卡片同款浅红底。
             勾选匿名后整卡隐去（门店/时间/项目一并收起）——匿名的直观反馈：页面上不再显示你这一单是哪一单 -->
          <div v-if="showBookingInfo" class="survey-notes px-md py-sm mb-md">
            <div v-if="info.storeName" class="row items-start my-xs">
              <SpaIcon name="location_on" size=".9rem" class="mr-sm mt-xs survey-accent"/>
              <div class="col">{{ info.storeName }}</div>
            </div>
            <div v-if="info.bookingTime" class="row items-start my-xs">
              <SpaIcon name="schedule" size=".9rem" class="mr-sm mt-xs survey-accent"/>
              <div class="col">{{ formatDateTime(info.bookingTime) }}</div>
            </div>
            <div v-if="info.skillNames && info.skillNames.length" class="row items-start my-xs">
              <SpaIcon name="spa" size=".9rem" class="mr-sm mt-xs survey-accent"/>
              <div class="col">{{ info.skillNames.join(', ') }}</div>
            </div>
          </div>

        <!-- 评星（主色红星） -->
        <div class="row items-center justify-center mb-md survey-rating">
          <div class="survey-stars" role="radiogroup" :aria-label="$t('survey.rating')">
            <label v-for="n in 5" :key="n">
              <input v-model="score" type="radio" name="rating" :value="n" :aria-label="n + ' / 5'"/>
              <SpaIcon name="star" size="2.4rem" :class="{'survey-accent': score >= n}"/>
            </label>
          </div>
        </div>

        <div class="component-long-text-input-simple-sur">
          <textarea v-model="content" rows="4" :maxlength="CONTENT_MAX" :aria-label="$t('survey.content_placeholder')"
                    :placeholder="$t('survey.content_placeholder')"/>
          <div class="text-right survey-muted">{{ content.length }} / {{ CONTENT_MAX }}</div>
        </div>


        <!-- 匿名选择与对应说明：实名=运营可立即看到并可能联系；匿名=1-3 天随机延迟展示、不可被追踪 -->
        <div class="row items-center mt-md" style="font-size: .95rem;">
          <label class="choice"><input type="checkbox" v-model="anonymous"/>{{ $t('survey.anonymous') }}</label>
        </div>
        <div class="survey-muted mt-xs" style="font-size: .85rem; line-height: 1.6">
          {{ anonymous ? $t('survey.anonymous_on_note') : $t('survey.anonymous_off_note') }}
        </div>

        <!-- 提交按钮：首页预约按钮同款（红底白字白描边） -->
        <button class="survey-submit-btn mt-lg" :disabled="submitting" @click="doSubmit">
          <span v-if="submitting" class="spinner mr-sm" style="font-size: 1.1rem" role="status" :aria-label="$t('loading')"/>
          {{ $t('survey.submit') }}
        </button>
      </div>

    </div>

    <div class="spacer"/>

    <div class="survey-copy full-width py-md text-center">
      © {{ curYear }} {{ $t('main_login_title') }}
    </div>

  </div>

</template>


<script setup>
import SpaIcon from '@/ui/components/SpaIcon.vue'
import LanguageMenu from '@/ui/components/LanguageMenu.vue'

import {computed, onMounted, ref} from "vue";
import {notifyTopWarning} from "@/utils/notification-tools.js";
import {i18n} from "@/i18n/index.js";
import {portalSurveyInfo, portalSurveySubmit} from "@/api/portal-survey.js";
import {formatDateTime} from "@/utils/time-format.js";

const props = defineProps({
  // 评价链接 token（路由参数注入）
  token: {
    type: String,
    required: true,
    default: '',
  },
})

const t = i18n.global.t

const CONTENT_MAX = 1000
const curYear = new Date().getFullYear()

// loading -> form / invalid -> submitted
const pageState = ref('loading')
const info = ref({})
const score = ref(0)
const content = ref('')
const anonymous = ref(false)
// 提交中：按钮禁用+loading，防重复提交
const submitting = ref(false)

// 本次到店信息卡片：勾选匿名即整卡隐去（仅前端展示效果，让匿名有直观反馈；提交内容不受影响）
const showBookingInfo = computed(() => !anonymous.value
    && !!(info.value.storeName || info.value.bookingTime
        || (info.value.skillNames && info.value.skillNames.length)))

onMounted(() => {
  portalSurveyInfo(props.token).then(res => {
    if (!res || !res.data || !res.data.data) {
      // 无效/过期/已提交（具体原因请求层已提示）
      pageState.value = 'invalid'
      return
    }
    info.value = res.data.data
    pageState.value = 'form'
  })
})

function doSubmit() {
  if (!score.value || score.value < 1) {
    notifyTopWarning(t('survey.score_required'))
    return
  }
  if (content.value && content.value.length > CONTENT_MAX) {
    notifyTopWarning(t('survey.content_too_long'))
    return
  }
  submitting.value = true
  portalSurveySubmit(props.token, {
    score: score.value,
    content: content.value || null,
    anonymous: anonymous.value,
  }).then(res => {
    if (!res || !res.data) {
      return
    }
    pageState.value = 'submitted'
  }).finally(() => {
    submitting.value = false
  })
}

</script>


<style lang="scss">
.component-long-text-input-simple-sur {

  ::-webkit-scrollbar {
    overflow: visible;
    z-index: 12;
    background: transparent;
    height: 12px;
    width: 14px;
  }

  ::-webkit-scrollbar-thumb {
    width: 10px;
    border-radius: 10px;
    z-index: 12;
    border: 4px solid rgba(0, 0, 0, 0);
    background-clip: padding-box;
    transition: background-color .28s ease-in-out;
    margin: 4px;
    min-height: 32px;
    min-width: 32px;
    background-color: #cc2e2d;
  }

  textarea {
    width: 100%;
    resize: vertical;
    font-size: .85rem;
    color: rgb(var(--text-color));
    letter-spacing: 0.023rem;
    line-height: 1.3rem;
    min-height: 1.3rem !important;
    border: 2px solid rgba(204, 46, 45, .25);
    margin: .1rem 0 0 0;
    padding: 8px 12px !important;
    border-radius: 8px;
    overflow-wrap: anywhere;
  }

}

</style>


<style scoped lang="scss">

// 与首页（WebPromo）同款固定配色：Inter、#cc2e2d 主色、白底，不随站内主题切换
$survey-red: #cc2e2d;

.survey-page {
  min-height: 100vh;
  background-color: #fff;
  color: #555;
  font-family: Roboto Slab, sans-serif;
}

.survey-topbar {
  height: 4rem;
  color: #333;
}

.survey-accent {
  color: $survey-red;
}

.survey-muted {
  opacity: 0.75;
}

.survey-brand-icon {
  width: clamp(3rem, 8vw, 4.5rem);
  height: auto;
}

.survey-brand-title {
  color: #333;
  margin: 0 !important;
  font-size: clamp(1.6rem, 5vw, 2.6rem) !important;
  font-weight: 800 !important;
}

.survey-subtitle {
  font-size: 1.1rem;
  font-weight: 700;
  color: $survey-red;
}

.survey-h5 {
  font-size: 1.25rem;
  font-weight: 700;
}

// 主内容卡片：首页白底卡片同款（浅边框 + 大圆角 + 轻阴影）
.survey-card {
  width: min(94vw, 34rem);
  background: #fff;
  border: 1px solid #e6e8ec;
  border-radius: 1rem;
  box-shadow: 0 6px 20px rgba(0, 0, 0, .07);
  padding: 1.5rem;
}

// 到店信息：首页 notes 卡片同款浅红底
.survey-notes {
  background: #fdf3f3;
  border: 1px solid rgba(204, 46, 45, .25);
  border-radius: .8rem;
  color: #555;
}

// 评星主色红
.survey-rating {
  color: $survey-red;
}

.survey-stars {
  display: flex;
  color: #ded4d3;
  gap: 4px;
  label { position: relative; padding: 3px; }
  input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; }
  label:focus-within { outline: 2px solid #cc2e2d; border-radius: 8px; }
}

// 提交按钮：首页预约按钮同款（红底白字白描边、悬停上浮）
.survey-submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  background-color: $survey-red;
  color: #fff;
  border: 3px solid #fff;
  border-radius: .6rem;
  box-shadow: 0 4px 16px rgba(204, 46, 45, .35);
  font-family: inherit;
  font-size: 1.1rem;
  font-weight: 700;
  padding: .75rem 2rem;
  cursor: pointer;
  transition: transform .25s ease, box-shadow .25s ease, background-color .25s ease;

  &:hover:not(:disabled) {
    transform: translateY(-2px) scale(1.02);
    background-color: #b52827;
  }

  &:disabled {
    opacity: .7;
    cursor: not-allowed;
  }
}

// 页脚：轻量版权行（浅灰分隔线）
.survey-copy {
  color: #555;
  font-size: .85rem;
}

</style>
