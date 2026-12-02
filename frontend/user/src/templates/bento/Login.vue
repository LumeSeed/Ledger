<template>
<div class="max-w-[420px] mx-auto px-4 py-10">
          <div class="bento-panel p-6 sm:p-7 space-y-5">
            <div>
              <h1 class="text-xl font-extrabold text-[#0B0D12] dark:text-white">{{ isRegister ? $t('ledger.registerTitle') : $t('ledger.loginTitle') }}</h1>
              <p class="text-xs text-[#64748B] mt-1">{{ isRegister ? $t('ledger.registerHint') : $t('ledger.loginHint') }}</p>
            </div>

            <form @submit.prevent="submit()" class="space-y-3 text-xs">
              <div>
                <label class="block font-semibold mb-1">{{ $t('ledger.emailAddress') }}</label>
                <input id="authEmail" v-model="email" type="email" required class="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EC]" />
              </div>
              <div>
                <label class="block font-semibold mb-1">{{ $t('auth.login.passwordLabel') }}</label>
                <input id="authPwd" v-model="password" type="password" required class="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EC]" />
              </div>
              <template v-if="isRegister">
                <div>
                  <label class="block font-semibold mb-1">{{ $t('ledger.inviteCode') }}</label>
                  <input type="text" placeholder="DUJIAO888" class="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EC]" />
                </div>
                <label class="flex items-center gap-2 text-[#64748B]">
                  <input type="checkbox" required checked class="accent-[#FF4F17]" />
                  <span>{{ $t('ledger.agreeTerms') }}</span>
                </label>
              </template><template v-else>
                <div v-show="needsCode">
                  <label class="block font-semibold mb-1">{{ t(step === 'totp' ? 'totpCode' : 'imageCaptcha') }}</label>
                  <div class="flex gap-2">
                    <input id="authCaptcha" v-model="captcha" type="text" :required="needsCode" class="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E6E8EC] font-mono" />
                    <span class="px-4 py-2.5 rounded-xl bg-[#F7F8FA] dark:bg-white/10 font-mono font-extrabold tracking-widest select-none" v-show="step !== 'totp'" :style="imageStyle" role="button" tabindex="0" :aria-label="t('imageCaptcha')" @keydown.enter="loadCaptcha" @click="loadCaptcha"><template v-if="imageStyle">{{ '      ' }}</template><RefreshCw :size="14" class="inline-block align-middle" v-else aria-hidden="true" /></span>
                  </div>
                </div>
              </template>
              <button type="submit" class="w-full py-3 rounded-full bg-[#0B0D12] dark:bg-[#FF4F17] text-white font-semibold text-sm hover:opacity-90">
                {{ isRegister ? $t('ledger.registerAction') : $t('ledger.loginAction') }}
              </button>
            </form>

            <div class="text-center text-xs text-[#64748B]">
              <template v-if="isRegister">{{ $t('bento.prototype.existingAccount') }}<a @click="follow($event)" :href="href('/login')" class="text-[#FF4F17] font-semibold">{{ $t('auth.telegramCallback.backToLogin') }}</a></template><template v-else>{{ $t('bento.prototype.needAccount') }}<a @click="follow($event)" :href="href('/register')" v-if="registrationEnabled" class="text-[#FF4F17] font-semibold">{{ $t('ledger.registerAction') }}</a></template>
            </div>
          </div>
        </div>
</template>

<script setup lang="ts">
import { RefreshCw } from 'lucide-vue-next'
import { computed, onMounted, ref } from 'vue'
import { captchaAPI } from '../../api'
import { useLogin } from '../../composables/useLogin'
import { useLedger } from './ledgerContext'
import { safePaymentQrImageStyle } from './ledgerOrders'
const { href, follow, t, toast } = useLedger()
const isRegister = false
const { email, password, captchaPayload, loginCaptchaEnabled, captchaProvider, step, totpCode,
  handleLogin, handleVerify2FA, error, registrationEnabled } = useLogin()
const image = ref('')
const imageStyle = computed(() => safePaymentQrImageStyle(image.value))
const needsCode = computed(() => step.value === 'totp' || loginCaptchaEnabled.value)
const captcha = computed({
  get: () => step.value === 'totp' ? totpCode.value : captchaPayload.value.captcha_code || '',
  set: value => {
    if (step.value === 'totp') totpCode.value = value
    else captchaPayload.value = { ...captchaPayload.value, captcha_code: value }
  },
})
async function loadCaptcha() {
  if (!loginCaptchaEnabled.value || captchaProvider.value !== 'image' || step.value === 'totp') return
  try {
    const {data}=await captchaAPI.image()
    captchaPayload.value={ captcha_id:data.data?.captcha_id, captcha_code:'' }
    image.value=data.data?.image_base64 || ''
  } catch { toast.error(t('captchaUnavailable')) }
}
onMounted(loadCaptcha)
async function submit() {
  if (step.value === 'totp') await handleVerify2FA()
  else {
    if (loginCaptchaEnabled.value && captchaProvider.value !== 'image') return toast.error(t('captchaUnavailable'))
    await handleLogin()
  }
  if (error.value) { toast.error(error.value); void loadCaptcha() }
}
</script>

<style>
</style>
