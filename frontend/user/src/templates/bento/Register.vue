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
                  <label class="block font-semibold mb-1">{{ t(wantsCode ? 'emailCode' : 'inviteCode') }}</label>
                  <input type="text" v-model="extraValue" :placeholder="wantsCode ? t('emailCode') : 'DUJIAO888'" class="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E8EC]" />
                </div>
                <label class="flex items-center gap-2 text-[#64748B]">
                  <input type="checkbox" required v-model="agreed" class="accent-[#FF4F17]" />
                  <span>{{ $t('ledger.agreeTerms') }}</span>
                </label>
              </template><template v-else>
                <div>
                  <label class="block font-semibold mb-1">{{ $t('ledger.imageCaptchaDemo') }}</label>
                  <div class="flex gap-2">
                    <input id="authCaptcha"  :value="captcha" type="text" required class="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E6E8EC] font-mono" />
                    <span class="px-4 py-2.5 rounded-xl bg-[#F7F8FA] dark:bg-white/10 font-mono font-extrabold tracking-widest select-none">8841</span>
                  </div>
                </div>
              </template>
              <button type="submit" class="w-full py-3 rounded-full bg-[#0B0D12] dark:bg-[#FF4F17] text-white font-semibold text-sm hover:opacity-90">
                {{ isRegister && emailVerificationEnabled && !wantsCode ? t('sendEmailCode') : isRegister ? $t('ledger.registerAction') : $t('ledger.loginAction') }}
              </button>
            </form>

            <div class="text-center text-xs text-[#64748B]">
              <template v-if="isRegister">{{ $t('bento.prototype.existingAccount') }}<a @click="follow($event)" :href="loginLink.path" class="text-[#FF4F17] font-semibold">{{ $t('auth.telegramCallback.backToLogin') }}</a></template><template v-else>{{ $t('bento.prototype.needAccount') }}<a @click="follow($event)" :href="href('/register')" class="text-[#FF4F17] font-semibold">{{ $t('ledger.registerAction') }}</a></template>
            </div>
          </div>
        </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRegister } from '../../composables/useRegister'
import { useLedger } from './ledgerContext'
const { href, follow, t, toast } = useLedger()
const isRegister = true
const r=useRegister()
const { email, password, inviteCode, agreed, code, countdown, emailVerificationEnabled,
  sendCodeCaptchaEnabled, error, loginLink, handleSendCode, handleRegister }=r
const wantsCode=ref(false)
const extraValue=computed({
  get:()=>wantsCode.value ? code.value : inviteCode.value,
  set:value=>{ if (wantsCode.value) code.value=value; else inviteCode.value=value },
})
const captcha=''
async function submit() {
  if (!agreed.value) return toast.error(t('agreementRequired'))
  if (emailVerificationEnabled.value && !wantsCode.value) {
    if (sendCodeCaptchaEnabled.value) return toast.error(t('captchaUnavailable'))
    await handleSendCode()
    if (countdown.value>0) wantsCode.value=true
  } else await handleRegister()
  if (error.value) toast.error(error.value)
}
</script>

<style>
</style>
