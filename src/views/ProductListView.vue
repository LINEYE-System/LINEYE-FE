<script setup>
import { api } from '@/api'
import FilterSelect from '@/components/FilterSelect.vue'
import ListState from '@/components/ListState.vue'
import LiveStatus from '@/components/LiveStatus.vue'
import MachineFilter from '@/components/MachineFilter.vue'
import PageHeader from '@/components/PageHeader.vue'
import PaginationBar from '@/components/PaginationBar.vue'
import PeriodPicker from '@/components/PeriodPicker.vue'
import ProductLink from '@/components/ProductLink.vue'
import ScrewMark from '@/components/ScrewMark.vue'
import StatusTag from '@/components/StatusTag.vue'
import { POLL, usePolling } from '@/composables/usePolling'
import { useQueryFilters } from '@/composables/useQueryFilters'
import { PRODUCT_STATUS, optionsOf } from '@/lib/labels'
import { addDays, shortTime, today, toPeriod } from '@/lib/time'

const { filters, setFilters, resetFilters, isFiltered } = useQueryFilters({
  from: addDays(today(), -6),
  to: today(),
  machineId: '',
  productId: '',
  status: ''
})
const products = usePolling(
  () => {
    const { from, to, ...rest } = filters.value
    return api.products({ ...rest, ...toPeriod(from, to) })
  },
  { interval: POLL.list, source: filters }
)
</script>

<template>
  <PageHeader title="제품 품질"><LiveStatus :state="products" /></PageHeader>
  <form class="filters" @submit.prevent>
    <PeriodPicker label="생산 날짜" :from="filters.from" :to="filters.to" optional @change="setFilters" />
    <MachineFilter :model-value="filters.machineId" @update:model-value="setFilters({ machineId: $event })" />
    <FilterSelect label="상태" :options="optionsOf(PRODUCT_STATUS)" :model-value="filters.status" @update:model-value="setFilters({ status: $event })" />
    <label class="field">
      <span class="label">제품 ID</span>
      <input class="input" type="search" :value="filters.productId" placeholder="일부만 입력해도 됨" @change="setFilters({ productId: $event.target.value.trim() })" />
    </label>
    <button v-if="isFiltered" class="btn quiet" type="button" @click="resetFilters">조건 지우기</button>
  </form>
  <div class="card">
    <ListState :state="products" :empty="!products.data?.items.length" empty-text="조건에 맞는 제품이 없습니다" :rows="10">
      <div class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th scope="col">제품</th><th scope="col">설비</th><th scope="col">좌측</th><th scope="col">우측</th>
              <th scope="col">상태</th><th scope="col">보류 사유</th><th scope="col">생산 시각</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="product in products.data.items" :key="product.id" class="row-link">
              <td class="nowrap"><ProductLink :product-id="product.id" class="cover" /></td>
              <td>{{ product.machineId }}</td>
              <td><ScrewMark :result="product.leftResult" /></td>
              <td><ScrewMark :result="product.rightResult" /></td>
              <td><StatusTag :of="PRODUCT_STATUS" :value="product.status" /></td>
              <td class="text sub">{{ product.holdReason ?? '–' }}</td>
              <td class="nowrap num">{{ shortTime(product.createdAt) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginationBar :page="products.data" unit="개" @change="setFilters({ page: $event })" />
    </ListState>
  </div>
</template>
