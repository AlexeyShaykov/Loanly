<script setup lang="ts">
const store = useLoanCalculatorStore()
const { create } = useApplicationActions()

const isSubmitting = ref(false)
const errorMessage = ref('')
const createdId = ref('')

async function onSubmit() {
  if (!store.product) {
    return
  }
  errorMessage.value = ''
  createdId.value = ''
  isSubmitting.value = true
  try {
    const application = await create({
      productId: store.product.id,
      amountKopecks: store.amountKopecks,
      termMonths: store.termMonths,
      paymentType: store.paymentType,
    })
    createdId.value = application.id
  } catch (error) {
    errorMessage.value =
      getStatusCode(error) === 401
        ? 'Сессия истекла, войдите заново'
        : getApiError(error).code === 'out_of_limits'
          ? 'Сумма или срок вне лимитов продукта'
          : 'Не удалось отправить заявку, попробуйте ещё раз'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <section v-if="store.product && store.calculation" class="card application-form">
    <h2>Отправить заявку</h2>
    <p class="application-form__text">
      Продукт «{{ store.product.title }}», {{ formatRub(store.amountKopecks) }} на
      {{ formatTerm(store.termMonths) }}. Итоговый расчёт сервер выполнит заново.
    </p>
    <p v-if="createdId" class="application-form__success" role="status">
      Заявка отправлена.
      <NuxtLink :to="`/dashboard/applications/${createdId}`">Открыть заявку</NuxtLink>
      или <NuxtLink to="/dashboard/applications">перейти к списку</NuxtLink>.
    </p>
    <p v-if="errorMessage" class="application-form__error" role="alert">{{ errorMessage }}</p>
    <BaseButton :loading="isSubmitting" @click="onSubmit">Отправить заявку</BaseButton>
  </section>
</template>

<style scoped lang="scss">
.application-form {
  display: grid;
  gap: var(--space-3);
  justify-items: start;

  &__text {
    margin: 0;
    color: var(--color-muted);
  }

  &__success {
    margin: 0;
    color: var(--color-success);
  }

  &__error {
    margin: 0;
    color: var(--color-danger);
  }
}
</style>
