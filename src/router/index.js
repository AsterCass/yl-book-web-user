import {createRouter, createWebHistory} from "vue-router";
import {useGlobalStateStore} from "@/utils/global-state.js";
import NoAuth from "@/ui/pages/NoAuth.vue";
import NoLogin from "@/ui/pages/NoLogin.vue";
import WebPromo from "@/ui/pages/WebPromo.vue";
import {trackPageView} from '@/utils/pixel'
import {bookingRoutes, normalizeBookingRoute, unknownPage} from '@/utils/zyy-paths.js'
import {captureLandingParams} from '@/utils/landing-params.js'
import {initAnalytics} from '@/utils/ga.js'

const router = createRouter({
    history: createWebHistory(import.meta.env.VITE_BASE_URL),
    routes: [
        ...bookingRoutes(WebPromo, () => import('@/ui/pages/WebSmsProgram.vue')),
        // 独立政策页：公开可访问，供第三方品牌注册 / 应用审核直链
        {
            path: "/terms",
            name: "policyTerms",
            component: () => import('@/ui/pages/WebPolicy.vue'),
            meta: {
                title: 'policy.terms_title'
            },
            props: {docType: 'terms'},
        },
        {
            path: "/privacy",
            name: "policyPrivacy",
            component: () => import('@/ui/pages/WebPolicy.vue'),
            meta: {
                title: 'policy.privacy_title'
            },
            props: {docType: 'privacy'},
        },
        {
            // 「不出售/不分享我的个人信息」：广告衡量（Meta Pixel）的退出入口。
            // 加州等州法要求该链接在首页显著位置可达——页脚已挂
            path: "/do-not-sell",
            name: "doNotSell",
            component: () => import('@/ui/pages/WebDoNotSell.vue'),
            meta: {
                title: 'doNotSell.title'
            },
        },
        {
            // 预约详情页（原取消预约页）：免登录，凭预约邮件 / 预约变动短信里的链接 token 访问（15 天有效）。
            // 列出该号码还没开始的预约，实时查看、可在此取消；客户端没有登录与「我的预约」页，这是唯一入口
            // 短路径：链接要发短信，GSM-7 一段才 160 字符，路径和 token 都得省着用
            // （token 见后端 shortToken）。旧的 /booking/cancel/:token 作为别名保留，
            // 已发出去的长链接不至于变 404
            path: "/c/:token",
            alias: ["/booking/cancel/:token"],
            name: "bookingCancel",
            component: () => import('@/ui/pages/WebBookingCancel.vue'),
            meta: {
                title: 'cancelLink.title'
            },
            props: ($route) => ({token: $route.params.token}),
        },
        {
            // 服务评价页：免登录，凭邮件链接 token 访问（token 3 天有效、提交后失效）
            path: "/survey/:token",
            name: "survey",
            component: () => import('@/ui/pages/WebSurvey.vue'),
            meta: {
                title: 'survey.title'
            },
            props: ($route) => ({token: $route.params.token}),
        },
        {
            path: "/401",
            name: '401',
            component: NoLogin
        },
        {
            path: "/403",
            name: '403',
            component: NoAuth
        },
        {
            path: "/auth/github/callback",
            name: "authGithubCallback",
            component: () => import('@/ui/pages/WebAuthLogin.vue'),
            meta: {title: 'main_login'},
            props: route => ({code: route.query.code}),
        },
        unknownPage,
    ],
});

// 在目标路由的父级下找到第一个有权限访问的兄弟页面（用于默认重定向落到无权页面时兜底）
function findPermittedSibling(to, store) {
    const matched = to.matched
    const parent = matched.length >= 2 ? matched[matched.length - 2] : null
    if (!parent || !parent.children) {
        return null
    }
    for (const child of parent.children) {
        if (!child.name || child.name === to.name) {
            continue
        }
        const childPermission = child.meta ? child.meta.permission : null
        if (store.hasPermission(childPermission)) {
            return child.name
        }
    }
    return null
}

router.beforeEach(normalizeBookingRoute)
router.beforeEach((to) => {
    // 页面级权限校验：仅在已登录（存在用户数据）时拦截，未登录交由请求拦截器/登录流程处理
    const store = useGlobalStateStore()
    const permission = to.meta.permission
    if (permission && store.userData && !store.hasPermission(permission)) {
        const fallback = findPermittedSibling(to, store)
        if (fallback) {
            return {name: fallback}
        }
        return {name: '403'}
    }
})

let lastPath = ''

router.afterEach((to, from, failure) => {
    if (failure) return
    const booking = to.name === 'index'
    if (booking || to.name === 'smsProgram') captureLandingParams(to.query)
    if (booking && !from.name) initAnalytics(to.params.branch)
    if (!booking || from.name !== 'index') window.scrollTo(0, 0)
    if (to.path === lastPath) return   // 只有 query 变化,不重复上报
    lastPath = to.path
    trackPageView()
})


export function backToHome(thisRouter) {
    return thisRouter.push({name: "index", params: {branch: ''}})
}
export default router;
