<template>

  <!-- 首页按两步预约，/sms 始终展开全部表单。 -->
  <div id="promo-book" ref="rootEl" class="promo-block promo-block-alt pbook-root">
    <div class="promo-container">

      <h2 class="promo-h2 text-center">{{ $t('promo.booking_title') }}</h2>

      <!-- ===== 成功态 ===== -->
      <div v-if="created" class="pbook-card column items-center text-center pa-xl">
        <SpaIcon name="check_circle" size="3rem" class="promo-accent"/>
        <h3 class="pbook-success-title mt-md">{{ $t('booking.success_title') }}</h3>
        <!-- 没留邮箱就没有确认邮件、也没有取消链接：文案换成「致电门店取消」，别承诺发不出去的邮件 -->
        <div class="promo-muted mt-sm">
          {{ createdInfo.mail ? $t('booking.success_hint') : $t('booking.success_hint_no_email') }}
        </div>
        <!-- 同预约表单顶部的两条说明（2026-11-09）：实时可约 / 有特殊情况门店来电；取消与未到店规则。放在预约摘要上方，
             卡片整体居中，这两段左对齐 -->
        <div class="pbook-step-note row no-wrap items-start text-left">
          <SpaIcon name="info" class="pbook-step-note-icon"/>
          <span>{{ notice.note }}</span>
        </div>
        <div class="pbook-step-note pbook-step-note-next row no-wrap items-start text-left">
          <SpaIcon name="calendar_cancel" class="pbook-step-note-icon"/>
          <span>{{ bookingPolicy }}</span>
        </div>
        <div v-if="offerCopy" class="pbook-offer text-left">
          <strong>{{ offerCopy.title }}</strong>
          <div>{{ offerCopy.priceNote }}</div>
        </div>
        <div class="pbook-summary mt-lg full-width">
          <div class="row justify-between my-xs">
            <div class="promo-muted">{{ $t('booking.field.store') }}</div>
            <div class="text-right">{{ createdInfo.storeName }}</div>
          </div>
          <div v-if="createdInfo.people > 1" class="row justify-between my-xs">
            <div class="promo-muted">{{ $t('booking.party.people') }}</div>
            <div class="text-right">{{ createdInfo.people }}</div>
          </div>
          <div class="row justify-between my-xs">
            <div class="promo-muted">{{ $t('booking.field.project') }}</div>
            <div class="text-right col-7">
              <template v-if="createdInfo.people > 1">
                <div v-for="(names, index) in createdInfo.skillNames" :key="index">
                  {{ $t('booking.party.person', {n: index + 1}) }}: {{ names }}
                </div>
              </template>
              <template v-else>{{ createdInfo.skillNames }}</template>
            </div>
          </div>
          <div class="row justify-between my-xs">
            <div class="promo-muted">{{ $t('booking.field.time') }}</div>
            <div class="text-right">{{ formatDateTime(createdInfo.slot) }}</div>
          </div>
        </div>
        <div class="row justify-center gutter-md mt-lg">
          <button class="promo-book-btn pbook-btn-sm" @click="resetAll">
            {{ $t('booking.book_another') }}
          </button>
        </div>
      </div>

      <!-- ===== 预约表单：两步卡片（选内容 → 确认信息 + 联系方式） ===== -->
      <div v-else class="pbook-card pa-lg" :class="{'pbook-confirm': !showSelect}">

        <div v-if="!singleStep" class="pbook-steps">
          <template v-for="s in TOTAL_STEP" :key="s">
            <div :aria-current="step === s ? 'step' : undefined" :class="{'pbook-step-active': step >= s}">
              <span class="pbook-step-dot">
                <SpaIcon v-if="step > s" name="check" size="16px"/>
                <template v-else>{{ s }}</template>
              </span>
              {{ $t(s === 1 ? 'booking.details' : 'booking.review_details') }}
            </div>
            <span v-if="s < TOTAL_STEP" class="pbook-step-line"/>
          </template>
        </div>
        <div class="column no-wrap">

          <!-- 第 1 步：选门店 / 人数 / 项目 / 时间 -->
          <template v-if="showSelect">

            <!-- 门店 -->
            <div class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">1</div>
                <div>{{ $t('booking.step.store') }}</div>
                <button v-if="selectedStore && !singleStep" type="button" class="pbook-change-store"
                        :aria-expanded="showStores" @click="showStores = !showStores">
                  {{ $t('booking.change_store') }}
                  <SpaIcon :name="showStores ? 'expand_less' : 'expand_more'" size="18px"/>
                </button>
              </div>
              <div v-if="loadingStores" class="row justify-center py-lg">
                <span class="spinner" style="font-size: 34px" role="status" :aria-label="$t('loading')"/>
              </div>
              <div v-else-if="!storeList.length" class="pbook-placeholder">
                {{ $t('booking.no_store') }}
                <button type="button" class="pbook-locate" @click="loadStores">{{ $t('booking.retry_stores') }}</button>
              </div>
              <template v-else>
                <div v-if="!singleStep && !branchId && !selectedStoreId" class="pbook-nearby">
                  <button class="pbook-locate" type="button" :disabled="locating" @click="findNearby">
                    <SpaIcon name="locate" size="18px"/>
                    {{ $t(locating ? 'booking.looking_nearby' : 'booking.find_nearby') }}
                  </button>
                  <div aria-live="polite">
                    <button v-if="nearbyStore" class="pbook-recommend" type="button" @click="selectStore(nearbyStore.store)">
                      <span>
                        <strong>{{ nearbyStore.store.name }}</strong>
                        <span class="pbook-option-sub">{{ $t('booking.nearby_hint', {distance: formatDistance(nearbyStore.km)}) }}</span>
                      </span>
                      <SpaIcon name="arrow_forward" size="19px"/>
                    </button>
                    <p v-else-if="locationFailed" class="pbook-option-sub">{{ $t('booking.nearby_none') }}</p>
                  </div>
                </div>
                <div v-if="branchId && !selectedStoreId" class="pbook-placeholder" role="status">
                  {{ $t('booking.unmatched_store') }}
                  <button class="pbook-locate" type="button" @click="emit('location-change', '')">{{ $t('promo.location') }}</button>
                </div>
                <div class="pbook-stores" :class="{'is-condensed': selectedStore && !showStores && !singleStep}">
                  <button v-for="s in storeList" :key="s.id" type="button" class="pbook-option pbook-location"
                          :aria-pressed="selectedStoreId === s.id"
                          :class="{'pbook-option-active': selectedStoreId === s.id}" @click="selectStore(s)">
                    <span class="row items-center no-wrap">
                      <SpaIcon name="location_on" size="21px" class="mr-xs promo-accent"/>
                      <span class="col pbook-option-name">{{ s.name }}</span>
                      <SpaIcon v-if="selectedStoreId === s.id" name="check_circle"
                              size="19px" class="promo-accent ml-sm"/>
                    </span>
                    <span v-if="s.address" class="pbook-option-sub">{{ s.address }}</span>
                    <span v-if="s.phone" class="pbook-option-sub">{{ s.phone }}</span>
                  </button>
                </div>
              </template>
            </div>

            <div v-show="selectedStoreId || singleStep" ref="peopleEl" class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">2</div>
                <div>{{ $t('booking.step.party') }}</div>
              </div>
              <div v-if="!selectedStoreId" class="pbook-placeholder">{{ $t('booking.need_store_first') }}</div>
              <div v-else class="pbook-size-list">
                <button v-for="n in PARTY_MAX" :key="n" type="button" class="pbook-option pbook-size"
                        :aria-pressed="partySize === n" :class="{'pbook-option-active': partySize === n}"
                        @click="setPartySize(n)">
                  <SpaIcon :name="n === 1 ? 'person_outline' : 'people_outline'" size="20px"/>
                  {{ n === 1 ? $t('booking.party.option_one') : $t('booking.party.option', {n}) }}
                </button>
              </div>
            </div>

            <!-- 项目可多选，多人时通过上方按钮切换同行者。 -->
            <div v-show="selectedStoreId || singleStep" ref="skillSecEl" class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">3</div>
                <div>{{ $t('booking.step.project') }}</div>
                <span class="pbook-option-sub ml-sm">{{ $t('booking.multiple') }}</span>
              </div>
              <div v-if="!selectedStoreId || !partySize" class="pbook-placeholder">{{ $t('booking.need_people_first') }}</div>
              <div v-else-if="loadingSkills" class="row justify-center py-lg">
                <span class="spinner" style="font-size: 34px" role="status" :aria-label="$t('loading')"/>
              </div>
              <div v-else-if="!skillList.length" class="pbook-placeholder">{{ $t('booking.no_project') }}</div>
              <div v-else>
                <div v-if="isParty" class="pbook-guests">
                  <button v-for="(ids, index) in memberSkillLists" :key="index" type="button"
                          :aria-pressed="currentPerson === index" @click="goPerson(index - currentPerson)">
                    <SpaIcon v-if="ids.length" name="check_circle" size="16px"/>
                    {{ $t('booking.party.person', {n: index + 1}) }}
                  </button>
                </div>
                <div class="pbook-filters">
                  <label class="pbook-search">
                    <SpaIcon name="search" size="21px"/>
                    <input type="search" v-model="search" :placeholder="$t('booking.search')" :aria-label="$t('booking.search')"/>
                  </label>
                  <SpaSelect v-model="duration" class="duration-select" :label="$t('booking.duration')" :options="durationOptions"/>
                  <SpaSelect v-model="priceOrder" :label="$t('booking.price_sort.label')" :options="priceOptions"/>
                </div>
                <div class="pbook-picked" v-if="chosenSkills.length">
                  <button v-for="sk in chosenSkills" :key="sk.id" type="button"
                          :aria-label="$t('booking.remove', {name: sk.name})" @click="toggleSkill(sk.id)">
                    {{ sk.name }} <SpaIcon name="close" size="16px"/>
                  </button>
                  <button v-if="timeReady" class="pbook-jump" @click="goToTime">
                    {{ $t('booking.see_times') }} <SpaIcon name="arrow_downward"/>
                  </button>
                  <button v-else-if="isParty" class="pbook-jump" @click="nextGuest">
                    {{ $t('booking.party.next_person') }} <SpaIcon name="arrow_forward"/>
                  </button>
                </div>
                <div v-if="!visibleSkills.length" class="pbook-placeholder">
                  {{ $t('booking.no_results') }}
                  <button class="promo-text-button" @click="clearFilters">{{ $t('booking.clear') }}</button>
                </div>
                <div v-else class="pbook-skill-list">
                  <button v-for="sk in visibleSkills" :key="sk.id" type="button" class="pbook-option pbook-skill"
                          :aria-pressed="selectedSkillIds.includes(sk.id)"
                          :class="{'pbook-option-active': selectedSkillIds.includes(sk.id)}" @click="toggleSkill(sk.id)">
                    <span class="row items-start no-wrap">
                      <SpaIcon :name="selectedSkillIds.includes(sk.id) ? 'check_circle' : 'add_circle_outline'"
                              size="19px" class="mr-sm pbook-skill-icon"/>
                      <span class="pbook-option-name pbook-skill-name">
                        {{ sk.name }}
                      </span>
                    </span>
                    <span class="row items-center no-wrap pbook-skill-meta">
                      <span v-if="sk.serviceAmount != null" class="pbook-price mr-md">${{ sk.serviceAmount }}</span>
                      <span class="pbook-option-sub">{{ sk.consumeMinutes }} {{ $t('booking.minutes') }}</span>
                    </span>
                  </button>
                </div>
                <!-- 附加项目：只列「已选主服务能搭配」的那些，一个都没有时整段不出现——客户不用知道附加项目的搭配规则，
                     选了主服务，能加的就在这里。取消主服务时靠它才能选的附加项目会一起移除（见 toggleSkill）。
                     后端下单也校验这条规则 -->
                <template v-if="availableAddonSkillList.length">
                  <div class="pbook-addon-title mt-md">{{ $t('booking.addon_title') }}</div>
                  <div class="pbook-option-sub mb-xs">{{ $t('booking.addon_note') }}</div>
                  <div class="pbook-skill-list">
                    <button type="button" v-for="sk in visibleAddons" :aria-pressed="selectedSkillIds.includes(sk.id)" :key="sk.id" class="pbook-option pbook-skill"
                         :class="{'pbook-option-active': selectedSkillIds.includes(sk.id)}" @click="toggleSkill(sk.id)">
                      <div class="row items-start no-wrap">
                        <SpaIcon :name="selectedSkillIds.includes(sk.id) ? 'check_circle' : 'circle'"
                                size="1rem" class="mr-sm pbook-skill-icon"
                                :class="selectedSkillIds.includes(sk.id) ? 'promo-accent' : ''"/>
                        <div class="pbook-option-name pbook-skill-name">{{ sk.name }}</div>
                      </div>
                      <div class="row items-center no-wrap pbook-skill-meta">
                        <div v-if="sk.serviceAmount != null" class="pbook-price mr-md">${{ sk.serviceAmount }}</div>
                        <div class="pbook-option-sub">{{ displayDuration(sk) }}</div>
                      </div>
                    </button>
                  </div>
                </template>
                <div v-if="chosenSkills.length" class="column items-end mt-sm pbook-option-sub">
                  <div>{{ $t('booking.total_minutes', {minutes: totalMinutes}) }}</div>
                  <div v-if="totalAmount != null">{{ $t('booking.total_amount', {amount: '$' + totalAmount}) }}</div>
                  <div>{{ priceNote }}</div>
                </div>

                <div v-if="isParty" class="pbook-progress">
                  {{ $t('booking.party.progress', {done: chosenCount, total: partySize}) }}
                  <button v-if="!allChosen && chosenSkills.length" class="promo-text-button" @click="nextGuest">
                    {{ $t('booking.party.next_person') }} <SpaIcon name="arrow_forward"/>
                  </button>
                </div>
              </div>
            </div>

            <!-- 偏好员工一步已下线：客户端不再让顾客指定员工，下单不带 preferredStaffId（等同「不指定」）。
                 后端的 /portal/booking/staffs 与下单入参 preferredStaffId 均保留，要恢复只需把这一步加回来 -->

            <!-- 可约时间（依赖门店与项目） -->
            <div v-show="timeReady || singleStep" ref="timeSecEl" class="pbook-sec">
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
                <div class="pbook-recap mb-md">
                  <div class="row items-center no-wrap">
                    <SpaIcon name="info" size=".95rem" class="mr-sm pbook-recap-icon"/>
                    <div class="col pbook-recap-title">
                      {{ isParty ? $t('booking.party.recap_title', {people: partySize})
                        : $t('booking.recap_title', {count: chosenSkills.length}) }}
                    </div>
                    <button type="button" class="promo-text-button ml-sm" @click="goEditSkills">{{ $t('booking.recap_edit') }}</button>
                  </div>
                  <template v-if="!isParty">
                    <div v-for="sk in chosenSkills" :key="sk.id" class="row items-baseline no-wrap pbook-recap-item">
                      <div class="col pbook-recap-name">
                        {{ sk.name }}
                        <span v-if="sk.addonOnly" class="pbook-addon-tag ml-xs">{{ $t('booking.addon_tag') }}</span>
                      </div>
                      <div v-if="sk.serviceAmount != null" class="pbook-price ml-md">${{ sk.serviceAmount }}</div>
                      <div class="pbook-option-sub ml-md">{{ displayDuration(sk) }}</div>
                    </div>
                  </template>
                  <!-- 团体：每位一行（项目 + 时长） -->
                  <template v-else>
                    <div v-for="(ids, mi) in memberSkillLists" :key="'g' + mi"
                         class="row items-baseline no-wrap pbook-recap-item">
                      <div class="col pbook-recap-name">{{ $t('booking.party.person', {n: mi + 1}) }}: {{ namesOf(ids) }}</div>
                      <div class="pbook-option-sub ml-md">{{ minutesOf(ids) }} {{ $t('booking.minutes') }}</div>
                    </div>
                  </template>
                  <div class="row items-center justify-between pbook-recap-total">
                    <div>{{ isParty ? '' : $t('booking.total_minutes', {minutes: totalMinutes}) }}</div>
                    <div v-if="groupTotalAmount != null">{{ $t('booking.total_amount', {amount: '$' + groupTotalAmount}) }}</div>
                  </div>
                  <div class="pbook-option-sub mt-xs">
                    <!-- 团体时每位的时长分开列了，「时长与总价合并计算」这句不适用 -->
                    <div v-if="!isParty && chosenSkills.length > 1">{{ $t('booking.recap_hint_multi') }}</div>
                    <div v-if="groupTotalAmount != null">{{ priceNote }}</div>
                  </div>
                </div>
                <div class="pbook-option-sub mb-sm">
                  <div>{{ $t('booking.time_note', {days: MAX_ADVANCE_DAYS}) }}</div>
                  <div v-if="isParty">{{ $t('booking.party.time_note') }}</div>
                  <div v-if="storeTimezoneName">{{ $t('booking.store_time', {zone: storeTimezoneName}) }}</div>
                </div>
                <div v-if="loadingSlots" class="row justify-center py-lg">
                  <span class="spinner" style="font-size: 34px" role="status" :aria-label="$t('loading')"/>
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
                  <div v-else-if="!firstAvailableDate" class="pbook-placeholder" role="status">
                    {{ $t('booking.slot_error') }}
                  </div>
                  <template v-else>
                    <div class="pbook-legend">
                      <span>{{ $t('booking.available_day') }}</span>
                      <span>{{ $t('booking.unavailable_day') }}</span>
                    </div>
                    <div class="pbook-days">
                      <button v-for="date in windowDates" :key="date" type="button"
                              :disabled="!slotsByDate[date].length" :aria-pressed="shownDate === date"
                              :aria-label="dayLabel(date)" @click="selectDate(date)">
                        <span>{{ dateLabels[date].weekday }}</span>
                        <strong>{{ dateLabels[date].date }}</strong>
                      </button>
                    </div>
                    <div class="pbook-day-title">
                      <strong>{{ shownDate }} · {{ dateLabels[shownDate].weekday }}</strong>
                      <span v-if="firstAvailableDate === shownDate">{{ $t('booking.first_day') }}</span>
                    </div>
                    <div v-for="group in periods" :key="group.name" class="pbook-period">
                      <strong>{{ $t('booking.period.' + group.name) }}</strong>
                      <div class="pbook-times">
                        <button v-for="slot in group.slots" :key="slot" type="button" class="pbook-slot"
                                :class="{'pbook-slot-active': selectedSlot === slot}" :aria-pressed="selectedSlot === slot"
                                @click="selectSlot(slot)">
                          {{ formatClock(slot.slice(11)) }}
                          <small v-if="payment.happyPrices[slot] != null" class="block">Happy Time · ${{ money(payment.happyPrices[slot]) }}</small>
                        </button>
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
              <fieldset v-if="availableForPrepay" class="mb-md">
                <legend>{{ $t('booking.prepaid.method') }}</legend>
                <label class="choice"><input type="radio" v-model="payOnline" name="payment" :value="false"/>{{ $t('booking.prepaid.regular') }}</label>
                <label class="choice"><input type="radio" v-model="payOnline" name="payment" :value="true"/>{{ $t('booking.prepaid.online') }}</label>
              </fieldset>
              <div v-if="offerCopy" class="pbook-offer">
                <div class="pbook-offer-title">{{ offerCopy.title }}</div>
                <ul class="pbook-offer-list">
                  <li v-for="term in offerCopy.terms" :key="term">{{ term }}</li>
                  <li>{{ offerCopy.priceNote }}</li>
                </ul>
              </div>

              <div class="pbook-block-title row items-center">
                <div class="pbook-num">5</div>
                <div>{{ $t('booking.summary_title') }}</div>
              </div>
              <div class="pbook-summary">
                <div class="row justify-between items-start my-xs">
                  <div class="promo-muted">{{ $t('booking.field.store') }}</div>
                  <div class="text-right col-7">
                    {{ selectedStoreName || '-' }}
                    <div v-if="selectedStore?.address" class="pbook-option-sub">{{ selectedStore.address }}</div>
                  </div>
                </div>
                <template v-if="!isParty">
                  <div class="row justify-between items-start my-xs">
                    <div class="promo-muted">{{ $t('booking.field.project') }}</div>
                    <div class="text-right col-7">{{ selectedSkillNames || '-' }}</div>
                  </div>
                  <div class="row justify-between items-start my-xs">
                    <div class="promo-muted">{{ $t('booking.field.duration') }}</div>
                    <div class="text-right">{{ totalMinutes }} {{ $t('booking.minutes') }}</div>
                  </div>
                </template>
                <!-- 团体：人数 + 每位的项目与时长 -->
                <template v-else>
                  <div class="row justify-between items-start my-xs">
                    <div class="promo-muted">{{ $t('booking.party.people') }}</div>
                    <div class="text-right">{{ partySize }}</div>
                  </div>
                  <div v-for="(ids, mi) in memberSkillLists" :key="'m' + mi" class="row justify-between items-start my-xs">
                    <div class="promo-muted">{{ $t('booking.party.person', {n: mi + 1}) }}</div>
                    <div class="text-right col-7">
                      {{ namesOf(ids) || '-' }} ({{ minutesOf(ids) }} {{ $t('booking.minutes') }})
                    </div>
                  </div>
                </template>
                <div v-if="groupTotalAmount != null" class="row justify-between items-start my-xs">
                  <div class="promo-muted">{{ $t('booking.field.amount') }}</div>
                  <div class="text-right">${{ groupTotalAmount }}</div>
                </div>
                <div class="row justify-between items-start my-xs">
                  <div class="promo-muted">{{ $t('booking.field.time') }}</div>
                  <div class="text-right">{{ selectedSlot ? formatDateTime(selectedSlot) : '-' }}</div>
                </div>
              </div>

              <!-- 备注 -->
              <SpaField v-model="inputRemark" type="textarea" :maxlength="REMARK_MAX"
                       class="pbook-input mt-md" :label="$t('booking.field.remark')"/>
              <div class="pbook-option-sub mt-xs">{{ $t('booking.remark_hint') }}</div>
            </div>

            <!-- 联系方式（已登录客户只需确认手机号） -->
            <div class="pbook-sec">
              <div class="pbook-block-title row items-center">
                <div class="pbook-num">6</div>
                <div>{{ $t('booking.contact_title') }}</div>
              </div>

              <div class="pbook-option-sub mb-sm">{{ $t('booking.contact_hint') }}</div>

              <!-- 姓名：必填，下单即本单客户名并同步为账户昵称（后端可空只为兼容老页面——空则沿用账户昵称）。
                   老客户预填账户昵称，但建号时系统兜底生成的那种（邮箱前缀 / 手机号后 4 位）不预填，见 accountName -->
              <SpaField v-model="inputName" autocomplete="name" :maxlength="NAME_MAX"
                       class="pbook-input mt-md" :label="$t('booking.field.name')"/>
              <div class="pbook-option-sub mt-xs">{{ $t('booking.name_hint') }}</div>

              <!-- 手机号：客户身份以它为准（一号一账户），必填 + 短信验证。界面固定 +1，只填 10 位本地号码 -->
              <SpaField v-model="inputPhone" inputmode="numeric" autocomplete="tel-national" :maxlength="PHONE_LEN"
                       class="pbook-input mt-md" :label="$t('booking.field.phone')" prefix="+1"/>
              <div class="pbook-option-sub mt-xs">{{ $t('booking.phone_hint') }}</div>
              <!-- 验证码是客户主动点按钮触发的一次性短信，不需要事先勾选同意；这里如实说明 -->
              <div class="pbook-option-sub mt-xs">{{ $t('booking.phone_otp_note') }}</div>

              <!-- 需要短信验证：未登录一律要验；已登录仅在号码与账户默认不一致时要验 -->
              <template v-if="needsPhoneCode">
                <div class="row items-end no-wrap mt-sm">
                  <SpaField v-model="inputPhoneCode" inputmode="numeric" autocomplete="one-time-code" :maxlength="CODE_LEN"
                           class="pbook-input col" :label="$t('booking.field.phone_code')"/>
                  <button class="pbook-code-btn ml-sm" :disabled="phoneCountdown > 0 || sendingPhoneCode"
                          @click="sendPhoneCode">
                    <span v-if="sendingPhoneCode" class="spinner mr-xs" style="font-size: .9rem" role="status" :aria-label="$t('loading')"/>
                    {{ phoneCountdown > 0 ? $t('booking.phone_code_resend_in', {s: phoneCountdown})
                    : $t('booking.phone_code_send') }}
                  </button>
                </div>
                <div class="pbook-option-sub mt-xs">{{ $t('booking.phone_verify_hint') }}</div>
              </template>

              <!-- 邮箱：必填但<b>不验证</b>（不发邮箱验证码）——确认邮件与取消链接都靠它，
                   没有邮箱客户就只能打电话取消。后端仍允许为空，这里是前端口径 -->
              <SpaField v-model="inputEmail" type="email" autocomplete="email" class="pbook-input mt-md"
                       :label="$t('booking.email')"/>
              <div class="pbook-option-sub mt-xs">{{ $t('booking.email_hint') }}</div>

              <!-- 短信同意：两个<b>相互独立、默认不勾</b>的复选框（A2P 10DLC 30923 Forced Consent 的整改）。
                   ⚠️ 两个都不勾也必须能正常下单——只要「不同意就不能用服务」，就还是 forced consent。
                   验证码不在这里收同意：它由客户自己点「发送验证码」触发，那一下就是同意本身。 -->
              <div class="pbook-consent mt-md px-md py-sm">

                <!-- ① 预约通知类短信（非营销） -->
                <label class="row items-start no-wrap mt-sm">
                  <input type="checkbox" v-model="smsNotifyConsent" class="mr-sm"/>
                  <span class="col pbook-disclosure">{{ $t('smsProgram.sms_notify_consent') }}</span>
                </label>

                <!-- ② 营销类短信，与①完全独立 -->
                <label class="row items-start no-wrap mt-sm">
                  <input type="checkbox" v-model="marketingConsent" class="mr-sm"/>
                  <span class="col pbook-disclosure">{{ $t('smsProgram.marketing_consent') }}</span>
                </label>

                <!-- 资费/退订/政策链接：两个勾选框共用的说明 -->
                <div class="pbook-disclosure mt-sm">
                  {{ $t('smsProgram.sms_consent_terms') }}<router-link class="pbook-link" :to="{name: 'policyPrivacy'}"
                               target="_blank" rel="noopener">{{ $t('policy.privacy') }}</router-link>{{ $t('policy.and') }}<router-link
                      class="pbook-link" :to="{name: 'policyTerms'}" target="_blank" rel="noopener">{{ $t('policy.terms') }}</router-link>{{ $t('smsProgram.sms_disclosure_suffix') }}
                </div>
              </div>
            </div>

          </template>

        </div>

        <details class="pbook-rules" open :key="step">
          <summary>{{ $t('booking.rules') }}</summary>
          <div>{{ notice.note }}</div>
          <div>{{ bookingPolicy }}</div>
        </details>
        <div v-if="showSelect && selectedSlot" class="pbook-picked-time" role="status">
          <SpaIcon name="event_available" class="promo-accent" size="22px"/>
          <strong>{{ formatDateTime(selectedSlot) }}</strong>
          <span v-if="groupTotalAmount != null">{{ $t('booking.total_amount', {amount: '$' + groupTotalAmount}) }}</span>
        </div>

        <!-- 底部操作：两步模式为上一步/下一步/预约；单步模式只留一个提交按钮 -->
        <div v-show="showConfirm || selectedSlot" ref="actionEl" class="row items-center mt-md pbook-actions"
             :class="singleStep || step === 1 ? 'justify-center' : 'justify-between'">
          <button v-if="!singleStep && step > 1" class="promo-book-btn pbook-btn-sm pbook-btn-ghost"
                  :disabled="submitting" @click="toSelectStep">
            {{ $t('booking.prev') }}
          </button>
          <button v-if="!singleStep && step === 1" class="promo-book-btn pbook-btn-sm" @click="toConfirmStep">
            {{ $t('booking.review_details') }} <SpaIcon name="arrow_forward" size="19px"/>
          </button>
          <button v-else class="promo-book-btn pbook-btn-sm" :disabled="submitting" @click="doBook">
            <span v-if="submitting" class="spinner mr-sm" style="font-size: 1rem" role="status" :aria-label="$t('loading')"/>
            {{ availableForPrepay && payOnline ? $t('booking.prepaid.review') : $t('booking.book_now') }}
          </button>
        </div>

      </div>

    </div>

    <!-- 预约通知短信没勾时，点「立即预约」先问一次：同意并预约 / 不接受短信通知并预约。两个按钮都会下单——
         不勾也必须能预约（A2P 10DLC 30923 forced consent），这里只是把不勾的后果说清楚。
         「同意」= 把上面的勾选框勾上再提交，与手动勾选完全等价（记的文案版本一样），
         所以框里原样展示勾选框的文案与资费 / 退订说明，顾客是对着同一段话点的同意。点框外或按 Esc = 不预约 -->
    <SpaDialog v-model="reviewOpen" :aria-label="$t('booking.prepaid.review')" :persistent="submitting">
      <div v-if="review" class="pbook-dialog column">
        <div class="pbook-dialog-title">{{ $t('booking.prepaid.' + review.quote.price.offer) }}</div>
        <p>{{ review.body.bookTimeStr }} · {{ review.store }} · {{ review.service }}</p>
        <strong>{{ $t('booking.prepaid.total', {amount: money(review.quote.price.payableAmount)}) }}</strong>
        <p>{{ $t(review.quote.freeCancellationOpen ? 'booking.prepaid.deadline' : 'booking.prepaid.deadline_passed', {time: review.quote.freeUntil}) }}</p>
        <p>{{ $t('booking.prepaid.terms', {refund: money(review.quote.lateRefund)}) }}</p>
        <a href="/terms" target="_blank" rel="noopener">{{ $t('policy.terms') }}</a>
        <label class="choice my-md"><input type="checkbox" v-model="consent"/>{{ $t('booking.prepaid.consent') }}</label>
        <button class="promo-book-btn" :disabled="!consent || submitting" @click="startCheckout">{{ $t('booking.prepaid.pay') }}</button>
        <button class="plain-btn" :disabled="submitting" @click="reviewOpen=false">{{ $t('booking.dialog_cancel') }}</button>
      </div>
    </SpaDialog>
    <SpaDialog v-model="receiptOpen" :aria-label="$t('booking.prepaid.' + receiptState)">
      <div class="pbook-dialog column">
        <p>{{ $t('booking.prepaid.' + receiptState) }}</p>
        <button v-if="receiptState==='waiting'" class="plain-btn" @click="refreshReceipt(false)">{{ $t('booking.prepaid.refresh') }}</button>
        <button class="plain-btn" @click="receiptOpen=false">{{ $t('booking.close') }}</button>
      </div>
    </SpaDialog>
    <SpaDialog v-model="smsPromptVisible" :aria-label="$t('booking.sms_prompt.title')">
      <div class="pbook-dialog column">
        <div class="pbook-dialog-title" tabindex="-1" autofocus>{{ $t('booking.sms_prompt.title') }}</div>
        <div class="mt-sm">{{ $t('booking.sms_prompt.content') }}</div>
        <div class="pbook-dialog-quote mt-md px-md py-sm">{{ $t('smsProgram.sms_notify_consent') }}</div>
        <div class="pbook-disclosure mt-sm">
          {{ $t('smsProgram.sms_consent_terms') }}<router-link class="pbook-link" :to="{name: 'policyPrivacy'}"
                       target="_blank" rel="noopener">{{ $t('policy.privacy') }}</router-link>{{ $t('policy.and') }}<router-link
              class="pbook-link" :to="{name: 'policyTerms'}" target="_blank" rel="noopener">{{ $t('policy.terms') }}</router-link>{{ $t('smsProgram.sms_disclosure_suffix') }}
        </div>
        <button class="pbook-dialog-btn mt-lg" @click="answerSmsPrompt(true)">
          {{ $t('booking.sms_prompt.agree_and_book') }}
        </button>
        <button class="pbook-dialog-btn pbook-dialog-btn-ghost mt-sm" @click="answerSmsPrompt(false)">
          {{ $t('booking.sms_prompt.book_without') }}
        </button>
      </div>
    </SpaDialog>
  </div>

</template>


<script setup>
import SpaIcon from '@/ui/components/SpaIcon.vue'
import SpaSelect from '@/ui/components/SpaSelect.vue'
import SpaDialog from '@/ui/components/SpaDialog.vue'
import SpaField from '@/ui/components/SpaField.vue'

import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from "vue";
import {TENANT, homeStoreFromQuery, localized} from '@/constants/home-content.js'
import {filterServices, sortByPrice, groupTimes, dayLabels, paymentOptions} from './presentation.js'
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
const peopleEl = ref(null)
const emit = defineEmits(['location-change'])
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
  branchId: {type: String, default: ''},
  offer: Object,
  checkoutEnabled: Boolean,
})

const offerCopy = computed(() => localized(props.offer?.content, i18n.global.locale.value))
const notice = computed(() => {
  const lang = i18n.global.locale.value
  return {...TENANT.notices[lang], ...homeStoreFromQuery(props.branchId)?.notices?.[lang]}
})
const bookingPolicy = computed(() => props.offer ? notice.value.offlinePolicy : notice.value.policy)

const step = ref(1)
const submitting = ref(false)
const money = value => Number(value).toFixed(2)
// 活动切换不重查时段，也不改变接口数据。活动页不暴露时段折扣或支付入口。
const slotPayments = ref({enabled: false, prices: {}})
const payment = computed(() => paymentOptions({
  offer: props.offer,
  slots: slotPayments.value,
  party: isParty.value,
  skillCount: selectedSkillIds.value.length,
  selectedSlot: selectedSlot.value,
  checkoutEnabled: props.checkoutEnabled,
}))
const payOnline = ref(false)
const review = ref(null)
const reviewOpen = ref(false)
const consent = ref(false)
const receiptState = ref('waiting')
const receiptOpen = ref(false)
const availableForPrepay = computed(() => payment.value.canPrepay)
const priceNote = computed(() => offerCopy.value?.priceNote ??
    t(availableForPrepay.value ? 'booking.price_note' : 'booking.in_store_price_note'))

// 切店或切换活动时让进行中的报价失效，避免旧弹窗覆盖新选择。
let bookingVersion = 0
function resetCheckout() {
  bookingVersion++
  payOnline.value = false
  reviewOpen.value = false
  consent.value = false
  review.value = null
  smsPromptVisible.value = false
}
watch(() => props.offer, resetCheckout)

async function startCheckout() {
  if (props.offer || !availableForPrepay.value || !review.value || !consent.value || submitting.value) return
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
  // 首次成功取得订单状态后移除一次性回跳参数。后续轮询仍用本次的 receiptRef。
  const route = thisRouter.currentRoute.value
  if (route.query.payment === receiptRef) {
    const {payment, abandon: abandoned, ...query} = route.query
    thisRouter.replace({path: route.path, query, hash: route.hash})
  }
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
const showStores = ref(false)
const skillList = ref([])
// 未来 14 天可约时间：dateStr -> ['yyyy-MM-dd HH:mm']，一次拉整窗，无时间的日期在日历上置灰
const slotsByDate = ref({})

const loadingStores = ref(false)
const loadingSkills = ref(false)
const loadingSlots = ref(false)

const selectedStoreId = ref("")
const nearbyStore = ref(null)
const locating = ref(false)
const locationFailed = ref(false)
let locationRequest = 0
let scrollAfterSelection = ''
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

// 跨月时也直接展开第一个有空位的日期。
const firstAvailableDate = computed(() => windowDates.value.find(d => (slotsByDate.value[d] || []).length) || '')

// 日期和项目筛选只读取接口已返回的列表，不改请求参数及下单值。
const shownDate = computed(() => selectedDate.value || firstAvailableDate.value)
const periods = computed(() => groupTimes(slotsByDate.value[shownDate.value] || []))
const dateLabels = computed(() => dayLabels(windowDates.value, i18n.global.locale.value))
function dayLabel(date) {
  const state = date === firstAvailableDate.value ? t('booking.first_day') :
      slotsByDate.value[date].length ? t('booking.available_day') : t('booking.unavailable_day')
  return [date, dateLabels.value[date].weekday, state].filter(Boolean).join(' ')
}

const search = ref('')
const duration = ref('')
const durations = computed(() =>
    [...new Set(mainSkillList.value.map(skill => skill.consumeMinutes))].sort((a, b) => a - b))
const durationOptions = computed(() => [
  {value: '', label: t('booking.duration')},
  ...durations.value.map(value => ({value, label: value + ' ' + t('booking.minutes')})),
])
const priceOrder = ref('')
const priceOptions = computed(() => [
  {value: '', label: t('booking.price_sort.default'), short: t('booking.price_sort.label')},
  {value: 'asc', label: t('booking.price_sort.asc'), short: t('booking.price_sort.price') + ' ↑'},
  {value: 'desc', label: t('booking.price_sort.desc'), short: t('booking.price_sort.price') + ' ↓'},
])
const visibleSkills = computed(() => sortByPrice(
    filterServices(mainSkillList.value, search.value, duration.value), priceOrder.value))
const visibleAddons = computed(() => sortByPrice(availableAddonSkillList.value, priceOrder.value))

function clearFilters() {
  search.value = ''
  duration.value = ''
}

function displayDuration(skill) {
  return skill.addonOnly && skill.consumeMinutes === 0
      ? t('booking.same_duration') : skill.consumeMinutes + ' ' + t('booking.minutes')
}

watch([selectedStoreId, currentPerson], clearFilters)

// 链接和首屏使用配置标识，实际预约使用接口返回的门店 ID。
function branchFor(store) {
  const phone = normalizeNational(store?.phone)
  if (phone.length === 10) return TENANT.stores.find(s => normalizeNational(s.phone) === phone)
}

function syncBranch() {
  if (props.singleStep) return
  const id = props.branchId
  const selected = id && storeList.value.find(store => branchFor(store)?.id === id)
  clearLocation()
  if (selected?.id === selectedStoreId.value) return
  if (selected) {
    applyStore(selected)
    if (scrollAfterSelection === id) scrollTo(peopleEl.value, 'start')
  } else if (selectedStoreId.value) {
    applyStore(null)
  }
  scrollAfterSelection = ''
}
watch([() => props.branchId, storeList], syncBranch)

function nextGuest() {
  const index = memberSkillLists.value.findIndex(ids => !ids.length)
  if (index >= 0) goPerson(index - currentPerson.value)
}

function goToTime() {
  timeSecEl.value?.scrollIntoView({behavior: scrollBehavior(), block: 'start'})
}

function loadStores() {
  loadingStores.value = true
  portalBookingStores().then(res => {
    loadingStores.value = false
    if (!res || !res.data || !res.data.data) {
      return
    }
    storeList.value = res.data.data
  })
}

// 换店保留人数，重置所选项目和时间。返回品牌时取消选择，不加载其他店的项目。
function applyStore(s) {
  resetCheckout()
  showStores.value = false
  step.value = 1
  created.value = false
  selectedStoreId.value = s?.id || ''
  if (s && !partySize.value) partySize.value = 1
  memberSkills.value = memberSkills.value.map(() => [])
  currentPerson.value = 0
  selectedDate.value = ""
  skillList.value = []
  serviceSelectedTracked = false
  if (s) loadSkills()
  else {
    skillReqSeq++
    loadingSkills.value = false
  }
}

function clearLocation() {
  locationRequest++
  locating.value = false
  locationFailed.value = false
  nearbyStore.value = null
}

// 只有主动点击时才请求定位。结果只用于推荐，须顾客确认后才切店。
async function findNearby() {
  if (locating.value || props.branchId || selectedStoreId.value) return
  clearLocation()
  const request = locationRequest
  locating.value = true
  const pos = await currentPosition()
  if (request !== locationRequest || props.branchId || selectedStoreId.value) return
  locating.value = false
  nearbyStore.value = nearestStore(storeList.value, pos)
  locationFailed.value = !nearbyStore.value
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
  // 连续改选时，正在返回的上一次时段不能覆盖当前的加载状态。
  ++slotReqSeq
  slotPayments.value = {enabled: false, prices: {}}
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
    const enabled = prepaidBookingEnabled && !party && days.some(day => day.onlinePayment)
    slotPayments.value = {enabled, prices: enabled ? Object.assign({}, ...days.map(day => day.happyTimePrices || {})) : {}}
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
  showStores.value = false
  if (selectedStoreId.value === s.id) return scrollTo(peopleEl.value, 'start')
  const branch = branchFor(s)
  if (!props.singleStep && !branch) {
    notifyTopWarning(t('booking.unmatched_store'))
    return
  }
  clearLocation()
  if (props.singleStep) {
    applyStore(s)
  } else {
    // 由路由统一驱动选店，避免一次点击重复请求服务列表。
    scrollAfterSelection = branch.id
    emit('location-change', branch.id)
  }
  trackCustom('StoreSelected')
  gaEvent('select_store')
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
    scrollTo(timeSecEl.value, 'start')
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

// 默认仅展开最早有空位的一天。顾客仍须手动选择时刻。
function selectDate(date) {
  if (shownDate.value === date) return
  selectedDate.value = date
  selectedSlot.value = ''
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
    el.scrollIntoView({behavior: scrollBehavior(), block: 'start'})
  }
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
  const version = bookingVersion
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
        ...bookingAttributionParams(),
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
    if (version !== bookingVersion) return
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
      ...bookingAttributionParams(),
    }
    // 单人照旧走 /create；两位及以上走 /create/party（同一时间开始、每人一张单、全成或全不成；备注抄到每一张）
    if (availableForPrepay.value && payOnline.value) {
      const params = {...body, skillIdList: memberSkillLists.value[0], landingPath: thisRouter.currentRoute.value.path,
        platform: globalState.platform || ''}
      const response = await prepaidQuote(params)
      if (version !== bookingVersion || !availableForPrepay.value || !response) return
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
          ? memberSkillLists.value.map(ids => namesOf(ids))
          : selectedSkillNames.value,
      slot: selectedSlot.value,
      people: partySize.value,
    }
    created.value = true
    notifyTopPositive(t('booking.create_success'))
    // Meta 把 Schedule 当转化事件看：不带 value/currency 就没法算广告 ROI，
    // 事件管理工具会一直报「缺少货币字段」。金额取本次所选项目合计（门户可选项目均已保证配价>0）
    track('Schedule', {value: Number(groupTotalAmount.value) || 0, currency: 'USD'})
    // GA4 转化按首次落地路径的门店归因。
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
  syncBranch()
  jumpToSelf()
}

/**
 * 把预约区滚到导航下方。首页的「Book now」按钮也调用它，故对外暴露。
 *
 * @param instant true = 直接跳，不平滑滚动（见 jumpToSelf）
 */
function scrollToSelf(instant = false) {
  const el = rootEl.value
  if (!el) {
    return
  }
  el.scrollIntoView({block: 'start', behavior: instant ? 'auto' : scrollBehavior()})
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

defineExpose({scrollToSelf, submitting})

</script>


<style scoped lang="scss">

// 与 WebPromo 同一套配色（固定，不随站内主题切换）
$promo-red: #cc2e2d;

.pbook-root {
  color: #2a2020;
  font-size: 15px;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  scroll-margin-top: 1rem;
  .promo-h2 { margin-bottom: 28px !important; }
}

.pbook-card {
  // 单列表单，宽屏下不铺满 1080 的容器宽度，保持一份表单该有的阅读宽度
  max-width: 1000px;
  width: 100%;
  margin: 0 auto;
  background: #fff;
  border: 1px solid #ece4e2;
  border-radius: 1rem;
  box-shadow: 0 10px 28px rgba(113, 49, 49, .05);
  &.pbook-confirm { max-width: 750px; }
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
  color: #6b6261;
  font-size: .9rem;
}

// 到店活动须知：确认步骤顶部的整块提示。浅红底 + 红框，和页面里其它灰色小字说明拉开层级，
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
  color: inherit;
  text-align: left;
  font-size: 15px;
  font-family: inherit;
  padding: 14px 15px;
  border: 1px solid #ece4e2;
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
  background-color: #fff6f5;
  box-shadow: inset 0 0 0 1px $promo-red;
}

.pbook-option-name {
  font-weight: 600;
}

// ===== 附加项目 =====
.pbook-addon-title {
  font-weight: 600;
  font-size: .9rem;
}

.pbook-nearby { margin-bottom: 12px; }
.pbook-locate, .pbook-recommend {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 6px 0;
  font: inherit;
  font-size: 14px;
  font-weight: 600;
  border: none;
  background: transparent;
  color: $promo-red;
  cursor: pointer;
  &:disabled { opacity: .65; cursor: progress; }
}
.pbook-recommend {
  padding: 12px 16px;
  width: 100%;
  justify-content: space-between;
  background: #fff6f4;
  border-radius: 12px;
  text-align: left;
  .pbook-option-sub { display: block; margin-top: 4px; font-weight: 400; }
}

.pbook-stores, .pbook-size-list, .pbook-skill-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.pbook-location .pbook-option-sub { display: block; margin: 5px 0 0 25px; }
.pbook-change-store { display: none; }
.pbook-size-list { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.pbook-size {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-weight: 600;
  min-height: 48px;
  &.pbook-option-active { color: $promo-red; }
}
.pbook-guests, .pbook-picked, .pbook-progress {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  button {
    background: #fff;
    border: 1px solid #e6dcd9;
    color: #554542;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    border-radius: 18px;
    padding: 7px 12px;
    font-weight: 550;
    overflow-wrap: anywhere;
  }
  button[aria-pressed=true], .pbook-jump {
    background: $promo-red;
    color: white;
    border-color: $promo-red;
  }
}
.pbook-picked button:not(.pbook-jump) { background: #fff6f5; color: #97302c; border-color: #f3d5d3; }
.pbook-progress { justify-content: space-between; margin: 14px 0 0; }
.pbook-filters {
  display: flex;
  gap: 12px;
  margin-bottom: 14px;
  .pbook-search {
    display: flex;
    border: 1px solid #ded6d3;
    border-radius: 12px;
    align-items: center;
    color: #554542;
    background: #fff;
    padding: 0 12px;
    min-height: 46px;
    font-size: 16px;
    &:focus-within { border-color: $promo-red; }
  }
  .pbook-search {
    flex: 1;
    min-width: 0;
    gap: 8px;
    input { min-width: 0; width: 100%; height: 42px; border: none; outline: none; }
  }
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

.pbook-skill {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  justify-content: space-between;
  gap: 6px;
}
.pbook-skill-icon { color: $promo-red; }
.pbook-skill-name {
  overflow-wrap: anywhere;
  min-width: 0;
}
// 勾选图标对齐名字第一行（名字行高 21px、图标 16px，往下让 2.5px）：单行时与原先垂直居中的位置一样
.pbook-skill-icon {
  margin-top: .15rem;
}

// 金额 + 时长：同一行，位于项目名称下方（与名称左对齐，让开前面的勾选图标）
.pbook-skill-meta {
  margin-top: .25rem;
  // 左缩进 = 图标 1rem + mr-sm .5rem
  padding-left: 1.5rem;
  white-space: nowrap;
}

.pbook-option-sub {
  color: #6b6261;
  font-size: 14px;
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
  color: #413636;
  font-family: inherit;
  background: #fff;
  min-height: 44px;
  padding: 5px 3px;
  border: 1px solid #ece4e2;
  border-radius: 10px;
  font-size: 14px;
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

.pbook-days, .pbook-times {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 8px;
}
.pbook-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 20px;
  font-size: 13px;
  color: #524644;
  margin: 14px 0 9px;
  span { display: inline-flex; align-items: center; gap: 6px; }
  span::before {
    content: '';
    width: 17px;
    height: 15px;
    border-radius: 4px;
  }
  span:last-child::before {
    background-image: linear-gradient(#808086, #808086);
    background-size: 11px 1px;
    background-repeat: no-repeat;
    background-position: center;
  }
}
// 图例直接复用日期卡片的样式，选中日期单独使用实色。
.pbook-days button, .pbook-legend span:first-child::before {
  background-color: #fffafa;
  border: 1px solid #df9994;
}
.pbook-days button:disabled, .pbook-legend span:last-child::before {
  background-color: #ebebed;
  border: 1px solid #dedee2;
}
.pbook-days button {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 3px;
  border-radius: 12px;
  color: #762926;
  font-size: 14px;
  min-height: 54px;
  padding: 10px 0;
  strong { font-size: 16px; color: #391d1a; }
  &:disabled {
    color: #717178;
    cursor: not-allowed;
    opacity: 1;
    strong { font-weight: 500; text-decoration: line-through; color: inherit; }
  }
  &:hover:not(:disabled) { border-color: $promo-red; box-shadow: inset 0 0 0 1px $promo-red; }
  &[aria-pressed=true] {
    background-color: $promo-red;
    color: white;
    border-color: $promo-red;
    strong { color: inherit; }
  }
}
.pbook-day-title {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  margin-top: 18px;
  span { font-size: 13px; color: $promo-red; }
}
.pbook-period { margin-top: 14px; }
.pbook-times {
  margin-top: 8px;
  grid-template-columns: repeat(auto-fit, minmax(min(112px, 100%), 1fr));
}
.pbook-picked-time {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 6px 10px;
  margin-top: 22px;
  font-size: 16px;
}

// ===== 汇总 / 表单 =====
.pbook-summary {
  background: #fcf8f7;
  border: 1px solid #ece4e2;
  border-radius: .8rem;
  padding: .9rem 1rem;
  font-size: .92rem;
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
  color: #6b6261;
  font-size: 13px;
  line-height: 1.5;
}

.pbook-disclosure .pbook-link {
  color: $promo-red;
  text-decoration: underline;
}

// 两个阶段共用同一张表单
.pbook-steps, .pbook-steps > div, .pbook-step-dot {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}
.pbook-steps {
  padding-bottom: 22px;
  border-bottom: 1px solid #f0e9e7;
  margin-bottom: 24px;
  font-weight: 600;
  color: #706563;
}
.pbook-step-dot {
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 50%;
  font-size: 14px;
  background: #f4f1f1;
}
.pbook-step-active {
  color: $promo-red;
  .pbook-step-dot { background: $promo-red; color: white; }
}
.pbook-step-line { width: 72px; height: 1px; background: #eadfdd; margin: 0 12px; }
.pbook-rules {
  margin-top: 22px;
  padding: 14px 18px;
  border-radius: 14px;
  background: #fff6f4;
  border: 1px solid #f4d8d4;
  font-size: 14px;
  color: #524340;
  line-height: 1.65;
  summary { color: #972322; font-size: 16px; font-weight: 650; cursor: pointer; }
  > div { margin-top: 8px; }
}
.pbook-step-note {
  margin-top: 12px;
  line-height: 1.6;
  align-self: stretch;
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

  &:hover:not(:disabled) {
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
  background: #fcf8f7;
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

@media (max-width: 900px) {
  .pbook-skill-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pbook-stores { grid-template-columns: 1fr; }
  .pbook-stores.is-condensed .pbook-location:not(.pbook-option-active) { display: none; }
  .pbook-change-store {
    display: flex;
    align-items: center;
    margin-left: auto;
    padding: 6px 0 6px 8px;
    border: none;
    background: transparent;
    color: $promo-red;
    font-size: 14px;
    font-weight: 600;
  }
  .pbook-location { padding: 12px; }
  .pbook-location .pbook-option-sub { margin-top: 2px; }
}

@media (max-width: 700px) {
  .pbook-root .promo-container { width: calc(100% - 20px); }
  .pbook-card { padding: 18px 14px; }
  .pbook-steps {
    padding-bottom: 16px;
    margin-bottom: 18px;
    font-size: 13px;
    gap: 6px;
    > div { gap: 6px; }
  }
  .pbook-step-line { width: 24px; margin: 0; }
  .pbook-step-dot { width: 23px; height: 23px; }
  .pbook-size-list { gap: 6px; }
  .pbook-size-list:lang(es) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .pbook-size { padding: 8px 1px; font-size: 13px; }
  .pbook-size .spa-icon { display: none; }
  .pbook-filters {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
    .pbook-search { grid-column: 1 / -1; }
    .duration-select :deep(.select-menu) { left: 0; right: auto; }
  }
  .pbook-days { gap: 4px; }
  .pbook-days button {
    padding: 7px 0;
    font-size: 11px;
    border-radius: 8px;
    strong { font-size: 13px; }
  }
  .pbook-times { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; }
  .pbook-slot small { font-size: 11px; white-space: normal; }
  .pbook-skill-list { gap: 8px; }
  .pbook-skill { padding: 10px; }
  .pbook-skill-meta { padding-left: 0; flex-wrap: wrap; }
  .pbook-actions { gap: 10px; }
  .pbook-btn-sm { flex: auto; font-size: 15px; padding-inline: 12px; }
  .pbook-input :deep(input), .pbook-input :deep(textarea) { font-size: 16px; }
  .pbook-code-btn { padding: 9px 8px; }
  .pbook-summary > div { gap: 3px; overflow-wrap: anywhere; }
  .pbook-summary { padding: 12px; }
}

@media (max-width: 480px) {
  .pbook-skill-list { grid-template-columns: 1fr; }
  .pbook-skill { flex-direction: row; align-items: center; }
  .pbook-skill-meta { flex-direction: column; align-items: flex-end; flex: none; margin: 0; }
  .pbook-skill-meta .pbook-price { margin-right: 0; }
  .pbook-skill-name { font-size: 14px; }
  .pbook-skill > .row { min-width: 0; }
  .pbook-recap-item { font-size: 13px; }
  .pbook-recap-item .ml-md { margin-left: 7px; }
}

@media (max-width: 360px) {
  .pbook-filters :deep(.select-trigger) {
    font-size: 13px;
    padding-left: 10px;
    gap: 4px;
  }
}
</style>
