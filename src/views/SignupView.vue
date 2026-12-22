<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import FormField from '@/components/FormField.vue'
import VisitorLayout from '@/components/VisitorLayout.vue'
import { useAction } from '@/composables/useAction'

const router = useRouter()
const form = reactive({ loginId: '', name: '', password: '', confirm: '' })
const mismatch = ref(false)

const join = useAction(async () => {
  const { confirm, ...body } = form
  await api.signup(body)
  router.push({ path: '/login', query: { joined: 1 } })
})
function submit() {
  mismatch.value = form.password !== form.confirm
  if (!mismatch.value) join.run()
}
</script>

<template>
  <VisitorLayout title="회원가입">
    <form novalidate @submit.prevent="submit">
      <FormField v-slot="{ id, invalid, describedby }" label="아이디" hint="영문, 숫자, 기호(. _ -) 4~60자" :error="join.error?.field('loginId')">
        <input :id="id" v-model.trim="form.loginId" class="input" autocomplete="username" autocapitalize="off" autofocus :aria-invalid="invalid" :aria-describedby="describedby" />
      </FormField>
      <FormField v-slot="{ id, invalid, describedby }" label="이름" :error="join.error?.field('name')">
        <input :id="id" v-model.trim="form.name" class="input" autocomplete="name" maxlength="80" :aria-invalid="invalid" :aria-describedby="describedby" />
      </FormField>
      <FormField v-slot="{ id, invalid, describedby }" label="비밀번호" hint="공백 없는 영문, 숫자, 특수문자 8~64자" :error="join.error?.field('password')">
        <input :id="id" v-model="form.password" class="input" type="password" autocomplete="new-password" maxlength="64" :aria-invalid="invalid" :aria-describedby="describedby" />
      </FormField>
      <FormField v-slot="{ id, invalid, describedby }" label="비밀번호 확인" :error="mismatch ? '비밀번호가 서로 다릅니다' : ''">
        <input :id="id" v-model="form.confirm" class="input" type="password" autocomplete="new-password" maxlength="64" :aria-invalid="invalid" :aria-describedby="describedby" />
      </FormField>
      <p v-if="join.error && !join.error.fieldErrors.length" class="note is-bad" role="alert">{{ join.error.message }}</p>
      <button class="btn primary wide" type="submit" :disabled="join.busy">{{ join.busy ? '가입 중' : '가입하기' }}</button>
    </form>
    <p class="small sub">
      가입하면 생산 담당자로 시작합니다. 품질관리 권한은 관리자가 따로 부여합니다.
      이미 계정이 있으면 <RouterLink to="/login" class="link">로그인</RouterLink>하세요.
    </p>
  </VisitorLayout>
</template>

<style scoped>
form {
  display: grid;
  gap: 16px;
}
.input,
form .btn {
  height: 40px;
}
</style>
