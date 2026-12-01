<script setup lang="ts">
import { loginSchema, registerSchema } from '@loanly/shared'

type Props = { mode: 'login' | 'register' }

const props = defineProps<Props>()
const emit = defineEmits<{ success: [] }>()

const { login, register } = useAuth()

const email = ref('')
const password = ref('')
const fieldErrors = reactive({ email: '', password: '' })
const formError = ref('')
const isSubmitting = ref(false)

const isLogin = computed(() => props.mode === 'login')
const title = computed(() => (isLogin.value ? 'Вход' : 'Регистрация'))

function validate() {
  const schema = isLogin.value ? loginSchema : registerSchema
  const result = schema.safeParse({ email: email.value, password: password.value })
  fieldErrors.email = ''
  fieldErrors.password = ''
  if (result.success) {
    return result.data
  }
  for (const issue of result.error.issues) {
    const field = issue.path[0] === 'email' ? 'email' : 'password'
    fieldErrors[field] ||=
      field === 'email' ? 'Введите корректный email' : 'Пароль — не менее 8 символов'
  }
  return undefined
}

async function onSubmit() {
  formError.value = ''
  const input = validate()
  if (!input) {
    return
  }
  isSubmitting.value = true
  try {
    await (isLogin.value ? login(input) : register(input))
    emit('success')
  } catch (error) {
    const { code } = getApiError(error)
    formError.value =
      code === 'invalid_credentials'
        ? 'Неверный email или пароль'
        : code === 'email_taken'
          ? 'Этот email уже зарегистрирован'
          : code === 'too_many_requests'
            ? 'Слишком много попыток, попробуйте позже'
            : 'Не удалось выполнить запрос, попробуйте ещё раз'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <form class="auth-form card" novalidate @submit.prevent="onSubmit">
    <h1>{{ title }}</h1>
    <BaseInput
      v-model="email"
      label="Email"
      type="email"
      autocomplete="email"
      :error="fieldErrors.email"
    />
    <BaseInput
      v-model="password"
      label="Пароль"
      type="password"
      :autocomplete="isLogin ? 'current-password' : 'new-password'"
      :error="fieldErrors.password"
    />
    <p v-if="formError" class="auth-form__error" role="alert">{{ formError }}</p>
    <BaseButton type="submit" :loading="isSubmitting">{{ title }}</BaseButton>
  </form>
</template>

<style scoped lang="scss">
.auth-form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  max-width: 26rem;
  margin: 0 auto;

  &__error {
    margin: 0;
    color: var(--color-danger);
  }
}
</style>
