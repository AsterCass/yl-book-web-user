import {useGlobalStateStore} from "@/utils/global-state.js";
import {isNoAdsVisit} from "@/utils/pixel.js";
import {displayStore, zyyAliases} from "./zyy-paths.js";

// 站外投放落地参数：?platform=xx&ref=xx
// platform -> 注册来源 sourceCode，ref -> 推荐码 referralCode，注册/下单时上报。
//
// 仅「首页（/ 及别名 /index、/promo）与 /login」接受该参数（Google 落地页 /google 不接受，来源由页面固定，见 bookingAttributionParams）：
//   - 在这两类页面整页加载时，以当前 URL 为准覆盖（未携带即置空，不保留旧值）；
//   - 其他页面（如 /dashboard、/auth/*/callback、/terms 等）不接受该参数，
//     也不会因 URL 未携带而重置 localStorage 中已存的值——
// 首页跳转登录页时会把当前落地参数带入 /login 的 query（见 currentLandingQuery），
// 这样刷新/分享登录页链接也不丢归因。

// 平台参数 -> 后端 sourceCode，与 com.yl.base.enums.UserSourceEnum 对齐：
// TIKTOK(1) INSTAGRAM(2) YOUTUBE(3) FACEBOOK(4)
// 未知平台或为空则不上报该字段，后端缺省即 GENERAL(0)
const PLATFORM_SOURCE_CODE = {
    tk: 1,
    ins: 2,
    yt: 3,
    fb: 4,
}

// Google 落地页（/google）的来源 code：UserSourceEnum.GOOGLE(5)，后端映射为独立的预约来源「Google预约」。
// 有意不放进 PLATFORM_SOURCE_CODE：?platform=google 会让「页面上有半价活动、单子却记成 Google」，
// Google 来源只能由 /google 页面本身决定（见 bookingAttributionParams）
export const GOOGLE_SOURCE_CODE = 5

// Google 落地页上「Google 广告带来的」来源 code：UserSourceEnum.GOOGLE_AD(6)，后端映射为预约来源「Google Ad」(81)，
// 业务处理同 Google 预约，只为在管理端分开看（2026-11-11）。条件见 isGoogleAdVisit
export const GOOGLE_AD_SOURCE_CODE = 6

// 门店参数在本标签页里的记忆（与 index.html 里 GA 那段共用同一个 key）
const STORE_KEY = 'zyy_store'

/**
 * 当前门店参数（?store=xxx，去掉首尾空白）：网址里带了就记进 sessionStorage，没带就取本标签页记过的那个，都没有返回空串。
 * 记住是为了刷新、站内跳转后网址里没了参数也照样算（规则与 index.html 里 GA 那段一致）
 */
export function currentStoreParam() {
    const queryStore = (new URLSearchParams(window.location.search).get('store') || '').trim()
    const fromUrl = import.meta.env.MODE === 'aws' ? displayStore(window.location.pathname, queryStore) : queryStore
    try {
        if (fromUrl) {
            sessionStorage.setItem(STORE_KEY, fromUrl)
            return fromUrl
        }
        return sessionStorage.getItem(STORE_KEY) || ''
    } catch (e) {
        // 隐私模式下 sessionStorage 可能不可用：只看当前网址
        return fromUrl
    }
}

/**
 * 是否 Google 广告带来的访问：带了门店参数（?store=xxx）、且不是 ?ads=no。
 * 带门店参数的链接给 Google 广告用，加了 &ads=no 的给已有渠道（与「ads=no 不加载 GA / Meta Pixel」同一套判断）
 */
export function isGoogleAdVisit() {
    return !!currentStoreParam() && !isNoAdsVisit()
}

/**
 * 整页加载时先把门店参数与 ?ads=no 记进本标签页（早于路由安装，原始网址还在）：
 * 之后刷新或站内跳转，下单时仍按落地链接判断来源
 */
export function captureStoreParams() {
    currentStoreParam()
    // ?ads=no 暂不生效（2026-11-16），要启用时去掉下一行的注释
    // isNoAdsVisit()
}

export function platformToSourceCode(platform) {
    if (!platform) {
        return null
    }
    const code = PLATFORM_SOURCE_CODE[String(platform).trim().toLowerCase()]
    return code === undefined ? null : code
}

// 接受落地参数的路径（整页加载时按 window.location.pathname 判定）
const LANDING_CAPTURE_PATHS = new Set(['/', '/index', '/promo', '/login'])
if (import.meta.env.MODE === 'aws') {
    zyyAliases.forEach(path => LANDING_CAPTURE_PATHS.add(path))
}

/**
 * 从当前 URL 抓取落地参数写入 globalState。
 *
 * 在 app.use(router) 之前调用（main.js）：早于任何路由重定向读取原始 URL。
 * 仅在 LANDING_CAPTURE_PATHS 内的页面生效；其他页面直接返回，不覆盖也不清空已存值。
 */
export function captureLandingParams() {
    // 去掉末尾斜杠归一化（/login/ 与 /login 等价），根路径保留 "/"
    const path = window.location.pathname.replace(/\/+$/, '') || '/'
    if (!LANDING_CAPTURE_PATHS.has(import.meta.env.MODE === 'aws' ? path.toLowerCase() : path)) {
        return
    }
    const query = new URLSearchParams(window.location.search)
    // 接受页内：URL 未携带（或为空）对应参数则为空字符串，直接覆盖旧值，不保留
    useGlobalStateStore().updateLandingParams(
        (query.get('platform') || '').trim(),
        (query.get('ref') || '').trim(),
    )
}

/**
 * 当前已存的落地参数 -> 路由 query（空的不带）。首页跳转 /login 时携带，
 * 使登录页 URL 刷新/被分享后仍能在 /login（接受页）重新捕获归因。
 */
export function currentLandingQuery() {
    const globalState = useGlobalStateStore()
    const query = {}
    if (globalState.platform) {
        query.platform = globalState.platform
    }
    if (globalState.referralCode) {
        query.ref = globalState.referralCode
    }
    return query
}

/**
 * 注册时上报的归因参数。
 * 平台未知或为空、推荐码为空时，均不下发对应字段（后端按缺省处理）。
 */
export function buildAttributionParams() {
    const globalState = useGlobalStateStore()
    const params = {}
    const sourceCode = platformToSourceCode(globalState.platform)
    if (sourceCode !== null) {
        params.sourceCode = sourceCode
    }
    if (globalState.referralCode) {
        params.referralCode = globalState.referralCode
    }
    return params
}

/**
 * 首页（/、/index、/promo）按哪个渠道算（2026-11-23）：没带 ?platform= 也没带 ?ref= 的首页访问与 /google 一样算 Google 渠道
 * （不展示本站半价活动、下单记 Google 预约、不带推荐码），?platform=google 也算 Google；
 * platform 只要有值（含后端不认识的值，如 ?platform=web，后端记「本站预约」）、或带了 ?ref=，就是本站渠道。
 * 依据是整页加载时 captureLandingParams 记下的落地参数（首页以网址为准，没带即清空），站内跳转回首页不变。
 * 返回值即 WebPromoBooking 的 channel：'google' 或 ''（本站）
 */
export function homeChannel() {
    const globalState = useGlobalStateStore()
    const platform = (globalState.platform || '').trim().toLowerCase()
    if (platform === 'google') {
        return 'google'
    }
    return platform || globalState.referralCode ? '' : 'google'
}

/**
 * 预约组件（下单 / 下单时建号）上报的归因参数，<b>按下单所在的页面</b>决定：
 *   - Google 渠道（channel = 'google'：/google 页，以及没带落地参数的首页，见 homeChannel）：固定 Google 来源（落地链接带门店参数且不是 ?ads=no 时为 Google Ad，见 isGoogleAdVisit；
 *     2026-11-16 起 Google Ad 暂不使用，一律 Google），
 *     <b>不带推荐码</b>——URL 上的 ?ref= 不接收，
 *     之前在首页存下的推荐码也不带，Google 渠道保持干净；已存的落地参数原样保留，不清空
 *     （顾客回到首页下单，照旧按首页的落地参数归因）。
 *   - 其余（带了落地参数的首页、/sms 页等）：按 ?platform= / ?ref= 落地参数（buildAttributionParams）。
 * 这样顾客看到的优惠与单上记的来源一致：Google 渠道不展示半价活动，单就是 Google；看到活动的，单就是本站。
 */
export function bookingAttributionParams(channel) {
    if (channel === 'google') {
        // Google Ad 暂不使用（2026-11-16）：/google 页一律记 Google 预约。要启用时把下一行换成注释里这句（同步切换 index.html 与 pixel.js）
        // return {sourceCode: isGoogleAdVisit() ? GOOGLE_AD_SOURCE_CODE : GOOGLE_SOURCE_CODE}
        return {sourceCode: GOOGLE_SOURCE_CODE}
    }
    return buildAttributionParams()
}
