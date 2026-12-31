# 顾客预约端 SaaS 链接与配置

顾客端已按租户、门店组织展示。当前仅接入郑远元 `zyy`，预约数据仍由 `yl-book` 既有配置决定。可分享的示例见[预约链接指南](./zyy-url-guide.md)。

## 内容归属

| 范围 | 实现 |
| --- | --- |
| 系统 | 预约查看与取消、评价用原凭证入口。隐私、条款、广告衡量偏好、登录和支付回跳使用原系统地址。凭证和订单归属由服务端判断 |
| 租户 | [租户配置](../src/constants/tenants/zyy.json) 管理标识、渠道、通用活动与预约须知。[品牌页](../src/constants/stores/brand.json) 含品牌首页展示和目录来源。[短信配置](../src/constants/tenants/zyy-sms.json) 供说明页、预约确认和短信提醒框共用 |
| 门店 | [曼哈顿](../src/constants/stores/manhattan.json)、[布鲁克林](../src/constants/stores/brooklyn.json)、[圣何塞](../src/constants/stores/zen.json) 分别维护展示资料，可覆盖活动和须知。未配置的实景、介绍和评价不借用其他门店。实际服务、价格和可选时段来自接口 |

[配置入口](../src/constants/home-content.js) 将当前租户、短信、品牌与门店组合为 `TENANT`。品牌展示目录按 `catalogStoreIds` 合并去重。门店页只读本店目录。门店标识为稳定的 URL 片段，租户内唯一，`sms` 留给短信说明页。

## 链接和选店

[预约路由](../src/utils/zyy-paths.js) 处理旧入口、默认租户、门店及失效链接。[系统路由](../src/router/index.js) 维护凭证、政策和回调入口。地址格式为 `/{tenant}` 与 `/{tenant}/{store}`。未知租户回默认品牌页。已知租户下的失效门店去掉门店段，保留查询参数。直接打开或刷新两级路径时，静态站点需要将应用路径交给 SPA 入口处理，继续直出资源及政策文件。

[首页](../src/ui/pages/WebPromo.vue) 以路由为选店依据。[预约组件](../src/ui/views/booking/WebPromoBooking.vue) 等待原门店列表返回后，沿用归一化电话匹配，在实际预约中使用接口返回的 `storeId`。匹配失败不代选。查找附近门店由顾客主动触发，沿用地址与坐标匹配，50 公里内推荐最近的门店，顾客确认后才切店。换店时丢弃过期的服务、定位和时段结果。

## 渠道与活动

[参数解析](../src/utils/booking-links.js) 将来源和活动分开处理。新链接不使用 `store` 和 `ads`。配置中的渠道编号对应已有 `sourceCode`，不能仅增加一个前端字符串就让服务端识别新的订单来源。

| 渠道 | 预约请求 | 订单来源编号 |
| --- | --- | --- |
| `tk` | `sourceCode=1` | 61 |
| `ins` | `sourceCode=2` | 63 |
| `yt` | `sourceCode=3` | 64 |
| `fb` | `sourceCode=4` | 62 |
| Google 或没有有效渠道和推荐码 | `sourceCode=5`，不带推荐码 | 8 |
| 只有有效推荐码 | 仅 `referralCode` | 6 |

广告衡量遵循浏览器 GPC 和站内退出偏好。GA 使用首次落地的门店，顾客后来切店不改写这次落地记录。实际下单使用最终选中的门店。

### 配置到店优惠

- `offers` 为活动数组。当前 `first50` 配在租户级，三家店通用。每条活动含 `code`、`enabled` 和 `content`，每种语言提供 `title`、`description`、`terms` 和 `priceNote`。页面按文本渲染，不解析日期、比例或金额。
- 租户活动可用 `storeIds` 限定门店标识。品牌入口可先展示租户活动。切到不适用门店时取消活动、清掉 `offer` 并提示顾客，保留其他推广参数。
- 门店 `offers` 同码条目整条覆盖租户活动。门店单独添加其他活动时，可通过该店链接直接访问。在门店 JSON 内加入以下字段即可让该店退出半价活动。

```json
{
  "offers": [{"code": "first50", "enabled": false}]
}
```

- 预约须知以语言为单位合并 `notices`，门店可单独覆盖 `note`、`policy`、`offlinePolicy`。线下活动采用 `offlinePolicy`。
- 有效活动只展示原价及到店核验说明。即使时段返回 Happy Time 价格，[支付展示规则](../src/ui/views/booking/presentation.js) 也会屏蔽优惠时段价格与预付。切换活动或门店时清除旧报价，活动不进入报价或支付。无效活动按普通页处理。

## 与 yl-book 的接口边界

- [预约接口](../src/api/portal-booking.js) 和登录接口保持原协议。按门店加载服务，选定后单人查询 `/slots/batch`，多人查询 `/slots/party`。需要时验证手机号、登录建号，再使用 `/create` 或 `/create/party`。到店活动不新增字段，不传折后金额，不改订单原价。
- **首单口径仍由门店核验。** 只带 `offer=first50` 的链接按 Google 归因。后台本站首单统计不计 Google 单，未必能直接用“是否首次本站预约”判断本活动。订单不会额外记录活动码。
- 普通预约沿用 `VITE_BOOKING_PREPAY`、接口可用性和时段条件。预付时仍传实际 `landingPath`、`platform`，由服务端报价，确认后按原流程支付。后台现有自动首单半价入口判断未扩展到 `/zyy` 等新路径。线上优惠与本次线下活动各自处理。
- 支付结果仍通过根路径回跳。保留原状态查询或放弃请求、等待时轮询及结果弹窗。收到状态后替换当前地址并清除 `payment`、`abandon`，降低刷新重复请求的风险。

## 后续接入管理端

1. 将静态的租户、门店、活动、须知、短信及渠道配置替换为管理端下发的数据。给门店标识建立到后台 `storeId` 的明确映射。
2. 开放第二个租户前，服务端须支持按租户解析和校验预约入口。当前 `customer.portal.booking-tenant-id`、账户租户、门店列表和缓存仍按单租户工作。还需核对跨租户同手机号、同名门店、短信同意、支付和凭证访问隔离。
3. 若要在后台核销或统计活动，另行设计活动标识、资格与核销协议。当前 URL 活动码只能触发展示，不能证明顾客符合优惠条件。
