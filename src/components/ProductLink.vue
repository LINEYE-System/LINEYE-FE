<script setup>
import { shortProduct } from '@/lib/format'

defineProps({ productId: { type: String, required: true } })
</script>

<template>
  <RouterLink :to="`/products/${productId}`" class="num" :title="productId">{{ shortProduct(productId) }}</RouterLink>
</template>
