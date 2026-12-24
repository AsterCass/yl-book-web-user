<template>

  <div class="row justify-center q-mt-xl">


    <div class="full-width row justify-center q-my-xl">
      <div style="width: 30%" class="text-center">
        {{ loginText }}
      </div>
    </div>

    <q-btn no-caps unelevated class="q-ma-md shadow-2 component-full-btn-grow" @click="backToHome(thisRouter)"
           :disable="disableHomeBtn">
      <div class="q-mx-xs">
        {{ $t('back_home') }}
      </div>
    </q-btn>

  </div>
  <div>


  </div>
</template>

<script setup>


import {defineProps, onMounted, ref} from "vue";
import {backToHome} from "@/router";
import {notifyTopPositive, notifyTopWarning} from "@/utils/notification-tools";
import {portalGithubLogin} from "@/api/portal-auth.js";
import {useI18n} from "vue-i18n";
import {useGlobalStateStore} from "@/utils/global-state";
import {useRouter} from "vue-router";
import {buildAttributionParams} from "@/utils/landing-params.js";
import {track} from "@/utils/pixel.js";

const globalState = useGlobalStateStore();
const {t} = useI18n()
const thisRouter = useRouter()

const props = defineProps({
  code: {
    type: String,
    required: false,
    default: ""
  }
})

const disableHomeBtn = ref(true);

const inLoginText = t('main_in_login_auth')
const loginFail = t('main_login_failed')
const loginSuccess = t('main_login_success')
const loginText = ref(inLoginText)


function githubLoginCallback(code) {
  portalGithubLogin({code: code, ...buildAttributionParams()}).then(res => {
    if (!res || !res.data || !res.data.data) {
      loginText.value = loginFail
      disableHomeBtn.value = false
      return
    }
    const token = res.headers.get("Yl-Token")
    if (!token) {
      loginText.value = loginFail
      disableHomeBtn.value = false
      notifyTopWarning(t('login.token_missing'))
      return
    }
    track('UserLogin')
    globalState.updateLoginToken(token)
    globalState.updateUserData(res.data.data)
    loginText.value = loginSuccess
    disableHomeBtn.value = false
    notifyTopPositive(t('main_login_success'))
    backToHome(thisRouter)
  })
}

onMounted(() => {
  if (!props.code) {
    loginText.value = loginFail
    disableHomeBtn.value = false
    notifyTopWarning(loginFail);
    return;
  }
  githubLoginCallback(props.code);
})


</script>

<style scoped lang="scss">


</style>