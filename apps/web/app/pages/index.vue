<script setup lang="ts">
useSeoMeta({
  title: 'Loanly — подберите кредит онлайн',
  description:
    'Рассчитайте ежемесячный платёж, переплату и график платежей, а затем отправьте заявку на кредит онлайн.',
  ogTitle: 'Loanly — подберите кредит онлайн',
  ogDescription: 'Кредитный калькулятор с графиком платежей и онлайн-заявкой.',
})

const benefits = [
  {
    title: 'Прозрачный расчёт',
    text: 'Платёж, переплата и итоговая сумма пересчитываются мгновенно.',
  },
  { title: 'Два типа платежей', text: 'Аннуитетный и дифференцированный — сравните и выберите.' },
  { title: 'Заявка за минуту', text: 'Отправьте заявку и следите за её статусом в кабинете.' },
]
</script>

<template>
  <section class="hero">
    <h1>Кредит, который вы понимаете до копейки</h1>
    <p class="hero__lead">
      Подберите сумму и срок, посмотрите график платежей и отправьте заявку — всё в одном месте.
    </p>
    <div class="hero__actions">
      <NuxtLink class="hero__cta" to="/dashboard">Рассчитать кредит</NuxtLink>
      <NuxtLink to="/rates">Смотреть тарифы</NuxtLink>
    </div>
  </section>
  <section class="benefits" aria-label="Преимущества">
    <article v-for="benefit in benefits" :key="benefit.title" class="card">
      <h2>{{ benefit.title }}</h2>
      <p>{{ benefit.text }}</p>
    </article>
  </section>
</template>

<style scoped lang="scss">
.hero {
  padding-block: var(--space-8);
  text-align: center;

  h1 {
    font-size: var(--font-size-xl);
  }

  &__lead {
    max-width: 36rem;
    margin: 0 auto var(--space-6);
    color: var(--color-muted);
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--space-4);
  }

  &__cta {
    padding: var(--space-3) var(--space-6);
    background: var(--color-primary);
    border-radius: var(--radius);
    color: #fff;
    font-weight: 700;
    text-decoration: none;
  }
}

.benefits {
  display: grid;
  gap: var(--space-4);

  @media (width >= 768px) {
    grid-template-columns: repeat(3, 1fr);
  }

  h2 {
    font-size: var(--font-size-lg);
  }

  p {
    margin: 0;
    color: var(--color-muted);
  }
}
</style>
