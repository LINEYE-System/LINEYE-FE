<script setup>
import { reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import FormField from '@/components/FormField.vue'
import VisitorLayout from '@/components/VisitorLayout.vue'
import { useAction } from '@/composables/useAction'
import { login, session } from '@/composables/useSession'

const route = useRoute()
const router = useRouter()
const form = reactive({ loginId: '', password: '' })
const notices = {
  expired: '로그인 시간이 지났습니다. 다시 로그인하면 보던 화면으로 돌아갑니다.',
  switched: '이 브라우저의 다른 탭에서 다른 계정으로 로그인했습니다. 한 브라우저에서는 한 계정만 쓸 수 있습니다.',
  joined: '가입했습니다. 만든 계정으로 로그인하세요.',
  password: '비밀번호를 바꿨습니다. 새 비밀번호로 다시 로그인하세요.',
  left: '탈퇴 처리했습니다.'
}
const notice = Object.keys(notices).find((key) => route.query[key])

const enter = useAction(async () => {
  await login({ ...form })
  // 외부 주소로 보내지 않도록 앱 안의 경로만 따른다
  const next = String(route.query.redirect ?? '')
  router.push(next.startsWith('/') && !next.startsWith('//') ? next : '/')
})
</script>

<template>
  <VisitorLayout title="로그인">
    <p v-if="notice" class="note" role="status">{{ notices[notice] }}</p>
    <p v-if="session.problem && !enter.error" class="note is-bad" role="alert">{{ session.problem }}</p>
    <form novalidate @submit.prevent="enter.run()">
      <FormField v-slot="{ id }" label="아이디" :error="enter.error?.field('loginId')">
        <input :id="id" v-model.trim="form.loginId" class="input" autocomplete="username" autocapitalize="off" autofocus />
      </FormField>
      <FormField v-slot="{ id }" label="비밀번호" :error="enter.error?.field('password')">
        <input :id="id" v-model="form.password" class="input" type="password" autocomplete="current-password" />
      </FormField>
      <p v-if="enter.error && !enter.error.fieldErrors.length" class="note is-bad" role="alert">{{ enter.error.message }}</p>
      <button class="btn primary wide" type="submit" :disabled="enter.busy">{{ enter.busy ? '확인 중' : '로그인' }}</button>
    </form>
    <p class="small sub">계정이 없으면 <RouterLink to="/signup" class="link">회원가입</RouterLink>을 하세요.</p>
  </VisitorLayout>
</template>

<style scoped>
form {
  display: grid;
  gap: 16px;
}
.input {
  height: 40px;
  font-size: 15px;
}
form .btn {
  height: 40px;
  margin-top: 4px;
}
</style>
