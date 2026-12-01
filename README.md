# Loanly — заявки на кредит

Пет-проект для портфолио: калькулятор кредита с графиком платежей, онлайн-заявка, личный кабинет и админка менеджера.
Цель — показать современный стек Vue: Vue 3 (Composition API), Nuxt 4 с SSR/SSG/SWR, Pinia, серверные роуты Nitro,
отдельный сервис авторизации на NestJS, PostgreSQL + Drizzle, монорепозиторий, тесты и CI.

**Демо:** https://loanly-beryl.vercel.app/

Демо-аккаунты (пароль у всех `Password123!`): `client1@loanly.test`, `client2@loanly.test`, `manager@loanly.test`. Сервис авторизации на бесплатном Render засыпает без трафика, поэтому первый вход после паузы может занять до минуты.

## Скриншоты

<table>
  <tr>
    <td width="50%"><img src="screens/1.png" alt="Лендинг" /><br /><sub>Лендинг (SSG)</sub></td>
    <td width="50%"><img src="screens/2.png" alt="Калькулятор кредита" /><br /><sub>Калькулятор: ползунки, тип платежа, итоги, диаграмма</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="screens/3.png" alt="График платежей и отправка заявки" /><br /><sub>График платежей и отправка заявки</sub></td>
    <td width="50%"><img src="screens/5.png" alt="Список заявок" /><br /><sub>Мои заявки с фильтром по статусу</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="screens/4.png" alt="Карточка заявки" /><br /><sub>Карточка заявки и история статусов</sub></td>
    <td width="50%"></td>
  </tr>
</table>

## Стек

| Слой              | Технологии                                                                                               |
| ----------------- | -------------------------------------------------------------------------------------------------------- |
| `apps/web`        | Nuxt 4, Vue 3 (`<script setup lang="ts">`), Pinia, VueUse, SCSS + CSS-переменные, Chart.js (vue-chartjs) |
| `apps/auth`       | NestJS: регистрация, вход, refresh с ротацией, выход, JWT                                                |
| `packages/shared` | Zod-схемы, типы и расчёт кредита — один код на фронте и на сервере                                       |
| Данные            | PostgreSQL 16 (Docker), Drizzle ORM, drizzle-kit                                                         |
| Качество          | TypeScript strict, ESLint, Prettier, Stylelint, Vitest, Vue Test Utils, Playwright, GitHub Actions       |

## Быстрый старт

Нужны Node ≥ 22.21 (`nvm use`), pnpm и Docker.

```bash
pnpm install
cp .env.example .env     # затем проверьте порты и секреты
pnpm db:up               # PostgreSQL в Docker
pnpm db:migrate          # миграции
pnpm db:seed             # демо-данные
pnpm dev                 # web (http://localhost:3000) и auth (:4000)
```

Демо-аккаунты (пароль у всех `Password123!`): `client1@loanly.test`, `client2@loanly.test`, `manager@loanly.test`.

PostgreSQL публикуется на порт **5433** (`POSTGRES_PORT`), чтобы не конфликтовать с локальным Postgres на 5432.
Значения в `DATABASE_URL` должны совпадать с этим портом.

## Команды

| Команда            | Что делает                                                        |
| ------------------ | ----------------------------------------------------------------- |
| `pnpm dev`         | web и auth параллельно                                            |
| `pnpm build`       | сборка всех пакетов                                               |
| `pnpm lint`        | ESLint + Stylelint                                                |
| `pnpm typecheck`   | `tsc` и `nuxt typecheck` во всех пакетах                          |
| `pnpm test`        | Vitest во всех пакетах                                            |
| `pnpm test:e2e`    | Playwright (нужны запущенная БД с миграциями и seed)              |
| `pnpm stack:up`    | весь стек в Docker Compose (web на `WEB_PORT`, по умолчанию 3000) |
| `pnpm db:generate` | новая миграция из изменений схемы                                 |

## Архитектура

```
Браузер ──► Nuxt (SSR + Nitro) ──► PostgreSQL        (заявки, продукты)
              │  /api/auth/* (прокси)
              └──────────────► NestJS auth ──► PostgreSQL   (users, refresh_tokens)
```

- **Один origin.** Nuxt проксирует `/api/auth/*` в сервис авторизации, поэтому httpOnly-cookie принадлежат домену приложения, а CORS не нужен.
- **Токены.** Access JWT (15 минут) и refresh-токен (7 дней) лежат в httpOnly cookie, `SameSite=Lax`, `Secure` в проде. В localStorage токены не хранятся.
- **Refresh-токены** — случайные, в БД хранится только HMAC-хеш. При обновлении старый токен отзывается атомарно (ротация); повторное использование и параллельный refresh отклоняются.
- **Пароли** — argon2id. Вход не раскрывает, существует ли email (одинаковая ошибка и проверка хеша даже для неизвестного email). На регистрацию, вход и refresh действует ограничение частоты.
- **Авторизация на сервере.** Nuxt проверяет access-токен в `server/middleware/auth.ts` общим секретом, каждый серверный роут сам проверяет пользователя и роль. Клиентские route middleware — только UX.
- **Изоляция данных.** Клиентские запросы к БД всегда фильтруются по `user_id` из токена; чужая заявка неотличима от несуществующей (404).
- **Деньги.** Целые числа в копейках, ставка — в базисных пунктах. Проценты считаются целочисленной арифметикой с округлением до копейки, последний платёж закрывает остаток ровно в ноль. Сервер пересчитывает заявку тем же кодом из `shared` и не доверяет клиентским суммам.
- **Смена статуса** и запись в `application_status_history` выполняются в одной транзакции со строковой блокировкой.
- **Рендеринг.** Лендинг — SSG, `/rates` — SWR-кеш, калькулятор — SSR с параметрами продуктов с бэкенда. Страницы с общим HTML (`/`, `/rates`) никогда не персонализируются на сервере, иначе данные пользователя попали бы в кеш. Данные кабинета загружаются в браузере, где можно обновить истёкшую сессию.

### Принятые решения

- `loan_products` получила колонку `amount_step`: шаг ползунка суммы приходит с бэкенда, ничего не хардкодится.
- У `loan_applications.user_id` нет внешнего ключа: таблица `users` принадлежит сервису авторизации.
- Ограничение частоты хранится в памяти процесса — достаточно для одного экземпляра; для нескольких нужен общий стор (Redis).
- В админке клиент показан сокращённым id: email живёт в таблицах auth-сервиса.
- Образы Docker содержат полный `node_modules` для auth (проще, но тяжелее); web собирается в самодостаточный Nitro-бандл.

## Тесты

- **Unit (Vitest):** расчёт аннуитетного и дифференцированного платежей (граничные случаи, округление), Zod-схемы, форматирование, Pinia-стор калькулятора.
- **Компонентные (Vue Test Utils):** калькулятор (синхронизация ползунков и полей, переключение типа платежа, пересчёт, пагинация графика), форма входа с ошибками.
- **Сервис авторизации:** регистрация, вход, ротация refresh-токена, истечение, логаут, rate limit.
- **E2E (Playwright):** регистрация и вход, подбор кредита и отправка заявки, заявка в списке, чужая заявка недоступна, права менеджера, смена статуса с историей.

CI (`.github/workflows/ci.yml`): `lint`, `typecheck`, `test`, `build`, затем e2e с PostgreSQL-сервисом.

## Деплой

```bash
cp .env.example .env     # задайте длинные случайные JWT_ACCESS_SECRET / JWT_REFRESH_SECRET
# за TLS: COOKIE_SECURE=true
pnpm stack:up            # postgres + миграции + auth + web
```

> ⚠️ Контейнер `migrate` выполняет и `db:seed`: создаются демо-аккаунты с известным паролем. Для боевого деплоя уберите seed из `CMD` стадии `tools` в `Dockerfile`.

Контейнер `migrate` применяет миграции перед стартом `auth` и `web`. За обратным прокси с TLS выставьте `COOKIE_SECURE=true`.

## Демо: Vercel + Render + Neon

Схема: Nuxt на Vercel, сервис авторизации на Render, PostgreSQL на Neon. Браузер общается только с Vercel; запросы `/api/auth/*` Nuxt проксирует на Render, поэтому cookie остаются на домене демо.

1. **База (Neon).** Создайте проект на neon.tech и скопируйте две строки подключения: прямую (для миграций) и pooled с `-pooler` в хосте (для приложения).
2. **Миграции и seed** с вашей машины, прямой строкой:
   ```bash
   DATABASE_URL='postgres://...neon.tech/...?sslmode=require' pnpm db:migrate
   DATABASE_URL='postgres://...neon.tech/...?sslmode=require' pnpm db:seed
   ```
3. **Auth (Render).** New → Blueprint, выберите репозиторий (подхватится `render.yaml`). Задайте `DATABASE_URL` (pooled) и `JWT_ACCESS_SECRET` (длинная случайная строка, например `openssl rand -hex 32`). Запомните публичный URL сервиса.
4. **Web (Vercel).** Import Project, Root Directory `apps/web`, включите «Include source files outside of the Root Directory». Переменные окружения:
   - `NUXT_DATABASE_URL`: pooled-строка Neon;
   - `NUXT_JWT_ACCESS_SECRET`: **то же значение**, что в Render;
   - `NUXT_AUTH_URL`: URL сервиса на Render.
5. Откройте выданную ссылку Vercel и войдите: `client1@loanly.test` / `Password123!`.

Особенности бесплатных тарифов: Render усыпляет сервис без трафика, первый вход после паузы может занять до минуты (помогает пинг `/health` раз в 10 минут, например через UptimeRobot). Демо-аккаунты публичны, не используйте для них настоящие пароли.
