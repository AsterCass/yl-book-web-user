import {serviceShiro} from "@/utils/request.js";

// 客户预约入口（对应后端 /portal/booking）
// 门店/项目/雇员/可约时间四个查询免登录（后端 1 小时缓存 + 单 IP 限流：目录三接口共用 60 次/时、可约时间 30 次/时）；
// 只有 create 需要身份，未登录时由预约表单先做邮箱+手机验证并自动登录。
// 「我的预约」/「取消」已下线（后端接口标记为过时）：客户不再查历史记录，要取消走预约成功邮件里的取消链接。
// 门店/项目/雇员来自配置的可预约租户；下单每周 ≤ 20 次，预约时间限未来 14 天内

export function portalBookingStores() {
    return serviceShiro({
        url: `/portal/booking/stores`,
        method: 'get',
    })
}

// params: {storeId}
export function portalBookingSkills(params) {
    return serviceShiro({
        url: `/portal/booking/skills`,
        params: params,
        method: 'get',
    })
}

// params: {storeId}
export function portalBookingStaffs(params) {
    return serviceShiro({
        url: `/portal/booking/staffs`,
        params: params,
        method: 'get',
    })
}

// params: {storeId, skillIdList: [], preferredStaffId?}
// 一次返回未来 14 天（含今天，门店本地）每天的可约时间：[{dateStr, slotList: ['yyyy-MM-dd HH:mm']}]
// 窗口内每天必有一条，slotList 为空 = 当天不可约（前端置灰），避免逐天请求浪费客户时间
export function portalBookingSlotsBatch(params) {
    return serviceShiro({
        url: `/portal/booking/slots/batch`,
        params: params,
        method: 'get',
    })
}

// 团体预约的可约时间（2026-11-04，免登录，与单人可约时间共用单 IP 限流）：body {storeId, memberList: [{skillIdList: []}]}
// 返回 {dayList: [{dateStr, slotList}], memberIssueList: [{memberIndex, code}]}——未来 14 天每天整组能同时开始的时刻；
// memberIssueList 非空 = 有人的项目根本排不了（每天都是空的），code 见后端 PhonePartyIssueCodeEnum
export function portalBookingSlotsParty(body) {
    return serviceShiro({
        url: `/portal/booking/slots/party`,
        data: body,
        method: 'post',
    })
}

// 团体预约下单（2026-11-04）：同一时间开始、每人一张单，全成或全不成。body 同 create，只是 skillIdList 换成
// memberList: [{skillIdList: []}]（不能指定技师）；被别人抢先排不下时后端直接报错、什么都不写
export function portalBookingCreateParty(body) {
    return serviceShiro({
        url: `/portal/booking/create/party`,
        data: body,
        method: 'post',
    })
}

// body: {storeId, bookTimeStr: 'yyyy-MM-dd HH:mm', skillIdList: [], preferredStaffId?, couponCode?,
// nickName?(本单客户姓名，≤50；后端可空=沿用账户昵称，填了同步为账户昵称)}
export function prepaidAvailable() {
    return serviceShiro({url: '/portal/booking/prepaid/available', method: 'get'})
}

export function prepaidQuote(data) {
    return serviceShiro({url: '/portal/booking/prepaid/quote', method: 'post', data})
}

export function prepaidCheckout(data) {
    return serviceShiro({url: '/portal/booking/prepaid/checkout', method: 'post', data})
}

export function prepaidStatus(ref, abandon = false) {
    return serviceShiro({url: '/portal/booking/prepaid/' + (abandon ? 'abandon/' : 'status/') + encodeURIComponent(ref),
        method: abandon ? 'post' : 'get'})
}

export function portalBookingCreate(body) {
    return serviceShiro({
        url: `/portal/booking/create`,
        data: body,
        method: 'post',
    })
}

// 预约详情链接（原取消链接；免登录，token 来自预约邮件 / 预约变动短信，15 天有效）。
// 限流：无效 token 单 IP 30 次/时；有效 token 每条链接 60 次/时（查看与取消合计）。
// info 返回 {phoneTail,
//   bookingList: [{bookingId, storeName, storeAddress, storePhone, bookTimeStr, projects, amount, staffName,
//                  canceled, thirdParty, inProgress, cancellable}]}
// ——该号码在所有对客门店（口径同门店列表）还没结束的预约（已开始的 inProgress，只展示、按钮显示「进行中」），
//   每张自带所属门店的信息；第三方平台的单只有门店、时间与项目。备注不返回、页面不展示。
//   顶层的 storeName / storeAddress / storePhone 等单张字段只为兼容旧页面，新页面不用
export function portalBookingCancelLinkInfo(token) {
    return serviceShiro({
        url: `/portal/booking/cancel/link/${token}`,
        method: 'get',
    })
}

// 取消列表里的某一张（可以是别的门店的单）：bookingId 不传 = 取消链接签发时对应的那张单。
// 已开始的、或第三方平台的单会被后端拒绝（开始前都能取消，不再有截止分钟数）
export function portalBookingCancelByLink(token, bookingId, expectedRefund) {
    return serviceShiro({
        url: `/portal/booking/cancel/link/${token}`,
        method: 'post',
        data: {bookingId, expectedRefund},
    })
}
