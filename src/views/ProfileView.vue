<script setup>
import { reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { api } from '@/api'
import FormField from '@/components/FormField.vue'
import ListState from '@/components/ListState.vue'
import ModalDialog from '@/components/ModalDialog.vue'
import PageHeader from '@/components/PageHeader.vue'
import { useAction } from '@/composables/useAction'
import { usePolling } from '@/composables/usePolling'
import { endSession, renameSessionUser } from '@/composables/useSession'
import { toast } from '@/composables/useToast'
import { ROLE } from '@/lib/labels'
import { fullTime } from '@/lib/time'

const router = useRouter()
const me = usePolling(() => api.me())
const profile = reactive({ name: '', currentPassword: '' })
const password = reactive({ newPassword: '', confirm: '', currentPassword: '' })
const mismatch = ref(false)
watch(() => me.data, (data) => data && (profile.name = data.name))

/** 비밀번호를 바꾸거나 탈퇴하면 서버가 모든 로그인을 지운다. 이 화면도 바로 로그인 화면으로 보낸다 */
function signOut(reason) {
  endSession()
  router.push({ path: '/login', query: { [reason]: 1 } })
}

const rename = useAction(async () => {
  me.data = await api.updateMe({ ...profile })
  renameSessionUser(me.data.name)
  profile.currentPassword = ''
  toast('이름을 바꿨습니다.')
})
const changePassword = useAction(async () => {
  await api.updateMe({ newPassword: password.newPassword, currentPassword: password.currentPassword })
  signOut('password')
})
function submitPassword() {
  mismatch.value = password.newPassword !== password.confirm
  if (!mismatch.value) changePassword.run()
}

const leaving = ref(false)
const leavePassword = ref('')
const leave = useAction(async () => {
  await api.deactivateMe({ currentPassword: leavePassword.value })
  signOut('left')
})
</script>

<template>
  <PageHeader title="내 정보" />
  <ListState :state="me">
    <div class="stack narrow">
      <section class="card card-pad">
        <dl class="facts">
          <dt>아이디</dt>
          <dd>{{ me.data.loginId }}</dd>
          <dt>역할</dt>
          <dd>{{ ROLE[me.data.role] }} <span class="muted">(본인이 바꿀 수 없음)</span></dd>
          <dt>가입일</dt>
          <dd class="num">{{ fullTime(me.data.createdAt) }}</dd>
        </dl>
      </section>

      <section class="card card-pad">
        <div class="card-head"><h2>이름 변경</h2></div>
        <form novalidate @submit.prevent="rename.run()">
          <FormField v-slot="{ id, invalid }" label="이름" :error="rename.error?.field('name')">
            <input :id="id" v-model.trim="profile.name" class="input" autocomplete="name" maxlength="80" :aria-invalid="invalid" />
          </FormField>
          <FormField v-slot="{ id, invalid }" label="현재 비밀번호" :error="rename.error?.field('currentPassword')">
            <input :id="id" v-model="profile.currentPassword" class="input" type="password" autocomplete="current-password" :aria-invalid="invalid" />
          </FormField>
          <p v-if="rename.error && !rename.error.fieldErrors.length" class="note is-bad" role="alert">{{ rename.error.message }}</p>
          <div class="actions"><button class="btn primary" type="submit" :disabled="rename.busy">이름 저장</button></div>
        </form>
      </section>

      <section class="card card-pad">
        <div class="card-head"><h2>비밀번호 변경</h2></div>
        <form novalidate @submit.prevent="submitPassword">
          <FormField v-slot="{ id, invalid, describedby }" label="새 비밀번호" hint="공백 없는 영문, 숫자, 특수문자 8~64자" :error="changePassword.error?.field('newPassword')">
            <input :id="id" v-model="password.newPassword" class="input" type="password" autocomplete="new-password" :aria-invalid="invalid" :aria-describedby="describedby" />
          </FormField>
          <FormField v-slot="{ id, invalid }" label="새 비밀번호 확인" :error="mismatch ? '비밀번호가 서로 다릅니다' : ''">
            <input :id="id" v-model="password.confirm" class="input" type="password" autocomplete="new-password" :aria-invalid="invalid" />
          </FormField>
          <FormField v-slot="{ id, invalid }" label="현재 비밀번호" :error="changePassword.error?.field('currentPassword')">
            <input :id="id" v-model="password.currentPassword" class="input" type="password" autocomplete="current-password" :aria-invalid="invalid" />
          </FormField>
          <p class="small muted">바꾸면 모든 기기에서 로그아웃되고, 새 비밀번호로 다시 로그인합니다.</p>
          <p v-if="changePassword.error && !changePassword.error.fieldErrors.length" class="note is-bad" role="alert">{{ changePassword.error.message }}</p>
          <div class="actions"><button class="btn primary" type="submit" :disabled="changePassword.busy">비밀번호 변경</button></div>
        </form>
      </section>

      <section class="card card-pad leave">
        <div>
          <h2>탈퇴</h2>
          <p class="small sub">계정만 사용할 수 없게 되고, 작성한 조치와 판단 기록은 남습니다.</p>
        </div>
        <button class="btn danger" type="button" @click="leaving = true">탈퇴하기</button>
      </section>
    </div>
  </ListState>

  <ModalDialog v-if="leaving" title="계정을 탈퇴할까요?" :busy="leave.busy" @close="leaving = false">
    <p class="sub">같은 아이디로 다시 가입할 수 없습니다. 계속하려면 현재 비밀번호를 입력하세요.</p>
    <form novalidate @submit.prevent="leave.run()">
      <FormField v-slot="{ id, invalid }" label="현재 비밀번호" :error="leave.error?.field('currentPassword') ?? leave.error?.message">
        <input :id="id" v-model="leavePassword" class="input" type="password" autocomplete="current-password" autofocus :aria-invalid="invalid" />
      </FormField>
      <div class="actions end">
        <button class="btn" type="button" :disabled="leave.busy" @click="leaving = false">취소</button>
        <button class="btn primary danger" type="submit" :disabled="leave.busy">탈퇴</button>
      </div>
    </form>
  </ModalDialog>
</template>

<style scoped>
.narrow {
  max-width: 560px;
}
form {
  display: grid;
  gap: 16px;
}
.leave {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 20px;
}
.end {
  justify-content: flex-end;
}
</style>
