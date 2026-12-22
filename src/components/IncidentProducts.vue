<script setup>
// 이미 연결된 제품과, 같은 기간에 만들어진 후보를 나눠 보여 준다. 후보는 불량이 아니라 확인 대상일 뿐이다.
import { computed, reactive, ref } from 'vue'
import { api } from '@/api'
import ListState from './ListState.vue'
import PaginationBar from './PaginationBar.vue'
import ReasonDialog from './ReasonDialog.vue'
import ScrewMark from './ScrewMark.vue'
import StatusTag from './StatusTag.vue'
import { usePolling } from '@/composables/usePolling'
import { toast } from '@/composables/useToast'
import { PRODUCT_STATUS } from '@/lib/labels'
import { shortTime } from '@/lib/time'

const props = defineProps({ detail: { type: Object, required: true } })
const emit = defineEmits(['changed'])

const incident = computed(() => props.detail.incident)
const canLink = computed(() => props.detail.allowedActions.includes('LINK_PRODUCTS'))
const query = reactive({ from: '', to: '', page: 0 })
const kst = (local) => (local ? `${local}:00+09:00` : undefined)
const candidates = usePolling(
  () => api.relatedProducts(incident.value.id, { from: kst(query.from), to: kst(query.to), page: query.page, size: 20 }),
  { source: query }
)

const chosen = reactive(new Set())
const linking = ref(false)
const toggle = (id) => (chosen.has(id) ? chosen.delete(id) : chosen.add(id))
async function link(reason) {
  const { heldProductIds } = await api.linkProducts(incident.value.id, {
    version: incident.value.version,
    productIds: [...chosen],
    reason
  })
  toast(`제품 ${chosen.size}개를 연결했고, 그중 ${heldProductIds.length}개를 새로 보류했습니다.`)
  chosen.clear()
  candidates.reload()
  emit('changed')
}
</script>

<template>
  <div class="stack">
    <section class="card">
      <div class="card-head pad"><h2>연결된 제품 {{ detail.linked.length }}개</h2></div>
      <div v-if="detail.linked.length" class="table-wrap">
        <table class="table">
          <thead>
            <tr><th scope="col">제품</th><th scope="col">좌측</th><th scope="col">우측</th><th scope="col">상태</th><th scope="col">연결 사유</th></tr>
          </thead>
          <tbody>
            <tr v-for="product in detail.linked" :key="product.id" class="row-link">
              <td class="nowrap"><RouterLink :to="`/products/${product.id}`" class="cover num">{{ product.id }}</RouterLink></td>
              <td><ScrewMark :result="product.leftResult" /></td>
              <td><ScrewMark :result="product.rightResult" /></td>
              <td><StatusTag :of="PRODUCT_STATUS" :value="product.status" /></td>
              <td class="text sub">{{ product.linkReason }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p v-else class="empty sub">연결된 제품이 없습니다</p>
    </section>

    <section class="card">
      <div class="card-head pad">
        <h2>같은 기간의 제품</h2>
        <button v-if="canLink" class="btn small primary" type="button" :disabled="!chosen.size" @click="linking = true">
          {{ chosen.size ? `선택한 ${chosen.size}개 연결하고 보류` : '연결할 제품 선택' }}
        </button>
      </div>
      <div class="scope">
        <p class="small sub">이 설비에서 만든 정규 생산 제품입니다. 불량이라는 뜻이 아니라 영향이 있었는지 확인할 후보입니다.</p>
        <form class="filters" @submit.prevent>
          <label class="field"><span class="label">시작</span><input v-model="query.from" class="input wide" type="datetime-local" @change="query.page = 0" /></label>
          <label class="field"><span class="label">끝</span><input v-model="query.to" class="input wide" type="datetime-local" @change="query.page = 0" /></label>
          <p class="small muted hint">비워 두면 첫 경보부터 {{ incident.closedAt ? '종료' : '지금' }}까지 찾습니다.</p>
        </form>
      </div>
      <ListState :state="candidates" :empty="!candidates.data?.items.length" empty-text="이 기간에 만든 제품이 없습니다">
        <div class="table-wrap">
          <table class="table">
            <thead>
              <tr>
                <th v-if="canLink" scope="col"><span class="sr-only">선택</span></th>
                <th scope="col">제품</th><th scope="col">좌측</th><th scope="col">우측</th><th scope="col">상태</th><th scope="col">첫 체결</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="product in candidates.data.items" :key="product.id" :aria-selected="chosen.has(product.id)">
                <td v-if="canLink" class="pick">
                  <input v-if="!product.linked" type="checkbox" :checked="chosen.has(product.id)" :aria-label="`${product.id} 선택`" @change="toggle(product.id)" />
                </td>
                <td class="nowrap"><RouterLink :to="`/products/${product.id}`" class="link num">{{ product.id }}</RouterLink> <span v-if="product.linked" class="small muted">연결됨</span></td>
                <td><ScrewMark :result="product.leftResult" /></td>
                <td><ScrewMark :result="product.rightResult" /></td>
                <td><StatusTag :of="PRODUCT_STATUS" :value="product.status" /></td>
                <td class="nowrap num">{{ shortTime(product.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <PaginationBar :page="candidates.data" unit="개" @change="query.page = $event" />
      </ListState>
    </section>
  </div>

  <ReasonDialog
    v-if="linking"
    :title="`제품 ${chosen.size}개를 연결할까요?`"
    label="연결 사유"
    confirm="연결하고 보류"
    :submit="link"
    @close="linking = false"
    @conflict="emit('changed')"
  >
    <p class="sub">평가 전이거나 승인 가능한 제품은 바로 보류됩니다. 이미 보류, 승인, 폐기된 제품은 연결만 합니다.</p>
  </ReasonDialog>
</template>

<style scoped>
.pad {
  margin: 0;
  padding: 16px 24px 8px;
}
.scope {
  padding: 0 24px;
}
.filters {
  margin-top: 12px;
}
.filters .field .wide {
  width: 208px;
}
.hint {
  min-height: 36px;
  display: flex;
  align-items: center;
}
.pick {
  width: 56px;
}
.empty {
  padding: 24px 24px 40px;
  text-align: center;
}
</style>
