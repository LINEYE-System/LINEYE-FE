<template>
  <section class="missing">
    <h1>없는 화면입니다</h1>
    <p class="sub">주소가 바뀌었거나 잘못 입력되었습니다.</p>
    <RouterLink to="/" class="btn">첫 화면으로 이동</RouterLink>
  </section>
</template>

<style scoped>
.missing {
  display: grid;
  justify-items: start;
  gap: 12px;
  padding-top: 48px;
}
</style>
