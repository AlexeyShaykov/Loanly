# Как это работает: от клика до базы данных

Документ объясняет, что происходит при каждом действии пользователя, кто за что отвечает (Nuxt, NestJS, Drizzle, Pinia) и где что лежит.

## 1. Кто есть кто

В проекте три «кода» и одна база данных:

| Что            | Где               | Роль                                                                                                                              |
| -------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| **Nuxt**       | `apps/web`        | Одновременно **фронтенд** (Vue-страницы) и **бэкенд заявок** (серверные роуты Nitro в `server/`). Рендерит HTML на сервере (SSR). |
| **NestJS**     | `apps/auth`       | Отдельный **сервис авторизации**: регистрация, вход, выдача и обновление токенов. Больше ничего не делает.                        |
| **shared**     | `packages/shared` | Общий код: Zod-схемы (валидация), типы и **формулы кредита**. Его импортируют и Nuxt, и Nest.                                     |
| **PostgreSQL** | Docker            | Хранит всё: пользователей, токены, продукты, заявки.                                                                              |

**Nuxt** — это фреймворк поверх Vue. Он даёт файловый роутинг (`app/pages/*.vue` становятся адресами), SSR, автоимпорты (`ref`, `computed`, composables) и серверную часть (`server/api/*.ts`).

**Drizzle** — это ORM: библиотека, которая превращает TypeScript в SQL-запросы. Вместо `SELECT * FROM loan_products` пишем `db.select().from(schema.loanProducts)`, а типы результата выводятся из описания таблиц. Drizzle не сервер и не часть Nuxt: его используют **два места**: серверные роуты Nuxt (`apps/web/server/utils/db.ts`) и сервис авторизации (`apps/auth/src/db/`). Таблицы описаны в `schema.ts`, а `drizzle-kit` по этим описаниям генерирует SQL-миграции в папку `drizzle/`.

Браузер **никогда** не обращается к базе напрямую: только к Nuxt.

```
Браузер
  │  (страницы, HTML)                  (/api/...)
  ▼                                       │
Nuxt SSR ───────────────────────────────┐ │
  app/pages, composables, stores        ▼ ▼
                                  Nuxt server/api  ──► Drizzle ──► PostgreSQL
                                        │                          (loan_products,
                                        │ /api/auth/* (прокси)      loan_applications,
                                        ▼                           history)
                                  NestJS auth ──► Drizzle ──► PostgreSQL
                                                              (users, refresh_tokens)
```

## 2. Где что лежит

```
apps/web/app/            # то, что видит пользователь (Vue)
  pages/                 # страницы = адреса сайта
  components/            # мелкие UI-кирпичики (кнопка, слайдер, таблица)
  features/              # крупные блоки: калькулятор, форма входа, список заявок
  composables/           # логика: useAuth, useApi, useApplications
  stores/                # Pinia: auth, loan-calculator
  middleware/            # проверки перед открытием страницы (auth, role)
  plugins/auth.ts        # заполняет стор пользователем при загрузке
apps/web/server/         # бэкенд внутри Nuxt (Nitro)
  api/                   # HTTP-роуты
  middleware/auth.ts     # читает токен из cookie, кладёт пользователя в запрос
  utils/                 # db.ts (Drizzle), auth.ts (проверки прав), errors.ts, applications.ts
  db/schema.ts           # таблицы приложения
apps/auth/src/           # NestJS: auth/, users/, db/schema.ts (таблицы users, refresh_tokens)
packages/shared/src/     # схемы Zod и расчёт кредита
drizzle/                 # SQL-миграции (генерирует drizzle-kit)
```

Принцип: страница тонкая, логика в composables и сторах, расчёты в `shared`, работа с БД только в `server/`.

## 3. Состояние: где что хранится

- **Pinia-стор `auth`** — текущий пользователь (`user`, `isAuthenticated`, `isManager`). Заполняется плагином `plugins/auth.ts` на сервере и после входа.
- **Pinia-стор `loanCalculator`** — продукты, выбранный продукт, сумма, срок, тип платежа и **расчёт** (`calculation`). Расчёт — это `computed`, который вызывает `buildSchedule` из `shared`, поэтому пересчёт мгновенный и без запросов.
- **Серверные данные** (заявки) — в `useAsyncData`/`useFetch`, без стора.
- **Токены** — в httpOnly-cookie. JavaScript их не видит, в localStorage их нет. Рядом лежит безобидная кука `session_hint`: просто «был вход», чтобы браузер знал, стоит ли проверять сессию.

## 4. Как работает вход: сквозной пример

Пользователь вводит email и пароль на `/login` и жмёт «Вход».

1. **Форма** (`features/auth-form/AuthForm.vue`) проверяет поля схемой `loginSchema` из `shared` и вызывает `useAuth().login(...)`.
2. `useAuth` делает `POST /api/auth/login` на **тот же сайт** (Nuxt).
3. **Nuxt** (`server/api/auth/[...path].ts`) работает как прокси: пересылает запрос в NestJS (`AUTH_URL/auth/login`), добавляя IP клиента. Благодаря прокси куки принадлежат домену сайта и CORS не нужен.
4. **NestJS** (`apps/auth/src/auth/auth.controller.ts` → `auth.service.ts`):
   - валидирует тело (`ZodValidationPipe` + `loginSchema`);
   - ищет пользователя через Drizzle (`users.repository.ts`);
   - сверяет пароль с argon2-хешем (даже если email неизвестен, чтобы не выдать, что его нет);
   - создаёт **access-токен** (JWT на 15 минут) и **refresh-токен** (случайная строка на 7 дней, в БД только её хеш, таблица `refresh_tokens`);
   - отдаёт обе куки (`httpOnly`, `SameSite=Lax`) и `{ user }`.
5. Ответ идёт обратно через прокси Nuxt в браузер; `useAuth` кладёт пользователя в Pinia и ставит `session_hint`; страница делает редирект на `/dashboard`.

Ограничение частоты: на вход, регистрацию и refresh действует лимит запросов (`rate-limit.guard.ts`).

### Как сервер узнаёт пользователя в следующих запросах

В каждый запрос браузер сам прикладывает cookie. На стороне Nuxt срабатывает `server/middleware/auth.ts`: он проверяет JWT общим секретом (`JWT_ACCESS_SECRET`) и кладёт `{ id, email, role }` в `event.context.user`. Если токена нет или он просрочен, запрос остаётся анонимным (ошибки здесь нет). Дальше **каждый роут сам** вызывает `requireUser(event)` или `requireManager(event)` из `server/utils/auth.ts`. Клиентская проверка (route middleware) нужна только для удобства: настоящая защита всегда на сервере.

### Что если access-токен истёк (через 15 минут)

В браузере `useApi()` ловит ответ 401, один раз вызывает `POST /api/auth/refresh` (NestJS меняет refresh-токен на новую пару: старый отзывается), и повторяет исходный запрос. Параллельные 401 объединяются в один refresh. Если и refresh не помог, пользователь уходит на логин.

## 5. Маршруты фронтенда (страницы)

| Адрес                         | Файл                                     | Как рендерится                     | Данные                                             |
| ----------------------------- | ---------------------------------------- | ---------------------------------- | -------------------------------------------------- |
| `/`                           | `pages/index.vue`                        | **SSG**: HTML готовится при сборке | нет                                                |
| `/rates`                      | `pages/rates.vue`                        | **SSR + SWR-кеш** на 5 минут       | `useFetch('/api/loan-products')`                   |
| `/login`, `/register`         | `pages/login.vue`, `register.vue`        | SSR                                | нет                                                |
| `/dashboard`                  | `pages/dashboard/index.vue`              | SSR, нужна авторизация             | продукты через `useFetch` (SSR), расчёт на клиенте |
| `/dashboard/applications`     | `pages/dashboard/applications/index.vue` | оболочка SSR, данные в браузере    | `useApplicationList('own')`                        |
| `/dashboard/applications/:id` | `.../[id].vue`                           | то же                              | `useApplication(id)`                               |
| `/admin/applications`         | `pages/admin/applications.vue`           | то же, только менеджер             | `useApplicationList('all')`                        |

Защита страниц задана централизованно в `nuxt.config.ts` (хук `pages:extend`): всё под `/dashboard` получает middleware `auth`, под `/admin` — `auth` и `role`.

Почему данные кабинета грузятся в браузере, а не на сервере: сервер не умеет обновлять просроченную сессию, а у браузера это получается (см. выше). Кешируемые страницы (`/`, `/rates`) специально не персонализируются на сервере: иначе данные одного пользователя попали бы в общий кеш.

## 6. Маршруты бэкенда (Nuxt `server/api`)

Все роуты следуют одному порядку: **проверить пользователя → провалидировать вход через Zod → проверить права и владельца → выполнить → вернуть результат**. Ошибки — через `apiError(status, code, message)`, формат `{ code, message }`.

### `GET /api/loan-products`

Файл: `server/api/loan-products.get.ts`. Публичный. Читает все продукты из БД (Drizzle) и сортирует по ставке; ответ кешируется на минуту (`defineCachedEventHandler`). Фронт использует эти данные, чтобы выставить границы ползунков (мин/макс сумма, срок, шаг), поэтому на клиенте ничего не захардкожено.

### `GET /api/me`

Возвращает текущего пользователя из `event.context.user` или 401.

### `POST /api/applications` — отправить заявку

Файл: `server/api/applications/index.post.ts`. Что происходит после нажатия «Отправить заявку» (`features/application-form/ApplicationForm.vue` → `useApplicationActions().create`):

1. `requireUser` — пользователь должен быть авторизован.
2. Тело проверяется `createApplicationSchema` (productId, сумма в копейках, срок, тип платежа).
3. Из БД берётся продукт; нет такого — 404.
4. `isWithinProductLimits` проверяет, что сумма и срок в пределах продукта и сумма попадает в шаг; иначе 422.
5. **Сервер пересчитывает** платёж и итог функцией `buildSchedule` из `shared`, взяв ставку **из продукта**. Любые ставки и суммы, присланные клиентом, игнорируются.
6. В **одной транзакции** создаются строка в `loan_applications` (статус `pending`) и первая запись в `application_status_history`.
7. Возвращается созданная заявка (201) вместе с историей.

### `GET /api/applications` — список

Файл: `server/api/applications/index.get.ts`. Необязательные параметры `?status=` и `?scope=all`.

- Клиент: запрос **всегда** фильтруется по `user_id` из токена.
- `scope=all` разрешён только менеджеру (иначе 403), тогда фильтра по пользователю нет.

### `GET /api/applications/:id` — карточка

Файл: `server/api/applications/[id].get.ts`. Клиент получает заявку только если она его (фильтр `user_id` в самом SQL-запросе); чужая или несуществующая заявка даёт одинаковый **404**, чтобы нельзя было перебирать id. Менеджер видит любую. В ответе есть история статусов.

### `PATCH /api/applications/:id/status` — смена статуса

Файл: `server/api/applications/[id]/status.patch.ts`. Только менеджер (`requireManager`). В транзакции: заявка блокируется (`FOR UPDATE`), проверяется, что статус действительно меняется (иначе 409), обновляется статус и дописывается запись в историю с id менеджера.

### `/api/auth/*`

Прокси в NestJS (см. раздел 4). Реальные эндпоинты Nest: `POST /auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `GET /auth/me`.

## 7. Калькулятор: что где считается

1. Страница `/dashboard` загружает продукты через `useFetch` (на сервере при SSR) и кладёт их в стор `loanCalculator`.
2. Ползунки и поля ввода меняют сумму и срок в сторе; стор приводит значения к границам продукта и шагу.
3. `calculation` в сторе пересчитывается автоматически: `buildSchedule` (`packages/shared/src/loan`) считает таблицу платежей в **копейках целыми числами**.
   - **Аннуитетный**: платёж одинаков, доля процентов уменьшается.
   - **Дифференцированный**: основной долг делится поровну, платёж убывает.
   - Последний платёж подгоняется так, чтобы остаток стал ровно 0.
4. Компоненты `LoanSummary` (итоги), `ScheduleChart` (диаграмма Chart.js: основной долг + проценты по месяцам), `ScheduleTable` (таблица по 12 строк) просто показывают этот расчёт.

Тот же `buildSchedule` вызывается и на сервере при создании заявки: поэтому подделать итоговую сумму с клиента нельзя.

## 8. База данных и миграции

Таблицы (суммы в копейках `bigint`, ставка в базисных пунктах `integer`: 1850 = 18,5%):

- Сервис авторизации: `users`, `refresh_tokens` (`apps/auth/src/db/schema.ts`).
- Приложение: `loan_products`, `loan_applications`, `application_status_history` (`apps/web/server/db/schema.ts`).

Как меняется схема:

1. Правите `schema.ts`.
2. `pnpm db:generate` — drizzle-kit создаёт новый SQL-файл в `drizzle/`.
3. `pnpm db:migrate` — применяет миграции к базе.
4. `pnpm db:seed` — добавляет демо-данные (два клиента, менеджер, три продукта).

Подключение к БД в Nuxt создаётся в одном месте: `server/utils/db.ts` (`useDb()`). Только этот файл импортирует Drizzle; роуты берут оттуда `useDb`, `schema`, `eq`, `and`.

## 9. Как читать код: быстрый маршрут

Хотите понять любую функцию: идите по цепочке **страница → composable → `/api/...` → файл в `server/api` → `server/utils` → Drizzle → таблица в `schema.ts`**. Для входа цепочка длиннее: **`AuthForm.vue` → `useAuth` → прокси `server/api/auth/[...path].ts` → `apps/auth/src/auth/auth.controller.ts` → `auth.service.ts` → репозитории (Drizzle) → `users`/`refresh_tokens`**.

## 10. Какие тесты что защищают

- `packages/shared`: формулы кредита и Zod-схемы.
- `apps/auth`: регистрация, вход, ротация refresh-токена, лимит запросов.
- `apps/web`: компонентные тесты калькулятора и формы входа, тесты стора.
- `apps/web/e2e` (Playwright): весь путь «регистрация → калькулятор → заявка → список», чужая заявка недоступна, менеджер меняет статус и появляется история.
