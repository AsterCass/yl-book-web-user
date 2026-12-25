<template>

  <!-- 首页内嵌的预约区（不再跳转登录页）：门店/项目/雇员/可约时间均为免登录接口，
       只有最后点「立即预约」时才需要身份——未登录客户在此就地完成邮箱+手机双验证并自动登录。
       大小视图同一套两步流程（选内容 → 确认+联系方式），分区自上而下铺满整行、不分左右栏。
       风格沿用 WebPromo（.promo-* 为 WebPromo 内的全局类，可直接复用）。 -->
  <div id="promo-book" ref="rootEl" class="promo-block promo-block-alt pbook-root">
    <div class="promo-container">

      <h2 class="promo-h2 text-center">{{ $t('promo.booking_title') }}</h2>

      <!-- ===== 成功态 ===== -->
      <div v-if="created" class="pbook-card column items-center text-center q-pa-xl">
        <q-icon name="fa-regular fa-circle-check" size="3rem" class="promo-accent"/>
        <h3 class="pbook-success-title q-mt-md">{{ $t('booking.success_title') }}</h3>
        <!-- 没留邮箱就没有确认邮件、也没有取消链接：文案换成「致电门店取消」，别承诺发不出去的邮件 -->
        <div class="promo-muted q-mt-sm">
          {{ createdInfo.mail ? $t('booking.success_hint') : $t('booking.success_hint_no_email') }}
        </div>
        <!-- 同预约表单顶部的两条说明（2026-11-09）：实时可约 / 有特殊情况门店来电；取消与未到店规则。放在预约摘要上方，
             卡片整体居中，这两段左对齐 -->
        <div class="pbook-step-note row no-wrap items-start text-left">
          <q-icon name="fa-solid fa-circle-info" class="pbook-step-note-icon"/>
          <span>{{ $t('booking.step.note') }}</span>
        </div>
        <div class="pbook-step-note pbook-step-note-next row no-wrap items-start text-left">
          <q-icon name="fa-solid fa-calendar-xmark" class="pbook-step-note-icon"/>
          <span>{{ $t('booking.step.policy') }}</span>
        </div>
        <div class="pbook-summary q-mt-lg full-width">
          <div class="row justify-between q-my-xs">
            <div class="promo-muted">{{ $t('booking.field.store') }}</div>
            <div class="text-right">{{ createdInfo.storeName }}</div>
          </div>
          <div v-if="createdInfo.people > 1" class="row justify-between q-my-xs">
            <div class="promo-muted">{{ $t('booking.party.people') }}</div>
            <div class="text-right">{{ createdInfo.people }}</div>
          </div>
          <div class="row justify-between q-my-xs">
            <div class="promo-muted">{{ $t('booking.field.project') }}</div>
            <div class="text-right col-7" style="white-space: pre-line">{{ createdInfo.skillNames }}</div>
          </div>
          <div class="row justify-between q-my-xs">
            <div class="promo-muted">{{ $t('booking.field.time') }}</div>
            <div class="text-right">{{ formatDateTime(createdInfo.slot) }}</div>
          </div>
        </div>
        <div class="row justify-center q-gutter-md q-mt-lg">
          <button class="promo-book-btn pbook-btn-sm" @click="resetAll">
            {{ $t('booking.book_another') }}
          </button>
        </div>
      </div>

      <!-- ===== 预约表单：两步卡片（选内容 → 确认信息 + 联系方式） ===== -->
      <div v-else class="pbook-card q-pa-lg">

        <!-- 步骤指示（两步模式才有；单步模式下没有「步」可言） -->
        <div v-if="!singleStep" class="column items-center q-mb-md">
          <div class="row items-center justify-center">
            <template v-for="s in TOTAL_STEP" :key="s">
              <div class="pbook-step-dot row items-center justify-center"
                   :class="{'pbook-step-dot-active': step === s, 'pbook-step-dot-done': step > s}">
                <q-icon v-if="step > s" name="fa-solid fa-check" size=".65rem"/>
                <span v-else>{{ s }}</span>
              </div>
              <div v-if="s < TOTAL_STEP" class="pbook-step-line" :class="{'pbook-step-line-done': step > s}"/>
            </template>
          </div>
          <div class="pbook-step-title q-mt-sm">
            {{ step === 1 ? $t('booking.step.select') : $t('booking.step.confirm') }}
          </div>
          <!-- 两步都显示（标题下面）：时间实时可约、下单即同步到门店系统、有特殊情况门店会来电（2026-10-26） -->
          <div class="pbook-step-note row no-wrap items-start">
            <q-icon name="fa-solid fa-circle-info" class="pbook-step-note-icon"/>
            <span>{{ $t('booking.step.note') }}</span>
          </div>
          <!-- 取消与未到店规则（2026-11-09）：提前 1 小时取消、迟到 15 分钟未联系会被取消、有未到店记录的再约可能先收预付款 -->
          <div class="pbook-step-note pbook-step-note-next row no-wrap items-start">
            <q-icon name="fa-solid fa-calendar-xmark" class="pbook-step-note-icon"/>
            <span>{{ $t('booking.step.policy') }}</span>
          </div>
        </div>
        <!-- 单步模式（/sms 页）没有步骤标题，这两句说明照样放在卡片最上面 -->
        <template v-else>
          <div class="pbook-step-note row no-wrap items-start">
            <q-icon name="fa-solid fa-circle-info" class="pbook-step-note-icon"/>
            <span>{{ $t('booking.step.note') }}</span>
          </div>
          <div class="pbook-step-note pbook-step-note-next row no-wrap items-start q-mb-md">
            <q-icon name="fa-solid fa-calendar-xmark" class="pbook-step-note-icon"/>
            <span>{{ $t('booking.step.policy') }}</span>
          </div>
        </template>

        <!-- no-wrap 不能省：Quasar 的 .column 默认 flex-wrap: wrap，纵向 flex 一旦允许换行，每一列的宽度就由列里最宽的内容决定、
             不再受容器约束——项目名不换行（.pbook-skill-name），手机上一个长名字（如 Salt Detox Foot Therapy and Back Massage）
             就把这一列撑得比卡片还宽，门店卡片跟着一起出界，项目卡上的 max-width + 省略号也失效（2026-10-22） -->
        <div class="column no-wrap">

          <!-- ========== 第 1 步：选门店 / 项目 / 员工 / 时间 ========== -->
          <template v-if="showSelect">

            <!-- 门店 -->
            <div class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">1</div>
                <div>{{ $t('booking.step.store') }}</div>
              </div>
              <div v-if="loadingStores" class="row justify-center q-py-lg">
                <q-spinner-pie size="34px"/>
              </div>
              <div v-else-if="!storeList.length" class="pbook-placeholder">{{ $t('booking.no_store') }}</div>
              <template v-else>
                <!-- 定位自动选中的提示：让客户知道这不是他选的，且门店列表照常可点、随时能改 -->
                <div v-if="autoStoreHint" class="pbook-option-sub q-mb-xs row items-center no-wrap">
                  <q-icon name="fa-solid fa-location-crosshairs" size=".85rem" class="q-mr-xs promo-accent"/>
                  <div>{{ autoStoreHint }}</div>
                </div>
                <div class="column">
                  <div v-for="s in storeList" :key="s.id" class="pbook-option column q-my-xs"
                       :class="{'pbook-option-active': selectedStoreId === s.id}" @click="selectStore(s)">
                    <div class="row items-center no-wrap">
                      <q-icon name="fa-solid fa-store" size=".95rem" class="q-mr-sm promo-accent"/>
                      <div class="col pbook-option-name">{{ s.name }}</div>
                      <q-icon v-if="selectedStoreId === s.id" name="fa-solid fa-circle-check"
                              size="1rem" class="promo-accent q-ml-sm"/>
                    </div>
                    <div v-if="s.address" class="pbook-option-sub">{{ s.address }}</div>
                    <div v-if="s.phone" class="pbook-option-sub">{{ s.phone }}</div>
                  </div>
                </div>
              </template>
            </div>

            <!-- 人数（2026-11-04 团体预约）：选了门店才能选，选门店时默认 1 个人；1 ~ 4 个人单选。选了多人，下一步按人逐个选项目；
                 所有人同一时间开始、每人一张单、全成或全不成（后端 /slots/party、/create/party）。
                 卡片样式与门店 / 项目选项一致（.pbook-option），卡片上按人数画几个小人 -->
            <div class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">2</div>
                <div>{{ $t('booking.step.party') }}</div>
              </div>
              <div v-if="!selectedStoreId" class="pbook-placeholder">{{ $t('booking.need_store_first') }}</div>
              <template v-else>
                <div class="pbook-size-list">
                  <div v-for="n in PARTY_MAX" :key="n" class="pbook-option pbook-size column items-center"
                       :class="{'pbook-option-active': partySize === n}" @click="setPartySize(n)">
                    <div class="row no-wrap pbook-size-icons" :class="partySize === n ? 'promo-accent' : ''">
                      <q-icon v-for="i in n" :key="i" name="fa-solid fa-user" size=".8rem"/>
                    </div>
                    <div class="pbook-option-name pbook-size-name">
                      {{ n === 1 ? $t('booking.party.option_one') : $t('booking.party.option', {n}) }}
                    </div>
                  </div>
                </div>
              </template>
            </div>

            <!-- 项目（可多选；依赖门店：未选门店只给标题）。多人时上面的列表是「当前这位」的，下方前一个人 / 后一个人切换 -->
            <div ref="skillSecEl" class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">3</div>
                <div>{{ $t('booking.step.project') }}</div>
              </div>
              <div v-if="!selectedStoreId || !partySize" class="pbook-placeholder">{{ $t('booking.need_people_first') }}</div>
              <div v-else-if="loadingSkills" class="row justify-center q-py-lg">
                <q-spinner-pie size="34px"/>
              </div>
              <div v-else-if="!skillList.length" class="pbook-placeholder">{{ $t('booking.no_project') }}</div>
              <div v-else>
                <div v-if="isParty" class="pbook-person-now q-mb-sm">
                  {{ $t('booking.party.choosing', {n: currentPerson + 1, total: partySize}) }}
                </div>
                <!-- 项目通常十几二十个：弹性换行排布，一行塞不下自动换行，不再一个一行。
                     主服务在前；附加项目（后端 addonOnly，不能单独预约）另起一小段放在后面 -->
                <div class="pbook-skill-list">
                  <div v-for="sk in mainSkillList" :key="sk.id" class="pbook-option pbook-skill"
                       :class="{'pbook-option-active': selectedSkillIds.includes(sk.id)}" @click="toggleSkill(sk.id)">
                    <div class="row items-start no-wrap">
                      <q-icon :name="selectedSkillIds.includes(sk.id) ? 'task_alt' : 'panorama_fish_eye'"
                              size="1rem" class="q-mr-sm pbook-skill-icon"
                              :class="selectedSkillIds.includes(sk.id) ? 'promo-accent' : ''"/>
                      <div class="pbook-option-name pbook-skill-name">{{ sk.name }}</div>
                    </div>
                    <!-- 金额与时长同行，放在项目名称下方 -->
                    <div class="row items-center no-wrap pbook-skill-meta">
                      <div v-if="sk.serviceAmount != null" class="pbook-price q-mr-md">${{ sk.serviceAmount }}</div>
                      <div class="pbook-option-sub">{{ sk.consumeMinutes }} {{ $t('booking.minutes') }}</div>
                    </div>
                  </div>
                </div>
                <!-- 附加项目：只列「已选主服务能搭配」的那些，一个都没有时整段不出现——客户不用知道附加项目的搭配规则，
                     选了主服务，能加的就在这里。取消主服务时靠它才能选的附加项目会一起移除（见 toggleSkill）。
                     后端下单也校验这条规则 -->
                <template v-if="availableAddonSkillList.length">
                  <div class="pbook-addon-title q-mt-md">{{ $t('booking.addon_title') }}</div>
                  <div class="pbook-option-sub q-mb-xs">{{ $t('booking.addon_note') }}</div>
                  <div class="pbook-skill-list">
                    <div v-for="sk in availableAddonSkillList" :key="sk.id" class="pbook-option pbook-skill"
                         :class="{'pbook-option-active': selectedSkillIds.includes(sk.id)}" @click="toggleSkill(sk.id)">
                      <div class="row items-start no-wrap">
                        <q-icon :name="selectedSkillIds.includes(sk.id) ? 'task_alt' : 'panorama_fish_eye'"
                                size="1rem" class="q-mr-sm pbook-skill-icon"
                                :class="selectedSkillIds.includes(sk.id) ? 'promo-accent' : ''"/>
                        <div class="pbook-option-name pbook-skill-name">{{ sk.name }}</div>
                      </div>
                      <div class="row items-center no-wrap pbook-skill-meta">
                        <div v-if="sk.serviceAmount != null" class="pbook-price q-mr-md">${{ sk.serviceAmount }}</div>
                        <div class="pbook-option-sub">{{ sk.consumeMinutes }} {{ $t('booking.minutes') }}</div>
                      </div>
                    </div>
                  </div>
                </template>
                <div class="column items-end q-mt-sm pbook-option-sub">
                  <div>{{ $t('booking.total_minutes', {minutes: totalMinutes}) }}</div>
                  <div v-if="totalAmount != null">{{ $t('booking.total_amount', {amount: '$' + totalAmount}) }}</div>
                  <div>{{ $t(priceNoteKey) }}</div>
                </div>

                <!-- 多人：逐个人选项目，全部选完才能选时间。导航条两头是「前一个人 / 后一个人」，中间每位一个圆点
                     （实心 = 已选好，外圈 = 正在选，点圆点直接跳到那位）+ 已选好几位。按钮沿用选项卡片的样子；
                     当前这位已选好、后面还有人时「后一个人」用选中色，提示往下走 -->
                <div v-if="isParty" class="row items-center pbook-person-nav q-mt-md">
                  <button type="button" class="pbook-person-step row items-center no-wrap"
                          :disabled="currentPerson === 0" @click="goPerson(-1)">
                    <q-icon name="fa-solid fa-chevron-left" size=".7rem" class="q-mr-sm"/>
                    <span>{{ $t('booking.party.prev_person') }}</span>
                  </button>
                  <div class="column items-center pbook-person-progress">
                    <div class="row no-wrap pbook-person-dots">
                      <span v-for="(ids, mi) in memberSkillLists" :key="mi" class="pbook-person-dot"
                            :class="{'pbook-person-dot-done': ids.length > 0, 'pbook-person-dot-now': mi === currentPerson}"
                            :title="$t('booking.party.person', {n: mi + 1})" @click="goPerson(mi - currentPerson)"/>
                    </div>
                    <div class="pbook-option-sub q-mt-xs text-center">
                      {{ $t('booking.party.progress', {done: chosenCount, total: partySize}) }}
                    </div>
                  </div>
                  <button type="button" class="pbook-person-step row items-center no-wrap"
                          :class="{'pbook-person-step-go': selectedSkillIds.length > 0 && currentPerson < partySize - 1}"
                          :disabled="currentPerson >= partySize - 1" @click="goPerson(1)">
                    <span>{{ $t('booking.party.next_person') }}</span>
                    <q-icon name="fa-solid fa-chevron-right" size=".7rem" class="q-ml-sm"/>
                  </button>
                </div>
              </div>
            </div>

            <!-- 偏好员工一步已下线：客户端不再让顾客指定员工，下单不带 preferredStaffId（等同「不指定」）。
                 后端的 /portal/booking/staffs 与下单入参 preferredStaffId 均保留，要恢复只需把这一步加回来 -->

            <!-- 可约时间（依赖门店与项目） -->
            <div ref="timeSecEl" class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">4</div>
                <div>{{ $t('booking.step.time') }}</div>
              </div>
              <div v-if="!timeReady" class="pbook-placeholder">
                {{ isParty ? $t('booking.party.need_all') : $t('booking.need_project_first') }}
              </div>
              <template v-else>
                <!-- 挑时间之前先把已选项目摊开重述一遍：项目是多选，客户容易顺手点多了却没察觉，
                     而时长直接决定这一单占多长的时段、金额也跟着涨。明细 + 总时长 + 预估总价摆在这里，
                     多选了当场就能发现，点「修改」直接回项目分区调整 -->
                <div class="pbook-recap q-mb-md">
                  <div class="row items-center no-wrap">
                    <q-icon name="fa-solid fa-circle-info" size=".95rem" class="q-mr-sm pbook-recap-icon"/>
                    <div class="col pbook-recap-title">
                      {{ isParty ? $t('booking.party.recap_title', {people: partySize})
                        : $t('booking.recap_title', {count: chosenSkills.length}) }}
                    </div>
                    <div class="pbook-recap-edit q-ml-sm" @click="goEditSkills">{{ $t('booking.recap_edit') }}</div>
                  </div>
                  <template v-if="!isParty">
                    <div v-for="sk in chosenSkills" :key="sk.id" class="row items-baseline no-wrap pbook-recap-item">
                      <div class="col pbook-recap-name">
                        {{ sk.name }}
                        <span v-if="sk.addonOnly" class="pbook-addon-tag q-ml-xs">{{ $t('booking.addon_tag') }}</span>
                      </div>
                      <div v-if="sk.serviceAmount != null" class="pbook-price q-ml-md">${{ sk.serviceAmount }}</div>
                      <div class="pbook-option-sub q-ml-md">{{ sk.consumeMinutes }} {{ $t('booking.minutes') }}</div>
                    </div>
                  </template>
                  <!-- 团体：每位一行（项目 + 时长） -->
                  <template v-else>
                    <div v-for="(ids, mi) in memberSkillLists" :key="'g' + mi"
                         class="row items-baseline no-wrap pbook-recap-item">
                      <div class="col pbook-recap-name">{{ $t('booking.party.person', {n: mi + 1}) }}: {{ namesOf(ids) }}</div>
                      <div class="pbook-option-sub q-ml-md">{{ minutesOf(ids) }} {{ $t('booking.minutes') }}</div>
                    </div>
                  </template>
                  <div class="row items-center justify-between pbook-recap-total">
                    <div>{{ isParty ? '' : $t('booking.total_minutes', {minutes: totalMinutes}) }}</div>
                    <div v-if="groupTotalAmount != null">{{ $t('booking.total_amount', {amount: '$' + groupTotalAmount}) }}</div>
                  </div>
                  <div class="pbook-option-sub q-mt-xs">
                    <!-- 团体时每位的时长分开列了，「时长与总价合并计算」这句不适用 -->
                    <div v-if="!isParty">{{ chosenSkills.length > 1 ? $t('booking.recap_hint_multi') : $t('booking.recap_hint') }}</div>
                    <div v-if="groupTotalAmount != null">{{ $t(priceNoteKey) }}</div>
                  </div>
                </div>
                <div class="pbook-option-sub q-mb-sm">
                  <div>{{ $t('booking.time_note', {days: MAX_ADVANCE_DAYS}) }}</div>
                  <div v-if="isParty">{{ $t('booking.party.time_note') }}</div>
                  <div v-if="storeTimezoneName">{{ $t('booking.timezone_note', {zone: storeTimezoneName}) }}</div>
                </div>
                <div v-if="loadingSlots" class="row justify-center q-py-lg">
                  <q-spinner-pie size="34px"/>
                </div>
                <template v-else>
                  <!-- 整个 14 天窗口都排不下：这不是普通说明而是走不下去的死路（多半是项目选多了、
                       所需时长凑不出空档），用红字提示并给一个直接跳回项目分区的入口 -->
                  <!-- 团体：有人的项目根本排不了（如没有技师会做），每天都是空的，直接说是第几位 -->
                  <div v-if="slotIssues.length" class="pbook-placeholder pbook-warn">
                    <div v-for="(issue, ii) in slotIssues" :key="ii">
                      {{ $t('booking.party.issue', {n: issue.memberIndex + 1}) }}
                    </div>
                    <span class="pbook-warn-link" @click="goEditSkills">
                      {{ $t('booking.change_service') }}
                    </span>
                  </div>
                  <div v-else-if="noSlotInWindow" class="pbook-placeholder pbook-warn">
                    {{ isParty ? $t('booking.party.no_slot_range', {days: MAX_ADVANCE_DAYS})
                      : $t('booking.no_slot_range', {days: MAX_ADVANCE_DAYS}) }}
                    <span class="pbook-warn-link" @click="goEditSkills">
                      {{ $t('booking.change_service') }}
                    </span>
                  </div>
                  <template v-else>
                    <div ref="dateEl" class="row justify-center pbook-date-wrap">
                      <q-date class="pbook-date no-shadow bg-transparent" v-model="selectedDate" mask="YYYY-MM-DD"
                              minimal :options="dateOptions" :default-year-month="defaultYearMonth"
                              :navigation-min-year-month="navMinYearMonth"
                              :navigation-max-year-month="navMaxYearMonth"
                              @update:model-value="selectDate"/>
                    </div>
                    <div v-if="!selectedDate" class="pbook-placeholder">{{ $t('booking.pick_date_first') }}</div>
                    <div v-else-if="!slotList.length" class="pbook-placeholder">{{ $t('booking.no_slot') }}</div>
                    <div v-else class="row justify-center q-mt-sm">
                      <div v-for="slot in slotList" :key="slot" class="pbook-slot q-ma-xs"
                           :class="{'pbook-slot-active': selectedSlot === slot}" @click="selectSlot(slot)">
                        <!-- 只格式化显示：slot 本身仍是 'yyyy-MM-dd HH:mm'，下单原样提交 -->
                        {{ formatClock(slot.slice(11)) }}
                        <small v-if="happyPrices[slot] != null" class="block">Happy Time · ${{ money(happyPrices[slot]) }}</small>
                      </div>
                    </div>
                  </template>
                </template>
              </template>
            </div>

          </template>

          <!-- ========== 第 2 步：确认信息 + 联系方式 ========== -->
          <template v-if="showConfirm">

            <!-- 预约信息汇总 -->
            <div class="pbook-sec">
              <fieldset v-if="availableForPrepay" class="q-mb-md">
                <legend>{{ $t('booking.prepaid.method') }}</legend>
                <q-radio v-model="payOnline" :val="false" :label="$t('booking.prepaid.regular')"/>
                <q-radio v-model="payOnline" :val="true" :label="$t('booking.prepaid.online')"/>
              </fieldset>
              <!-- 到店活动沿用原价汇总，门店核验首单后只折一个项目。 -->
              <div v-if="showOffer && (!prepaidBookingEnabled || onlinePayment)" class="pbook-offer">
                <div class="pbook-offer-title">{{ $t('booking.offer.title') }}</div>
                <ul class="pbook-offer-list">
                  <li>{{ $t('booking.offer.days') }}</li>
                  <li>{{ $t('booking.offer.first') }}</li>
                  <li>{{ $t(prepaidBookingEnabled ? 'booking.offer.single' : 'booking.offer.in_store_single') }}</li>
                  <li>{{ $t(prepaidBookingEnabled ? 'booking.offer.amount' : 'booking.offer.in_store_amount') }}</li>
                </ul>
              </div>

              <div class="pbook-block-title row items-center">
                <div class="pbook-num">5</div>
                <div>{{ $t('booking.summary_title') }}</div>
              </div>
              <div class="pbook-summary">
                <div class="row justify-between items-start q-my-xs">
                  <div class="promo-muted">{{ $t('booking.field.store') }}</div>
                  <div class="text-right col-7">{{ selectedStoreName || '-' }}</div>
                </div>
                <template v-if="!isParty">
                  <div class="row justify-between items-start q-my-xs">
                    <div class="promo-muted">{{ $t('booking.field.project') }}</div>
                    <div class="text-right col-7">{{ selectedSkillNames || '-' }}</div>
                  </div>
                  <div class="row justify-between items-start q-my-xs">
                    <div class="promo-muted">{{ $t('booking.field.duration') }}</div>
                    <div class="text-right">{{ totalMinutes }} {{ $t('booking.minutes') }}</div>
                  </div>
                </template>
                <!-- 团体：人数 + 每位的项目与时长 -->
                <template v-else>
                  <div class="row justify-between items-start q-my-xs">
                    <div class="promo-muted">{{ $t('booking.party.people') }}</div>
                    <div class="text-right">{{ partySize }}</div>
                  </div>
                  <div v-for="(ids, mi) in memberSkillLists" :key="'m' + mi" class="row justify-between items-start q-my-xs">
                    <div class="promo-muted">{{ $t('booking.party.person', {n: mi + 1}) }}</div>
                    <div class="text-right col-7">
                      {{ namesOf(ids) || '-' }} ({{ minutesOf(ids) }} {{ $t('booking.minutes') }})
                    </div>
                  </div>
                </template>
                <div v-if="groupTotalAmount != null" class="row justify-between items-start q-my-xs">
                  <div class="promo-muted">{{ $t('booking.field.amount') }}</div>
                  <div class="text-right">${{ groupTotalAmount }}</div>
                </div>
                <div class="row justify-between items-start q-my-xs">
                  <div class="promo-muted">{{ $t('booking.field.time') }}</div>
                  <div class="text-right">{{ selectedSlot ? formatDateTime(selectedSlot) : '-' }}</div>
                </div>
              </div>

              <!-- 备注 -->
              <q-input v-model="inputRemark" dense outlined type="textarea" autogrow :maxlength="REMARK_MAX"
                       class="pbook-input q-mt-md" :label="$t('booking.field.remark')"/>
              <div class="pbook-option-sub q-mt-xs">{{ $t('booking.remark_hint') }}</div>
            </div>

            <!-- 联系方式（已登录客户只需确认手机号） -->
            <div class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">6</div>
                <div>{{ $t('booking.contact_title') }}</div>
              </div>

              <div class="pbook-option-sub q-mb-sm">{{ $t('booking.contact_hint') }}</div>

              <!-- 姓名：必填，下单即本单客户名并同步为账户昵称（后端可空只为兼容老页面——空则沿用账户昵称）。
                   老客户预填账户昵称，但建号时系统兜底生成的那种（邮箱前缀 / 手机号后 4 位）不预填，见 accountName -->
              <q-input v-model="inputName" dense outlined autocomplete="name" :maxlength="NAME_MAX"
                       class="pbook-input q-mt-md" :label="$t('booking.field.name')"/>
              <div class="pbook-option-sub q-mt-xs">{{ $t('booking.name_hint') }}</div>

              <!-- 手机号：客户身份以它为准（一号一账户），必填 + 短信验证。界面固定 +1，只填 10 位本地号码 -->
              <q-input v-model="inputPhone" dense outlined inputmode="numeric" :maxlength="PHONE_LEN"
                       class="pbook-input q-mt-md" :label="$t('booking.field.phone')" prefix="+1"/>
              <div class="pbook-option-sub q-mt-xs">{{ $t('booking.phone_hint') }}</div>
              <!-- 验证码是客户主动点按钮触发的一次性短信，不需要事先勾选同意；这里如实说明 -->
              <div class="pbook-option-sub q-mt-xs">{{ $t('booking.phone_otp_note') }}</div>

              <!-- 需要短信验证：未登录一律要验；已登录仅在号码与账户默认不一致时要验 -->
              <template v-if="needsPhoneCode">
                <div class="row items-center no-wrap q-mt-sm">
                  <q-input v-model="inputPhoneCode" dense outlined inputmode="numeric" :maxlength="CODE_LEN"
                           class="pbook-input col" :label="$t('booking.field.phone_code')"/>
                  <button class="pbook-code-btn q-ml-sm" :disabled="phoneCountdown > 0 || sendingPhoneCode"
                          @click="sendPhoneCode">
                    <q-spinner v-if="sendingPhoneCode" size=".9rem" class="q-mr-xs"/>
                    {{ phoneCountdown > 0 ? $t('booking.phone_code_resend_in', {s: phoneCountdown})
                    : $t('booking.phone_code_send') }}
                  </button>
                </div>
                <div class="pbook-option-sub q-mt-xs">{{ $t('booking.phone_verify_hint') }}</div>
              </template>

              <!-- 邮箱：必填但<b>不验证</b>（不发邮箱验证码）——确认邮件与取消链接都靠它，
                   没有邮箱客户就只能打电话取消。后端仍允许为空，这里是前端口径 -->
              <q-input v-model="inputEmail" dense outlined type="email" class="pbook-input q-mt-md"
                       :label="$t('booking.email')"/>
              <div class="pbook-option-sub q-mt-xs">{{ $t('booking.email_hint') }}</div>

              <!-- 短信同意：两个<b>相互独立、默认不勾</b>的复选框（A2P 10DLC 30923 Forced Consent 的整改）。
                   ⚠️ 两个都不勾也必须能正常下单——只要「不同意就不能用服务」，就还是 forced consent。
                   验证码不在这里收同意：它由客户自己点「发送验证码」触发，那一下就是同意本身。 -->
              <div class="pbook-consent q-mt-md q-px-md q-py-sm">

                <!-- ① 预约通知类短信（非营销） -->
                <div class="row items-start no-wrap q-mt-sm">
                  <q-checkbox v-model="smsNotifyConsent" dense size="xs" class="q-mr-sm"
                              checked-icon="task_alt" unchecked-icon="panorama_fish_eye"/>
                  <div class="col pbook-disclosure" style="cursor: pointer"
                       @click="smsNotifyConsent = !smsNotifyConsent">
                    {{ $t('booking.sms_notify_consent') }}
                  </div>
                </div>

                <!-- ② 营销类短信，与①完全独立 -->
                <div class="row items-start no-wrap q-mt-sm">
                  <q-checkbox v-model="marketingConsent" dense size="xs" class="q-mr-sm"
                              checked-icon="task_alt" unchecked-icon="panorama_fish_eye"/>
                  <div class="col pbook-disclosure" style="cursor: pointer"
                       @click="marketingConsent = !marketingConsent">
                    {{ $t('booking.marketing_consent') }}
                  </div>
                </div>

                <!-- 资费/退订/政策链接：两个勾选框共用的说明 -->
                <div class="pbook-disclosure q-mt-sm">
                  {{ $t('booking.sms_consent_terms') }}<span class="pbook-link"
                                                             @click="openPolicyTab('privacy')">{{ $t('policy.privacy') }}</span>{{ $t('policy.and') }}<span
                    class="pbook-link" @click="openPolicyTab('terms')">{{ $t('policy.terms') }}</span>{{ $t('booking.sms_disclosure_suffix') }}
                </div>
              </div>
            </div>

          </template>

        </div>

        <!-- 底部操作：两步模式为上一步/下一步/预约；单步模式只留一个提交按钮 -->
        <div ref="actionEl" class="row items-center q-mt-lg"
             :class="singleStep || step === 1 ? 'justify-center' : 'justify-between'">
          <button v-if="!singleStep && step > 1" class="promo-book-btn pbook-btn-sm pbook-btn-ghost"
                  :disabled="submitting" @click="toSelectStep">
            {{ $t('booking.prev') }}
          </button>
          <button v-if="!singleStep && step === 1" class="promo-book-btn pbook-btn-sm" @click="toConfirmStep">
            {{ $t('booking.next') }}
          </button>
          <button v-else class="promo-book-btn pbook-btn-sm" :disabled="submitting" @click="doBook">
            <q-spinner v-if="submitting" size="1rem" class="q-mr-sm"/>
            {{ availableForPrepay && payOnline ? $t('booking.prepaid.review') : $t('booking.book_now') }}
          </button>
        </div>

      </div>

    </div>

    <!-- 预约通知短信没勾时，点「立即预约」先问一次：同意并预约 / 不接受短信通知并预约。两个按钮都会下单——
         不勾也必须能预约（A2P 10DLC 30923 forced consent），这里只是把不勾的后果说清楚。
         「同意」= 把上面的勾选框勾上再提交，与手动勾选完全等价（记的文案版本一样），
         所以框里原样展示勾选框的文案与资费 / 退订说明，顾客是对着同一段话点的同意。点框外或按 Esc = 不预约 -->
    <q-dialog v-model="reviewOpen" :persistent="submitting">
      <div v-if="review" class="pbook-dialog column">
        <div class="pbook-dialog-title">{{ $t('booking.prepaid.' + review.quote.price.offer) }}</div>
        <p>{{ review.body.bookTimeStr }} · {{ review.store }} · {{ review.service }}</p>
        <strong>{{ $t('booking.prepaid.total', {amount: money(review.quote.price.payableAmount)}) }}</strong>
        <p>{{ $t(review.quote.freeCancellationOpen ? 'booking.prepaid.deadline' : 'booking.prepaid.deadline_passed', {time: review.quote.freeUntil}) }}</p>
        <p>{{ $t('booking.prepaid.terms', {refund: money(review.quote.lateRefund)}) }}</p>
        <a href="/terms" target="_blank" rel="noopener">{{ $t('policy.terms') }}</a>
        <q-checkbox v-model="consent" :label="$t('booking.prepaid.consent')"/>
        <button class="promo-book-btn" :disabled="!consent || submitting" @click="startCheckout">{{ $t('booking.prepaid.pay') }}</button>
        <q-btn flat :disable="submitting" @click="reviewOpen=false" :label="$t('booking.dialog_cancel')"/>
      </div>
    </q-dialog>
    <q-dialog v-model="receiptOpen">
      <div class="pbook-dialog column">
        <p>{{ $t('booking.prepaid.' + receiptState) }}</p>
        <q-btn v-if="receiptState==='waiting'" flat :label="$t('booking.prepaid.refresh')" @click="refreshReceipt(false)"/>
        <q-btn flat v-close-popup label="OK"/>
      </div>
    </q-dialog>
    <q-dialog v-model="smsPromptVisible">
      <div class="pbook-dialog column">
        <div class="pbook-dialog-title">{{ $t('booking.sms_prompt.title') }}</div>
        <div class="q-mt-sm">{{ $t('booking.sms_prompt.content') }}</div>
        <div class="pbook-dialog-quote q-mt-md q-px-md q-py-sm">{{ $t('booking.sms_notify_consent') }}</div>
        <div class="pbook-disclosure q-mt-sm">
          {{ $t('booking.sms_consent_terms') }}<span class="pbook-link"
                                                     @click="openPolicyTab('privacy')">{{ $t('policy.privacy') }}</span>{{ $t('policy.and') }}<span
            class="pbook-link" @click="openPolicyTab('terms')">{{ $t('policy.terms') }}</span>{{ $t('booking.sms_disclosure_suffix') }}
        </div>
        <button class="pbook-dialog-btn q-mt-lg" @click="answerSmsPrompt(true)">
          {{ $t('booking.sms_prompt.agree_and_book') }}
        </button>
        <button class="pbook-dialog-btn pbook-dialog-btn-ghost q-mt-sm" @click="answerSmsPrompt(false)">
          {{ $t('booking.sms_prompt.book_without') }}
        </button>
      </div>
    </q-dialog>
  </div>

</template>


<script setup>

import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from "vue";
import {useRouter} from "vue-router";
import {i18n} from "@/i18n/index.js";
import {useGlobalStateStore} from "@/utils/global-state.js";
import {notifyTopPositive, notifyTopWarning} from "@/utils/notification-tools.js";
import {checkIsMail, checkIsPhone} from "@/utils/format-check.js";
import {bookingAttributionParams} from "@/utils/landing-params.js";
import {prepaidBookingEnabled} from "@/constants/booking.js";
import {currentPosition, nearestStore} from "@/utils/store-geo.js";
import {formatClock, formatDateTime} from "@/utils/time-format.js";
import {TimezoneOptEnum} from "@/constants/enums/common.js";
import {
  prepaidQuote, prepaidCheckout, prepaidStatus,
  portalBookingCreate,
  portalBookingCreateParty,
  portalBookingSkills,
  portalBookingSlotsBatch,
  portalBookingSlotsParty,
  portalBookingStores
} from "@/api/portal-booking.js";
import {portalBookingLogin, portalMe, portalPhoneSendCode} from "@/api/portal-auth.js";
import {track, trackCustom} from "@/utils/pixel.js";
import {adsBookConversion, gaEvent, gaStore} from "@/utils/ga.js";

const t = i18n.global.t
const globalState = useGlobalStateStore()
const thisRouter = useRouter()

// 与后端 PortalBookingServiceImpl.MAX_ADVANCE_DAYS 对齐
const MAX_ADVANCE_DAYS = 14
const PHONE_LEN = 10
const CODE_LEN = 6
// 与后端 PortalCreateBookingParam.nickName 的 @Size(max = 50) 对齐
const NAME_MAX = 50
const REMARK_MAX = 200
// 验证码重发冷却（秒）；后端另有限流（邮箱 10 次/天，短信同号码 5 次/时）
const RESEND_COOLDOWN = 60
const TOTAL_STEP = 2
// 团体预约一次最多几个人（与后端 customer.portal.party-max-members 对齐）
const PARTY_MAX = 4
// 可约时间是限流最紧的接口（单 IP 30 次/时），改门店/项目后延迟合并再请求，避免连点多选打满额度
const SLOT_RELOAD_DELAY = 600

const rootEl = ref(null)
// 只给「选完上一项要自动滚过去」的分区留 ref
const skillSecEl = ref(null)
const timeSecEl = ref(null)
const dateEl = ref(null)
const actionEl = ref(null)

/**
 * 单步模式：把两步（选内容 → 确认 + 联系方式）铺成一页。
 * <p>
 * 给 /sms 页用——A2P 审核员打开链接就得看见短信同意的复选框；两步流程里它在第 2 步、
 * 要点五次才出现，审核员不会走完（这正是 30909「no opt-in is being collected on link」的由来）。
 * 首页仍用两步：分步对客户更友好，单步只是为了让同意区在同一页内直接可见。
 */
const props = defineProps({
  singleStep: {
    type: Boolean,
    default: false,
  },
  /**
   * 下单所在的页面渠道：'google' = Google 渠道（/google，以及没带 ?platform= / ?ref= 的首页，见 landing-params.js 的 homeChannel），
   * 下单固定记 Google 来源、不带推荐码；空 = 本站（带了落地参数的首页、/sms 页等），按 ?platform= / ?ref= 落地参数归因
   * （见 landing-params.js 的 bookingAttributionParams）
   */
  channel: {
    type: String,
    default: '',
  },
  /**
   * 是否展示本站活动（确认步骤顶上的「半价优惠须知」）。Google 落地页不参与本站活动，传 false
   */
  showOffer: {
    type: Boolean,
    default: true,
  },
})

const step = ref(1)
const submitting = ref(false)
const money = value => Number(value).toFixed(2)
const onlinePayment = ref(false)
const happyPrices = ref({})
const payOnline = ref(false)
const review = ref(null)
const reviewOpen = ref(false)
const consent = ref(false)
const receiptState = ref('waiting')
const receiptOpen = ref(false)
const availableForPrepay = computed(() => onlinePayment.value && !isParty.value
    && selectedSkillIds.value.length === 1 && (happyPrices.value[selectedSlot.value] != null || props.showOffer))
const priceNoteKey = computed(() => {
  if (!prepaidBookingEnabled && props.showOffer) return 'booking.offer.in_store_amount'
  return availableForPrepay.value ? 'booking.price_note' : 'booking.in_store_price_note'
})

async function startCheckout() {
  if (!review.value || !consent.value || submitting.value) return
  submitting.value = true
  try {
    const {body, quote, requestKey} = review.value
    const result = await prepaidCheckout({...body, requestKey, policyVersion: quote.policyVersion,
      expectedOffer: quote.price.offer, expectedAmount: quote.price.payableAmount})
    if (!result?.data?.data) return
    const {url, ref, state} = result.data.data
    if (url && new URL(url).origin === 'https://checkout.stripe.com') window.location.assign(url)
    else {
      receiptRef = ref
      reviewOpen.value = false
      showReceipt(state)
    }
  } finally {
    submitting.value = false
  }
}

let receiptRef
let receiptTimer
let receiptAttempts = 0
function showReceipt(state) {
  receiptState.value = state === 'PAID' ? 'paid' : state === 'EXPIRED' ? 'expired' :
      state?.startsWith('REFUND') ? 'cancelled' : 'waiting'
  receiptOpen.value = true
}
async function refreshReceipt(abandon) {
  if (!receiptRef) return
  clearTimeout(receiptTimer)
  const res = await prepaidStatus(receiptRef, abandon)
  if (!res?.data?.data) return
  showReceipt(res.data.data)
  if (receiptState.value === 'waiting' && receiptAttempts++ < 8)
    receiptTimer = setTimeout(() => { if (receiptOpen.value) refreshReceipt(false) }, 2500)
}
onMounted(() => {
  const query = thisRouter.currentRoute.value.query
  if (typeof query.payment === 'string') {
    receiptRef = query.payment
    receiptOpen.value = true
    refreshReceipt(query.abandon === '1')
  }
})
onBeforeUnmount(() => clearTimeout(receiptTimer))

const created = ref(false)
const createdInfo = ref({storeName: '', skillNames: '', slot: '', people: 1})

const storeList = ref([])
const skillList = ref([])
// 未来 14 天可约时间：dateStr -> ['yyyy-MM-dd HH:mm']，一次拉整窗，无时间的日期在日历上置灰
const slotsByDate = ref({})

const loadingStores = ref(false)
const loadingSkills = ref(false)
const loadingSlots = ref(false)

const selectedStoreId = ref("")
// 按定位自动选中的门店提示（"已按您的位置选择 XX（约 X km）"）；客户改选其它门店即消失
const autoStoreHint = ref("")
// 定位只在首次点 Book now 时尝试一次：失败/拒绝不重试，免得反复打扰
let autoPickTried = false
// 首页门店卡片点「预约」时带来的电话：门店列表还没回来就先记下，列表到达后补选（见 pickStoreByPhone）
let pendingStorePhone = ""
// 每一位的项目（2026-11-04 团体预约）：单人时只有一项；currentPerson = 项目列表当前在给第几位选（0 起）。
// selectedSkillIds 指向当前这位的数组——项目分区的勾选、附加项目规则、小计都按它，原有单人逻辑不用改
const memberSkills = ref([[]])
const currentPerson = ref(0)
const selectedSkillIds = computed(() => memberSkills.value[currentPerson.value] || [])
// 本门店是否已上报过「首次选中项目」埋点（ServiceSelected）：每家门店只报一次，换门店 / 重新预约时重置。
// 原先它挂在「首次加载员工列表」的条件里顺带触发，偏好员工一步下线后单独用这个标记保持同样的口径
let serviceSelectedTracked = false
const selectedDate = ref("")
const selectedSlot = ref("")
// 团体预约（2026-11-04）：一共几位（1 ~ PARTY_MAX）；0 = 还没选（没选门店时），选了门店默认 1
const partySize = ref(0)
// 团体可约时间里让整组无解的成员级问题（[{memberIndex, code}]），有就提示是第几位
const slotIssues = ref([])

const inputName = ref("")
const inputEmail = ref("")
const inputPhone = ref("")
const inputPhoneCode = ref("")
const inputRemark = ref("")
const marketingConsent = ref(false)
// 预约通知类短信同意（非营销）：默认不勾，不勾也能下单——只是收不到短信通知
const smsNotifyConsent = ref(false)
// 预约通知短信没勾时点「立即预约」弹出的确认框
const smsPromptVisible = ref(false)

const sendingPhoneCode = ref(false)
const phoneCountdown = ref(0)
let phoneTimer = null
let slotTimer = null

const isLoggedIn = computed(() => !!globalState.userData)
const accountMail = computed(() => globalState.userData ? globalState.userData.mail : '')
// 账户昵称，用于预填姓名。建号时没填姓名的账户，昵称是系统兜底生成的（邮箱前缀，无邮箱取手机号后 4 位，
// 同后端 PortalAuthServiceImpl.defaultNickName）——那不是名字，不预填，留空让客户自己填（下单即同步为账户昵称）
const accountName = computed(() => {
  const user = globalState.userData
  const name = user && user.nickName ? user.nickName.trim() : ''
  if (!name) {
    return ''
  }
  const mail = user.mail || ''
  const at = mail.indexOf('@')
  const phone = normalizeNational(user.phone)
  const generated = (at > 0 && name === mail.slice(0, at)) || (phone.length > 4 && name === phone.slice(-4))
  return generated ? '' : name
})
// 账户上的营销短信同意（后端 PortalUserDto.smsMarketingConsent，0/1）
const accountSmsConsent = computed(() => !!(globalState.userData && globalState.userData.smsMarketingConsent === 1))
// 账户上的「预约通知短信」同意（PortalUserDto.smsNotifyConsent，0/1）
const accountSmsNotifyConsent = computed(() => !!(globalState.userData && globalState.userData.smsNotifyConsent === 1))

// 账号默认手机号（10 位本地号码口径；历史数据可能带国家码 1）
const accountPhoneNational = computed(() => normalizeNational(
    globalState.userData ? globalState.userData.phone : ''))

// 要不要短信验证：未登录，或填的号码 ≠ 当前会话账户的号码——两种都要验，
// 因为手机号就是账号，换号码等于换一个账号登录（不是给当前账户改绑号码）
const needsPhoneCode = computed(() =>
    !isLoggedIn.value || !accountPhoneNational.value || accountPhoneNational.value !== inputPhone.value)

const showSelect = computed(() => props.singleStep || step.value === 1)
const showConfirm = computed(() => props.singleStep || step.value === 2)
const isParty = computed(() => partySize.value > 1)
// 每一位的项目，下单与查可约时间都按它
const memberSkillLists = computed(() => memberSkills.value.slice(0, partySize.value))
// 已经选好项目的人数；全部选好才能选时间
const chosenCount = computed(() => memberSkillLists.value.filter(ids => ids.length > 0).length)
const allChosen = computed(() => chosenCount.value === partySize.value)
// 选时间的前置条件：门店 + 人数 + 每一位都至少一个项目（偏好员工一步已下线）
const timeReady = computed(() => !!selectedStoreId.value && partySize.value > 0 && allChosen.value)

const slotList = computed(() => selectedDate.value ? (slotsByDate.value[selectedDate.value] || []) : [])
const noSlotInWindow = computed(() => {
  const days = Object.keys(slotsByDate.value)
  return days.length > 0 && days.every(d => !slotsByDate.value[d].length)
})

const selectedStore = computed(() => storeList.value.find(s => s.id === selectedStoreId.value))
const selectedStoreName = computed(() => selectedStore.value ? selectedStore.value.name : '')
// 主服务 / 附加项目分组（后端 PortalSkillDto.addonOnly；老后端没有这个字段时全部按主服务处理）
const mainSkillList = computed(() => skillList.value.filter(sk => !sk.addonOnly))
const addonSkillList = computed(() => skillList.value.filter(sk => !!sk.addonOnly))
// 当前可选的附加项目：已选主服务能搭配的那些；页面只展示这些，一个都没有时附加项目整段不出现
const availableAddonSkillList = computed(() => addonSkillList.value.filter(sk => addonEnabled(sk)))
// 已选项目按「主服务在前、附加在后」排：重述卡与汇总里附加项目紧跟在它搭配的主服务后面
const chosenSkills = computed(() => [...mainSkillList.value, ...addonSkillList.value]
    .filter(sk => selectedSkillIds.value.includes(sk.id)))
const totalMinutes = computed(() => chosenSkills.value.reduce((sum, sk) => sum + (sk.consumeMinutes || 0), 0))
const selectedSkillNames = computed(() => chosenSkills.value.map(sk => sk.name).join(', '))

// 某一位的项目（按「主服务在前、附加在后」）、名称串、时长合计
function skillsOf(ids) {
  return [...mainSkillList.value, ...addonSkillList.value].filter(sk => ids.includes(sk.id))
}

function namesOf(ids) {
  return skillsOf(ids).map(sk => sk.name).join(', ')
}

function minutesOf(ids) {
  return skillsOf(ids).reduce((sum, sk) => sum + (sk.consumeMinutes || 0), 0)
}

// 整组预估总价（单人时就是 totalAmount）：仅累加已配置金额的项目
const groupTotalAmount = computed(() => {
  const priced = memberSkillLists.value.flatMap(ids => skillsOf(ids)).filter(sk => sk.serviceAmount != null)
  if (!priced.length) {
    return null
  }
  return Math.round(priced.reduce((acc, sk) => acc + Number(sk.serviceAmount), 0) * 100) / 100
})

// 预估总价：仅累加已配置金额的项目；两位小数取整规避浮点误差
const totalAmount = computed(() => {
  const priced = chosenSkills.value.filter(sk => sk.serviceAmount != null)
  if (!priced.length) {
    return null
  }
  return Math.round(priced.reduce((acc, sk) => acc + Number(sk.serviceAmount), 0) * 100) / 100
})

const storeTimezoneName = computed(() => {
  const tz = selectedStore.value ? selectedStore.value.timezone : ''
  if (!tz) {
    return ''
  }
  const item = TimezoneOptEnum.fromCode(tz)
  return item ? t(item.name) : tz
})

// 手机号仅数字：输入/粘贴即净化，所见即所发
watch(inputPhone, (val) => {
  const cleaned = (val || '').replace(/\D/g, '').slice(0, PHONE_LEN)
  if (cleaned !== val) {
    inputPhone.value = cleaned
  }
})

// 门店/项目变化 → 已拉的可约时间失效；满足前置条件则延迟合并后重拉
watch([selectedStoreId, memberSkills, timeReady, partySize], scheduleSlotReload, {deep: true})

onMounted(() => {
  loadStores()
  // 有本地登录态就先按缓存预填手机号与邮箱（号码与账号默认一致即免短信验证），再跟服务端核一次；
  // 两个短信勾选框只按服务端返回的回填（见 prefillFromAccount）
  prefillFromAccount(false)
  syncAccount()
})

/**
 * 有 token 就静默核一次账户信息：<b>客户不需要理解「登录」这件事</b>——
 * 会话有效就把最新手机号自动填好、跳过验证；会话失效（拦截器会清掉本地登录态、公开页不跳登录页）
 * 则表单自动露出「邮箱 + 手机号验证」，照常预约、提交时自动登录。
 */
function syncAccount() {
  if (!globalState.loginToken) {
    return
  }
  portalMe().then(res => {
    if (!res || !res.data || !res.data.data) {
      return
    }
    globalState.updateUserData(res.data.data)
    prefillFromAccount()
  })
}

/**
 * 从账户预填联系方式：姓名（系统兜底生成的昵称除外）+ 手机号（与账号默认一致即免短信验证）
 * + 邮箱（上次留过就自动填上，可改可清空）。
 *
 * @param withConsent 是否连两个短信勾选框一起回填。只在拿到服务端刚返回的账户信息时传 true：
 *                    后端只有「同意的是当前版本文案」才给 1，浏览器缓存的账户信息可能是文案升级前存的（那时算同意），
 *                    按缓存把框预先勾上再提交，就成了对新文案的默认勾选
 */
function prefillFromAccount(withConsent = true) {
  inputName.value = accountName.value
  inputPhone.value = accountPhoneNational.value.slice(0, PHONE_LEN)
  inputEmail.value = accountMail.value || ""
  if (withConsent) {
    // 两类短信同意：回填账户上的现值，客户每次预约都能改（改了下单即生效）
    marketingConsent.value = accountSmsConsent.value
    smsNotifyConsent.value = accountSmsNotifyConsent.value
  }
}

onBeforeUnmount(() => {
  clearTimer(phoneTimer)
  if (slotTimer) {
    clearTimeout(slotTimer)
  }
})

function normalizeNational(p) {
  const digits = (p || '').replace(/\D/g, '')
  return digits.length === 11 && digits.startsWith('1') ? digits.slice(1) : digits
}

// 窗口内所有日期（升序）：批量结果每天必有一条（空数组 = 当天不可约）
const windowDates = computed(() => Object.keys(slotsByDate.value).sort())

// 第一个有可约时间的日期：日历默认就翻到它所在的月份——
// 今天不可约（如 8/31 已约满）而 9/1 可约时，直接展示 9 月，省得客户以为整月都没时间
const firstAvailableDate = computed(() => windowDates.value.find(d => (slotsByDate.value[d] || []).length) || '')

// q-date 的年月格式为 YYYY/MM
const defaultYearMonth = computed(() => toYearMonth(firstAvailableDate.value))

// 导航范围收敛到可约窗口（今天 ~ 今天 + 14 天），避免客户翻到没有任何数据的月份
const navMinYearMonth = computed(() => toYearMonth(windowDates.value[0]))
const navMaxYearMonth = computed(() => toYearMonth(windowDates.value[windowDates.value.length - 1]))

function toYearMonth(dateStr) {
  return dateStr ? dateStr.slice(0, 7).replace('-', '/') : undefined
}

// q-date 的 options 回调固定收到 YYYY/MM/DD；可点日期 = 批量结果中当天有可约时间
function dateOptions(dateStr) {
  const slots = slotsByDate.value[dateStr.replace(/\//g, '-')]
  return !!(slots && slots.length)
}

function loadStores() {
  loadingStores.value = true
  portalBookingStores().then(res => {
    loadingStores.value = false
    if (!res || !res.data || !res.data.data) {
      return
    }
    storeList.value = res.data.data
    // 门店列表回来之前客户就点了首页门店卡片：这里把那次选择补上
    if (pendingStorePhone) {
      pickStoreByPhone(pendingStorePhone)
    }
  })
}

/**
 * 按电话号码选中门店（首页「Our Locations」点某家店时调用）。
 * <p>
 * 用电话而不是名称/地址匹配：各店对外名称可能完全相同（现网两家店都叫同一个名字），
 * 地址写法两边也有差异；电话归一化（去非数字、去美加国码）后是唯一可靠的键。
 * 门店列表接口对客返回的电话优先是 AI 电话，与首页配置里公布的号码是同一个。
 * <p>
 * 列表还没加载完就先记下号码、等 {@link loadStores} 回来再选；匹配不到就什么都不做，
 * 客户照常自己选门店。
 */
function pickStoreByPhone(phone) {
  const key = normalizeNational(phone)
  // 必须是完整的 10 位号码：库里存在 "123" 这种测试数据，位数不足时比对容易误命中
  if (key.length !== 10) {
    return
  }
  if (!storeList.value.length) {
    pendingStorePhone = phone
    return
  }
  pendingStorePhone = ""
  const matched = storeList.value.find(s => normalizeNational(s.phone) === key)
  // 点的就是当前已选门店：什么都不做——applyStore 会重置项目/员工/时间，不该因为再点一次就清空
  if (!matched || selectedStoreId.value === matched.id) {
    return
  }
  applyStore(matched)
  // 客户明确点了某家店：清掉按定位自动选择的提示，也不必再去问定位权限
  autoStoreHint.value = ""
  autoPickTried = true
}

/**
 * 选中门店并重置下游选择（项目/时间）。<b>不滚动</b>——自动选门店时不能把正在看首页的客户拽走。
 */
function applyStore(s) {
  selectedStoreId.value = s.id
  // 各店项目不同：人数保留（第一次选门店默认 1 个人），每一位的项目清空，回到第 1 位
  if (!partySize.value) {
    partySize.value = 1
  }
  memberSkills.value = memberSkills.value.map(() => [])
  currentPerson.value = 0
  selectedDate.value = ""
  skillList.value = []
  serviceSelectedTracked = false
  loadSkills()
}

/**
 * 点「Book now」时尝试按定位自动选最近门店（纯前端：坐标来自 home-content.js，见 utils/store-geo.js）。
 * <p>
 * 只在「客户还没手动选过门店」且「本次会话没试过」时执行；不支持定位 / 用户拒绝 / 超时 /
 * 门店匹配不到坐标 / 最近的也在 50km 外——<b>任何一种情况都静默放弃</b>，回到客户自己选门店的原有流程。
 * 定位结果只在内存里用一次：不写 localStorage、不上送后端。
 */
async function tryAutoPickStore() {
  if (autoPickTried || selectedStoreId.value) {
    return
  }
  autoPickTried = true
  const pos = await currentPosition()
  // 定位要 1~3 秒：期间客户可能已经自己选了门店，那就以他的选择为准
  if (!pos || selectedStoreId.value || !storeList.value.length) {
    return
  }
  const best = nearestStore(storeList.value, pos)
  if (!best) {
    return
  }
  applyStore(best.store)
  autoStoreHint.value = t('booking.auto_store_hint', {name: best.store.name, distance: formatDistance(best.km)})
}

/**
 * 距离展示：中文用公里，英文用英里（面向美国客户）。
 */
function formatDistance(km) {
  return i18n.global.locale.value === 'zh'
      ? `${km.toFixed(1)} 公里`
      : `${(km * 0.621371).toFixed(1)} mi`
}

// 列表请求序号：客户快速连点（换门店/改项目）会并发多个请求，回来的顺序不保证——
// 只认最后一次发出的那个，丢弃过期响应，免得列表和当前选择对不上
let skillReqSeq = 0
let slotReqSeq = 0

function loadSkills() {
  const seq = ++skillReqSeq
  loadingSkills.value = true
  skillList.value = []
  portalBookingSkills({storeId: selectedStoreId.value}).then(res => {
    if (seq !== skillReqSeq) {
      return
    }
    loadingSkills.value = false
    if (!res || !res.data || !res.data.data) {
      return
    }
    skillList.value = res.data.data
  })
}

/**
 * 条件变化后重拉整窗可约时间：先清空旧结果，再延迟 SLOT_RELOAD_DELAY 合并请求
 * （多选项目时连点会触发多次，合并成一次，省着点用后端 30 次/时的额度）。
 */
function scheduleSlotReload() {
  onlinePayment.value = false
  happyPrices.value = {}
  slotsByDate.value = {}
  slotIssues.value = []
  selectedSlot.value = ""
  if (slotTimer) {
    clearTimeout(slotTimer)
    slotTimer = null
  }
  if (!timeReady.value) {
    loadingSlots.value = false
    return
  }
  loadingSlots.value = true
  slotTimer = setTimeout(loadSlotsBatch, SLOT_RELOAD_DELAY)
}

function loadSlotsBatch() {
  slotTimer = null
  const seq = ++slotReqSeq
  loadingSlots.value = true
  // 单人照旧走 /slots/batch；两位及以上走 /slots/party（整组同时开始的时刻），两者返回的每天结构相同
  const party = isParty.value
  const request = party
      ? portalBookingSlotsParty({
        storeId: selectedStoreId.value,
        memberList: memberSkillLists.value.map(ids => ({skillIdList: ids})),
      })
      : portalBookingSlotsBatch({
        storeId: selectedStoreId.value,
        skillIdList: selectedSkillIds.value,
      })
  request.then(res => {
    if (seq !== slotReqSeq) {
      return
    }
    loadingSlots.value = false
    if (!res || !res.data || !res.data.data) {
      return
    }
    const days = party ? (res.data.data.dayList || []) : res.data.data
    slotIssues.value = party ? (res.data.data.memberIssueList || []) : []
    onlinePayment.value = prepaidBookingEnabled && !party && days.some(day => day.onlinePayment)
    happyPrices.value = onlinePayment.value ? Object.assign({}, ...days.map(day => day.happyTimePrices || {})) : {}
    const map = {}
    for (const day of days) {
      map[day.dateStr] = day.slotList || []
    }
    slotsByDate.value = map
    // 改过条件后原选中日期可能已不可约：清空，避免停在置灰日期上
    if (selectedDate.value && !(map[selectedDate.value] || []).length) {
      selectedDate.value = ""
    }
  })
}

// 系统设了「减少动态效果」就直接跳，不做平滑滚动
function scrollBehavior() {
  return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
}

// 选完一项自动滚到下一项（默认滚到视口中间）。单步模式不滚：内容本就在一页里，再滚只会把人晃来晃去
function scrollTo(el, block = 'center') {
  if (!el || props.singleStep) {
    return
  }
  nextTick(() => el.scrollIntoView({behavior: scrollBehavior(), block}))
}

function selectStore(s) {
  if (selectedStoreId.value !== s.id) {
    applyStore(s)
    // 手动选门店 = 客户自己的决定，清掉自动选择的提示
    autoStoreHint.value = ""
    trackCustom('StoreSelected')
    // GA4 预约步骤事件（2026-11-19）：与上面的 Meta 事件同一时机；都会自动带上 index.html 里 set 的 store / ads
    gaEvent('select_store')
  }
  scrollTo(skillSecEl.value)
}

/**
 * 附加项目现在能不能选：它可搭配的主服务里至少有一个已选中。后端的 addonMainSkillIds 已裁剪到本目录可见的项目，
 * 这里只看已选集合即可。
 */
function addonEnabled(sk) {
  return (sk.addonMainSkillIds || []).some(id => selectedSkillIds.value.includes(id))
}

// 附加项目可搭配的主服务名，用 / 连接（提示文案用）
function addonMainNames(sk) {
  return (sk.addonMainSkillIds || [])
      .map(id => skillList.value.find(x => x.id === id))
      .filter(Boolean)
      .map(x => x.name)
      .join(' / ')
}

// 已选的附加项目里，搭配的主服务已经不在已选集合里的那些
function orphanAddons() {
  return addonSkillList.value.filter(sk => selectedSkillIds.value.includes(sk.id) && !addonEnabled(sk))
}

function toggleSkill(id) {
  const wasEmpty = !selectedSkillIds.value.length
  const idx = selectedSkillIds.value.indexOf(id)
  const skill = skillList.value.find(sk => sk.id === id)
  if (idx >= 0) {
    selectedSkillIds.value.splice(idx, 1)
    // 取消的是主服务：靠它才能选的附加项目一起移除，并告诉客户移掉了什么（只剩附加项目的单后端会拒绝）
    const orphans = orphanAddons()
    if (orphans.length) {
      orphans.forEach(sk => selectedSkillIds.value.splice(selectedSkillIds.value.indexOf(sk.id), 1))
      notifyTopWarning(t('booking.addon_removed', {names: orphans.map(sk => sk.name).join(', ')}))
    }
  } else {
    // 附加项目要先选它可搭配的主服务：页面只列能选的，这里是兜底，顺便说清先选哪个
    if (skill && skill.addonOnly && !addonEnabled(skill)) {
      notifyTopWarning(t('booking.addon_need_main', {name: skill.name, main: addonMainNames(skill)}))
      return
    }
    selectedSkillIds.value.push(id)
  }
  // 每家门店首次选中项目时上报一次（口径同偏好员工一步下线前）
  if (selectedSkillIds.value.length && !serviceSelectedTracked) {
    serviceSelectedTracked = true
    trackCustom('ServiceSelected')
    gaEvent('select_service')
  }
  // 绝大多数客户只约一个项目：首次选中就滚到下一步（选时间）；之后再加选/取消不打断（项目仍可多选）。
  // 多人时要等所有人都选好了才滚过去，否则停在这里让客户点「后一个人」
  if (wasEmpty && selectedSkillIds.value.length && allChosen.value) {
    scrollTo(timeSecEl.value)
  }
}

/**
 * 选人数（1 ~ PARTY_MAX，单选）：多出来的人项目为空、等客户逐个选；减人时去掉后面几位，当前位超出就回到最后一位。
 */
function setPartySize(n) {
  if (n === partySize.value) {
    return
  }
  partySize.value = n
  while (memberSkills.value.length < n) {
    memberSkills.value.push([])
  }
  memberSkills.value.splice(n)
  if (currentPerson.value > n - 1) {
    currentPerson.value = n - 1
  }
  if (n > 1) {
    trackCustom('PartySizeChanged', {size: n})
    gaEvent('select_party_size', {size: n})
  }
}

// 前一个人 / 后一个人：切换项目列表在给谁选，并滚回项目分区顶部（列表很长，按钮在最下面）
function goPerson(delta) {
  const next = currentPerson.value + delta
  if (delta === 0 || next < 0 || next >= partySize.value) {
    return
  }
  currentPerson.value = next
  const el = skillSecEl.value
  if (el) {
    el.scrollIntoView({behavior: scrollBehavior(), block: 'start'})
  }
}

// 某一位已选的附加项目里，搭配的主服务不在他已选集合里的那些
function orphansOf(ids) {
  return addonSkillList.value.filter(sk => ids.includes(sk.id)
      && !(sk.addonMainSkillIds || []).some(mid => ids.includes(mid)))
}

/**
 * 点了某一天：清掉已选的时间，并把日历滚到视口顶部，日历和下面这一天的时间列表尽量一屏看全（手机上尤其明显）。
 * 再点一次已选中的日期是取消选择（q-date 传 null），这时不滚。
 */
function selectDate(date) {
  selectedSlot.value = ''
  if (date) {
    scrollTo(dateEl.value, 'start')
  }
}

function selectSlot(slot) {
  selectedSlot.value = slot
  trackCustom('DateSelected')
  // Meta 那边叫 DateSelected，实际是选中了某个开始时间（日期 + 时刻），GA 按实际叫 select_time
  gaEvent('select_time')
  scrollTo(actionEl.value)
}

/**
 * 选时间处的「修改」：跳回项目分区改选。客户主动点的，<b>单步模式下也滚</b>——
 * 与 scrollTo（选完自动滚，单步模式里只会把人晃来晃去，故直接跳过）不是一回事。
 */
function goEditSkills() {
  const el = skillSecEl.value
  if (el) {
    el.scrollIntoView({behavior: scrollBehavior(), block: 'center'})
  }
}

function openPolicyTab(type) {
  const target = thisRouter.resolve({name: type === 'terms' ? 'policyTerms' : 'policyPrivacy'})
  window.open(target.href, '_blank')
}


function sendPhoneCode() {
  if (!checkIsPhone(inputPhone.value)) {
    notifyTopWarning(t('booking.phone_invalid'))
    return
  }
  sendingPhoneCode.value = true
  portalPhoneSendCode({phone: '1' + inputPhone.value}).then(res => {
    sendingPhoneCode.value = false
    if (!res) {
      return
    }
    notifyTopPositive(t('booking.phone_code_sent'))
    // GA4（2026-11-19）：验证码确实发出去了才算（号码不合法、发送失败都不算）
    gaEvent('send_verification_code')
    phoneTimer = startCountdown(phoneCountdown, phoneTimer)
  })
}

function startCountdown(counter, timer) {
  clearTimer(timer)
  counter.value = RESEND_COOLDOWN
  const handle = setInterval(() => {
    counter.value--
    if (counter.value <= 0) {
      clearInterval(handle)
    }
  }, 1000)
  return handle
}

function clearTimer(timer) {
  if (timer) {
    clearInterval(timer)
  }
}

// 小视图第 1 步 -> 第 2 步：选择项齐了才放行
function toConfirmStep() {
  if (!checkSelections()) {
    return
  }
  step.value = 2
  jumpToSelf()
}

// 第 2 步 -> 第 1 步：同样跳回预约区顶部（第 1 步很长，不跳会停在中间某处）
function toSelectStep() {
  step.value = 1
  jumpToSelf()
}

function checkSelections() {
  if (!selectedStoreId.value) {
    notifyTopWarning(t('booking.pick_store'))
    return false
  }
  // 每一位都至少一个项目；没选的那位直接切过去，客户回到项目分区就是他
  const lists = memberSkillLists.value.length ? memberSkillLists.value : [[]]
  for (let i = 0; i < lists.length; i++) {
    if (!lists[i].length) {
      currentPerson.value = i
      notifyTopWarning(isParty.value ? t('booking.party.pick_project', {n: i + 1}) : t('booking.pick_project'))
      return false
    }
    // 兜底：已选的附加项目都得有搭配的主服务在（正常交互下 toggleSkill 已保证，后端也会拒绝）
    const orphan = orphansOf(lists[i])[0]
    if (orphan) {
      currentPerson.value = i
      notifyTopWarning(t('booking.addon_need_main', {name: orphan.name, main: addonMainNames(orphan)}))
      return false
    }
  }
  if (!selectedSlot.value) {
    notifyTopWarning(t('booking.pick_time'))
    return false
  }
  return true
}

function checkContact() {
  // 姓名必填，只要求非空白、不限字符：真实姓名里有空格、连字符、撇号，checkName / checkNickName 那套会误拦
  const name = inputName.value.trim()
  if (!name) {
    notifyTopWarning(t('booking.name_required'))
    return false
  }
  // maxlength 只拦键入，挡不住预填（账户昵称最长 100）
  if (name.length > NAME_MAX) {
    notifyTopWarning(t('booking.name_too_long', {max: NAME_MAX}))
    return false
  }
  // 邮箱必填、但不做验证码验证：确认邮件与取消链接都要用它
  if (!inputEmail.value) {
    notifyTopWarning(t('booking.email_required'))
    return false
  }
  if (!checkIsMail(inputEmail.value)) {
    notifyTopWarning(t('booking.email_invalid'))
    return false
  }
  if (!checkIsPhone(inputPhone.value)) {
    notifyTopWarning(t('booking.phone_invalid'))
    return false
  }
  if (needsPhoneCode.value && !inputPhoneCode.value) {
    notifyTopWarning(t('booking.phone_code_required'))
    return false
  }
  if (inputRemark.value.length > REMARK_MAX) {
    notifyTopWarning(t('booking.remark_too_long'))
    return false
  }
  return true
}

/**
 * 点「立即预约」：校验通过后，预约通知短信没勾就先弹确认框（选完在 {@link answerSmsPrompt} 里下单），勾了直接下单。
 */
function doBook() {
  // GA4（2026-11-19）：每次点「立即预约」都算（含没填全被拦下的），正在提交中的重复点击不算；
  // 预约成功另有 generate_lead，两者一比就是从点击到成功的转化
  if (!submitting.value) {
    gaEvent('click_book')
  }
  if (submitting.value || !checkSelections() || !checkContact()) {
    return
  }
  if (!smsNotifyConsent.value) {
    smsPromptVisible.value = true
    return
  }
  submitBooking()
}

/**
 * 确认框里的选择：同意 = 把勾选框勾上再下单（与手动勾选等价）；不接受 = 保持不勾直接下单
 * （不勾怎么上送见 submitBooking：已登录 = 不同意，未登录 = 本次不表态）。
 */
function answerSmsPrompt(agree) {
  smsPromptVisible.value = false
  if (agree) {
    smsNotifyConsent.value = true
  }
  submitBooking()
}

/**
 * 下单。<b>手机号就是账号</b>：只要填的号码与当前会话账户的号码不一致（含未登录），
 * 就用「手机号 + 短信验证码」重新走一次免密登录 —— 会话切到该号码的账户（没有则自动建号，会话 180 天），
 * <b>不是</b>给当前账户改绑号码（那会让单子算到别人号码头上）。号码一致则直接下单，无需任何验证。
 * 邮箱是可空的联系方式，随登录/下单一起上送，不做验证。
 */
async function submitBooking() {
  if (submitting.value) {
    return
  }
  submitting.value = true
  const wasLoggedIn = isLoggedIn.value
  const bookingName = inputName.value.trim()
  try {
    // needsPhoneCode = 未登录，或填的号码 ≠ 账户号码 —— 两种都要用这个号码重新登录（换号码=换账号）
    if (needsPhoneCode.value) {
      const authRes = await portalBookingLogin({
        // 邮箱：前端必填、不验证，仅作联系方式与下次预填值
        email: inputEmail.value,
        phone: '1' + inputPhone.value,
        phoneCode: inputPhoneCode.value,
        // 姓名：后端只在新建账户时用作昵称；老账户的昵称由下面的下单接口同步
        nickName: bookingName,
        // 站外投放归因（与注册同结构）：仅首次建号时记录；Google 落地页固定为 Google 来源
        ...bookingAttributionParams(props.channel),
      })
      if (!authRes) {
        return
      }
      const token = authRes.headers.get('Yl-Token')
      if (!token) {
        notifyTopWarning(t('login.token_missing'))
        return
      }
      // 会话切到该号码的账户（可能与之前不是同一个账户）
      globalState.updateLoginToken(token)
      globalState.updateUserData(authRes.data.data)
    }
    const party = isParty.value
    const body = {
      storeId: selectedStoreId.value,
      bookTimeStr: selectedSlot.value,
      // 不再上送 preferredStaffId：客户端已不让顾客指定员工，等同「不指定」，由系统自动分配（后端入参保留）
      phone: '1' + inputPhone.value,
      // 本单客户姓名（前端必填）：同时同步为账户昵称，下次预填。会话有效直接下单的客户不走 bookingLogin，只能靠这里
      nickName: bookingName,
      // 本次联系邮箱（前端必填）：确认邮件与取消链接都发它，同时同步为账户默认邮箱
      email: inputEmail.value,
      // 营销短信同意（可选项）：每次预约都上送本次表态，后端变了才写库并记时间/IP/文案版本
      // 两类短信同意各自独立上送；后端变了才写库并记时间/IP/文案版本。
      // ⚠️ 未登录时勾选框是空的、客户看不到自己既有的选择，此时「没勾」只能理解为
      //    「本次未表态」(null)，绝不能当成撤回——否则老客户换台设备下单就会把之前的同意悄悄抹掉。
      //    勾了永远是明确同意；只有在能看见既有状态（已登录）时，没勾才算撤回。
      smsNotifyConsent: smsNotifyConsent.value ? true : (wasLoggedIn ? false : null),
      smsMarketingConsent: marketingConsent.value ? true : (wasLoggedIn ? false : null),
      remark: inputRemark.value || null,
      // 来源 / 推荐码按下单所在的页面：Google 落地页记 Google、不带推荐码，其余按落地参数
      ...bookingAttributionParams(props.channel),
    }
    // 单人照旧走 /create；两位及以上走 /create/party（同一时间开始、每人一张单、全成或全不成；备注抄到每一张）
    if (availableForPrepay.value && payOnline.value) {
      const params = {...body, skillIdList: memberSkillLists.value[0], landingPath: thisRouter.currentRoute.value.path,
        platform: globalState.platform || ''}
      const response = await prepaidQuote(params)
      if (!response) return
      const quote = response.data?.data
      if (!quote?.price) {
        notifyTopWarning(t('booking.prepaid.unavailable'))
        payOnline.value = false
        return
      }
      // Retrying a quote for the same appointment after a network error reuses its checkout.
      const signature = JSON.stringify([body.storeId, body.bookTimeStr, body.phone, params.skillIdList,
        quote.price.offer, quote.price.payableAmount])
      const requestKey = review.value?.signature === signature ? review.value.requestKey : crypto.randomUUID()
      review.value = {body: params, quote, requestKey, signature, store: selectedStoreName.value, service: selectedSkillNames.value}
      consent.value = false
      reviewOpen.value = true
      return
    }
    const createRes = party
        ? await portalBookingCreateParty({...body, memberList: memberSkillLists.value.map(ids => ({skillIdList: ids}))})
        : await portalBookingCreate({...body, skillIdList: memberSkillLists.value[0]})
    if (!createRes) {
      // 会话在提交途中失效（拦截器已清掉登录态，表单会自动露出邮箱/验证码）：给一句人话，别让客户对着静默失败发呆
      if (wasLoggedIn && !isLoggedIn.value) {
        notifyTopWarning(t('booking.session_expired'))
      }
      return
    }
    createdInfo.value = {
      mail: inputEmail.value || '',
      storeName: selectedStoreName.value,
      // 团体按位一行：「第 1 位: A, B」
      skillNames: party
          ? memberSkillLists.value.map((ids, i) => `${t('booking.party.person', {n: i + 1})}: ${namesOf(ids)}`).join('\n')
          : selectedSkillNames.value,
      slot: selectedSlot.value,
      people: partySize.value,
    }
    created.value = true
    notifyTopPositive(t('booking.create_success'))
    // Meta 把 Schedule 当转化事件看：不带 value/currency 就没法算广告 ROI，
    // 事件管理工具会一直报「缺少货币字段」。金额取本次所选项目合计（门户可选项目均已保证配价>0）
    track('Schedule', {value: Number(groupTotalAmount.value) || 0, currency: 'USD'})
    // GA4 转化（2026-11-11）：store = 网址的 ?store=（落地页按门店区分，不是实际约的那家店），没带就不传；
    // service = 本次所有人选的项目名（去重）；value 口径同上面的 Meta Schedule（原价合计、不扣半价）。不带任何个人信息
    const gaStoreParam = gaStore()
    // 单人返回预约单号，团体返回第一张单号。
    const bookingId = createRes.data?.data
    gaEvent('generate_lead', {
      ...(bookingId ? {booking_id: bookingId} : {}),
      ...(gaStoreParam ? {store: gaStoreParam} : {}),
      service: [...new Set(memberSkillLists.value.flatMap(ids => skillsOf(ids)).map(sk => sk.name))].join(', '),
      value: Number(groupTotalAmount.value) || 0,
      currency: 'USD',
    })
    // Google Ads「网站预约」转化（2026-11-19）：同一时机、同一金额；团体预约也只报一次（金额为整组合计）
    adsBookConversion(Number(groupTotalAmount.value) || 0, bookingId)
    jumpToSelf()
  } finally {
    submitting.value = false
  }
}

watch(availableForPrepay, enabled => { if (!enabled) payOnline.value = false })

function resetAll() {
  payOnline.value = false
  review.value = null
  created.value = false
  step.value = 1
  selectedStoreId.value = ""
  memberSkills.value = [[]]
  currentPerson.value = 0
  // 门店清空了，人数回到「还没选」（再选门店时默认 1 个人）
  partySize.value = 0
  slotIssues.value = []
  selectedDate.value = ""
  selectedSlot.value = ""
  skillList.value = []
  serviceSelectedTracked = false
  slotsByDate.value = {}
  inputPhoneCode.value = ""
  inputRemark.value = ""
  // 已登录（含刚自动登录）客户预填账号默认手机号与邮箱；短信勾选框等服务端返回最新状态再回填
  // （刚下的这单可能改了同意状态，本地的账户信息还是下单前的）
  prefillFromAccount(false)
  syncAccount()
  jumpToSelf()
}

/**
 * 把预约区滚到视口中心（放不下则贴顶）。首页的「Book now」按钮也调用它，故对外暴露。
 *
 * @param instant true = 直接跳，不平滑滚动（见 jumpToSelf）
 */
function scrollToSelf(instant = false) {
  // 「Book now」既是滚动入口，也是定位授权的触发点（用户手势内发起，不在页面加载时弹权限框）
  tryAutoPickStore()
  const el = rootEl.value
  if (!el) {
    return
  }
  const rect = el.getBoundingClientRect()
  const top = rect.top + window.scrollY
  const offset = rect.height < window.innerHeight ? (window.innerHeight - rect.height) / 2 : 12
  window.scrollTo({top: Math.max(top - offset, 0), behavior: instant ? 'auto' : scrollBehavior()})
}

/**
 * 预约区换了一屏内容（上一步 / 下一步、预约成功、再约一单）之后，直接跳到预约区，不平滑滚动。
 * <p>
 * 换内容时页面高度可能一下少几千像素（第 1 步的时段列表很长），浏览器先把滚动位置夹到新页面的最底部。
 * iPhone（iOS 上的浏览器都是 Safari 内核）在同一帧里发起的平滑滚动会被这次夹底取消，人就停在第 2 步下方；
 * Chrome 能滚完（2026-10-20 实测）。直接跳没有这个问题，换内容本来也更像翻页。
 */
function jumpToSelf() {
  nextTick(() => scrollToSelf(true))
}

/**
 * 首页门店卡片的「预约」：先按电话选中该门店，再滚到预约区。
 * 顺序不能反——scrollToSelf 里的「按定位自动选最近门店」在已选门店时直接跳过，
 * 先选好就不会再弹定位权限框，也不会用最近门店盖掉客户点的这家。
 */
function scrollToStore(phone) {
  pickStoreByPhone(phone)
  scrollToSelf()
}

defineExpose({scrollToSelf, scrollToStore})

</script>


<style scoped lang="scss">

// 与 WebPromo 同一套配色（固定，不随站内主题切换）
$promo-red: #cc2e2d;

.pbook-root {
  // Quasar 组件（输入框聚焦/浮标、勾选框、日历选中态…）默认吃 --q-primary（蓝），
  // 这里整块改成本页主色，省得逐个组件传 color / 写 :deep 覆盖
  --q-primary: #{$promo-red};
  color: #232323;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  scroll-margin-top: 1rem;
}

.pbook-card {
  // 单列表单，宽屏下不铺满 1080 的容器宽度，保持一份表单该有的阅读宽度
  max-width: 1000px;
  width: 100%;
  margin: 0 auto;
  background: #fff;
  border: 1px solid #e6e8ec;
  border-radius: 1rem;
  box-shadow: 0 6px 20px rgba(0, 0, 0, .07);
}

// 分区自上而下排布（不再左右分栏）
.pbook-sec + .pbook-sec {
  margin-top: 1.7rem;
}

.pbook-success-title {
  margin: 0 !important;
  font-weight: 800 !important;
}

// ===== 分区标题：红色序号 + 标题 =====
.pbook-block-title {
  font-weight: 700;
  font-size: 1.05rem;
  margin-bottom: .7rem;
}

.pbook-num {
  width: 1.5rem;
  height: 1.5rem;
  margin-right: .55rem;
  border-radius: 50%;
  background-color: $promo-red;
  color: #fff;
  font-size: .8rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

// 依赖上一步的分区：未满足前只留标题 + 这行灰字，不展示具体数据
.pbook-placeholder {
  padding: 1.1rem .2rem;
  color: #6f788b;
  font-size: .9rem;
}

// 半价优惠须知：确认步骤顶部的整块提示。浅红底 + 红框，和页面里其它灰色小字说明拉开层级，
// 客户点「Book now」之前一定会扫到
.pbook-offer {
  margin-bottom: 1.1rem;
  padding: .7rem .85rem;
  border: 1px solid rgba($promo-red, .4);
  border-radius: .5rem;
  background: rgba($promo-red, .06);
}

.pbook-offer-title {
  color: $promo-red;
  font-weight: 800;
  font-size: .9rem;
}

.pbook-offer-list {
  margin: .35rem 0 0;
  padding-left: 1.1rem;
  font-size: .8rem;
  line-height: 1.55;

  li + li {
    margin-top: .2rem;
  }
}

// 走不下去的提示（如 14 天内都约不上）：主色红字 + 一个下划线入口跳回项目分区
.pbook-warn {
  color: $promo-red;
}

.pbook-warn-link {
  color: $promo-red;
  font-weight: 700;
  text-decoration: underline;
  cursor: pointer;
  white-space: nowrap;
}

// ===== 选项（门店/项目/员工） =====
.pbook-option {
  padding: .65rem .8rem;
  border: 1px solid #e6e8ec;
  border-radius: .7rem;
  background: #fff;
  cursor: pointer;
  transition: border-color .25s ease, background-color .25s ease;

  &:hover {
    border-color: rgba(204, 46, 45, .55);
  }
}

.pbook-option-active {
  border-color: $promo-red;
  background-color: #fdf3f3;
}

.pbook-option-name {
  font-weight: 600;
}

// ===== 附加项目 =====
.pbook-addon-title {
  font-weight: 600;
  font-size: .9rem;
}

// 团体预约：人数单选。卡片沿用门店 / 项目的 .pbook-option（白底浅灰框，选中红框浅红底），
// 四张等宽排一行，窄屏两列；卡片上按人数画几个小人，未选中灰色、选中红色
.pbook-size-list {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: .6rem;

  @media (max-width: 480px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.pbook-size {
  padding: .6rem .4rem;
  text-align: center;
}

.pbook-size-icons {
  gap: .15rem;
  color: #9aa1ae;
  transition: color .25s ease;
}

.pbook-size-name {
  margin-top: .3rem;
  font-size: .88rem;
  white-space: nowrap;
}

// 多人时项目列表上方「正在为第几位选择」
.pbook-person-now {
  font-weight: 700;
  color: $promo-red;
}

// 前一个人 / 后一个人导航条：浅灰底圆角条，按钮沿用选项卡片的样子（白底浅灰框、悬停红框），中间圆点是每一位的进度
.pbook-person-nav {
  flex-wrap: nowrap;
  gap: .6rem;
  padding: .55rem .6rem;
  border: 1px solid #e6e8ec;
  border-radius: .8rem;
  background: #fafbfc;

  // 窄屏两个按钮已占满一行：圆点与进度挪到按钮上面单独一行，两个按钮各占一半
  @media (max-width: 480px) {
    flex-wrap: wrap;
    row-gap: .45rem;

    .pbook-person-progress {
      order: -1;
      flex: 0 0 100%;
    }

    .pbook-person-step {
      flex: 1 1 0;
      justify-content: center;
    }
  }
}

.pbook-person-progress {
  flex: 1 1 auto;
  min-width: 0;
}

.pbook-person-step {
  font-family: inherit;
  font-size: .85rem;
  font-weight: 600;
  color: inherit;
  padding: .45rem .85rem;
  border: 1px solid #e6e8ec;
  border-radius: .7rem;
  background: #fff;
  white-space: nowrap;
  cursor: pointer;
  transition: border-color .25s ease, background-color .25s ease, color .25s ease;

  &:hover:not(:disabled) {
    border-color: rgba(204, 46, 45, .55);
  }

  &:disabled {
    opacity: .4;
    cursor: default;
  }

  @media (max-width: 480px) {
    font-size: .8rem;
    padding: .4rem .6rem;
  }
}

// 当前这位已选好、后面还有人：「后一个人」用选中色（同选项卡片的选中态）
.pbook-person-step-go {
  border-color: $promo-red;
  background-color: #fdf3f3;
  color: $promo-red;
}

.pbook-person-dots {
  gap: .4rem;
}

.pbook-person-dot {
  width: .6rem;
  height: .6rem;
  border-radius: 50%;
  border: 1.5px solid #c3c8d1;
  background: #fff;
  cursor: pointer;
  transition: background-color .25s ease, border-color .25s ease, box-shadow .25s ease;
}

.pbook-person-dot-done {
  border-color: $promo-red;
  background: $promo-red;
}

.pbook-person-dot-now {
  border-color: $promo-red;
  box-shadow: 0 0 0 3px rgba(204, 46, 45, .2);
}

// 重述卡 / 汇总里附加项目名后的小标签
.pbook-addon-tag {
  display: inline-block;
  padding: 0 .35rem;
  border: 1px solid rgba(204, 46, 45, .45);
  border-radius: 999px;
  color: $promo-red;
  font-size: .7rem;
  line-height: 1.3;
  vertical-align: middle;
}

// ===== 项目：弹性换行（可选项多，一行能塞几个塞几个） =====
.pbook-skill-list {
  display: flex;
  flex-wrap: wrap;
  gap: .6rem;
}

.pbook-skill {
  // 卡片宽度 = 两行（项目名 / 金额+时长）里更宽的那一行，按内容自然撑开，
  // 一行放得下几张放几张、放不下换行（不拉伸、不等宽）。项目名比容器还宽时卡片撑满一行、名字折行
  // （2026-10-22 起；之前是截断成省略号，手机上看不到全名）
  flex: 0 0 auto;
  max-width: 100%;
}

.pbook-skill-name {
  // 放不下就折行、不截断；没有空格可断的超长单词也照样断开，不撑破卡片
  overflow-wrap: anywhere;
}

// 勾选图标对齐名字第一行（名字行高 21px、图标 16px，往下让 2.5px）：单行时与原先垂直居中的位置一样
.pbook-skill-icon {
  margin-top: .15rem;
}

// 金额 + 时长：同一行，位于项目名称下方（与名称左对齐，让开前面的勾选图标）
.pbook-skill-meta {
  margin-top: .25rem;
  // 左缩进 = 图标 1rem + q-mr-sm .5rem
  padding-left: 1.5rem;
  white-space: nowrap;
}

.pbook-option-sub {
  color: #6f788b;
  font-size: .78rem;
  line-height: 1.45;
  word-break: break-word;
}

.pbook-price {
  color: $promo-red;
  font-weight: 700;
  font-size: .85rem;
}

// ===== 可约时间 =====

// 挑时间前的「已选项目」重述卡：主色描边 + 浅红底，比灰色汇总框更抓眼睛——
// 它的活儿就是让人在选时间前<b>看见</b>自己选了几项
.pbook-recap {
  border: 1px solid rgba(204, 46, 45, .35);
  border-radius: .8rem;
  background-color: #fdf3f3;
  padding: .75rem .9rem;
}

.pbook-recap-icon {
  color: $promo-red;
}

.pbook-recap-title {
  font-weight: 700;
  font-size: .92rem;
}

.pbook-recap-edit {
  color: $promo-red;
  font-size: .82rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.pbook-recap-item {
  margin-top: .35rem;
  font-size: .85rem;
}

.pbook-recap-name {
  // 项目名可能很长：放不下就折行、不截断（2026-10-22），右侧的金额 / 时长与第一行对齐（items-baseline），不受挤压
  overflow-wrap: anywhere;
}

.pbook-recap-total {
  // 不加 no-wrap：窄屏下两段文字并排会各自折成两行，不如整段换行来得清楚
  column-gap: 1rem;
  margin-top: .5rem;
  padding-top: .5rem;
  border-top: 1px dashed rgba(204, 46, 45, .3);
  font-weight: 700;
  font-size: .88rem;
}

.pbook-slot {
  padding: .35rem .75rem;
  border: 1px solid #e6e8ec;
  border-radius: 999px;
  font-size: .82rem;
  cursor: pointer;
  transition: border-color .25s ease, background-color .25s ease;

  &:hover {
    border-color: rgba(204, 46, 45, .55);
  }
}

.pbook-slot-active {
  border-color: $promo-red;
  background-color: $promo-red;
  color: #fff;
  font-weight: 600;
}

// 点日期后日历滚到视口顶部（selectDate）：上方留一点空，别贴着屏幕边缘
.pbook-date-wrap {
  scroll-margin-top: 12px;
}

// 日历：全局 override-components.scss 里有一条 `.q-date__main .bg-primary`（管理端深色主题遗留，
// 带 !important）会把选中日期涂成容器底色，比 --q-primary 更强——这里按选择器优先级压回本页主色
.pbook-date {
  :deep(.q-date__main .bg-primary) {
    background-color: $promo-red !important;
  }

  :deep(.text-primary) {
    color: $promo-red !important;
  }
}

// ===== 汇总 / 表单 =====
.pbook-summary {
  background: #f7f7f8;
  border: 1px solid #e6e8ec;
  border-radius: .8rem;
  padding: .9rem 1rem;
  font-size: .92rem;
}

.pbook-input {
  // 聚焦描边 / 浮动 label 颜色由 .pbook-root 的 --q-primary 统一接管，这里只补一个 hover 提示
  :deep(.q-field__control):hover:before {
    border-color: rgba(204, 46, 45, .55);
  }
}

// 发送验证码：小号描边按钮（与 promo 主按钮同色系）
.pbook-code-btn {
  white-space: nowrap;
  background: #fff;
  color: $promo-red;
  border: 1px solid $promo-red;
  border-radius: .6rem;
  font-family: inherit;
  font-size: .85rem;
  font-weight: 600;
  padding: .5rem .9rem;
  cursor: pointer;
  transition: background-color .25s ease;

  &:hover:not(:disabled) {
    background-color: #fdf3f3;
  }

  &:disabled {
    opacity: .5;
    cursor: not-allowed;
  }
}

.pbook-disclosure {
  color: #6f788b;
  font-size: .76rem;
  line-height: 1.5;
}

.pbook-link {
  color: $promo-red;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

// ===== 步骤指示 =====
.pbook-step-dot {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 50%;
  font-size: .72rem;
  border: 1px solid #d5d8de;
  color: #6f788b;
  transition: all .3s ease;
}

.pbook-step-dot-active {
  border-color: $promo-red;
  color: $promo-red;
  font-weight: 700;
  transform: scale(1.1);
}

.pbook-step-dot-done {
  background-color: $promo-red;
  border-color: $promo-red;
  color: #fff;
}

.pbook-step-line {
  width: 2rem;
  height: 1px;
  background-color: #d5d8de;
}

.pbook-step-line-done {
  background-color: $promo-red;
}

.pbook-step-title {
  font-weight: 700;
}

// 步骤标题下的说明（两步都在）：样式同「半价优惠须知」（.pbook-offer，浅红底 + 红框），撑满卡片宽度。
// 2026-10-26 先做成标题下的一行灰色小字，看着不够显眼，改成这样
.pbook-step-note {
  align-self: stretch;
  margin-top: .75rem;
  padding: .7rem .85rem;
  border: 1px solid rgba($promo-red, .4);
  border-radius: .5rem;
  background: rgba($promo-red, .06);
  font-size: .85rem;
  font-weight: 600;
  line-height: 1.55;
}

// 第二条（取消与未到店规则）紧跟第一条，间距比标题到第一条小一点，看得出是同一组说明
.pbook-step-note-next {
  margin-top: .5rem;
}

.pbook-step-note-icon {
  flex: 0 0 auto;
  margin: .2rem .5rem 0 0;
  color: $promo-red;
  font-size: .95rem;
}

// 底部按钮：比 hero 主按钮小一号，白描边留给深色背景，这里去掉
.pbook-btn-sm {
  font-size: 1.05rem;
  padding: .6rem 1.8rem;
  border-width: 2px;

  &:disabled {
    opacity: .6;
    cursor: not-allowed;
    transform: none;
  }
}

.pbook-btn-ghost {
  background: #fff;
  color: $promo-red;
  border-color: $promo-red;

  &:hover {
    background-color: #fdf3f3;
  }
}

// ===== 预约通知短信确认框（样式同预约详情页的取消确认框） =====
.pbook-dialog {
  width: min(92vw, 26rem);
  background: #fff;
  border-radius: 1rem;
  padding: 1.5rem;
  color: #555;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  line-height: 1.6;
}

.pbook-dialog-title {
  color: #232323;
  font-size: 1.15rem;
  font-weight: 700;
}

// 勾选框原文：加引号框，表明点「同意」就是同意这段话
.pbook-dialog-quote {
  background: #f7f7f8;
  border-left: 3px solid $promo-red;
  border-radius: .4rem;
  font-size: .9rem;
}

// 两个按钮同宽、上下排列：「不接受」不做成小字链接，两个选择一样好点
.pbook-dialog-btn {
  width: 100%;
  background-color: $promo-red;
  color: #fff;
  border: 2px solid $promo-red;
  border-radius: .6rem;
  font-family: inherit;
  font-size: 1rem;
  font-weight: 700;
  padding: .65rem 1.5rem;
  cursor: pointer;
  transition: background-color .25s ease;

  &:hover {
    background-color: #b52827;
  }
}

.pbook-dialog-btn-ghost {
  background: #fff;
  color: $promo-red;

  &:hover {
    background-color: #fdf3f3;
  }
}

</style>
