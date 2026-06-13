# modul — конструктор QR-кодов

Веб-сервис для создания статических и динамических QR-кодов с настройкой
внешнего вида (цвета, форма модулей, уровень коррекции ошибок, логотип).

- **Статические** коды кодируют данные напрямую — навсегда, без аккаунта.
- **Динамические** коды ведут через короткую ссылку `/r/{slug}` — требуют
  аккаунта, целевой адрес можно менять без перепечатки, ведётся учёт
  сканирований.

## Запуск

1. Установить зависимости:
   ```bash
   npm install
   ```

2. Создать `.env` на основе `.env.example` и заполнить:
   - `DATABASE_URL` — строка подключения к Postgres (подойдёт бесплатный
     инстанс на [Neon](https://neon.tech) или [Supabase](https://supabase.com))
   - `NEXTAUTH_SECRET` — сгенерировать командой `openssl rand -base64 32`
   - `NEXTAUTH_URL` — адрес приложения, для разработки `http://localhost:3000`

3. Применить схему к базе данных:
   ```bash
   npm run db:push
   ```

4. Запустить:
   ```bash
   npm run dev
   ```

Откройте http://localhost:3000

## Стек

- Next.js 14 (App Router) + TypeScript
- Tailwind CSS
- qr-code-styling — генерация и стилизация QR-кодов на клиенте
- NextAuth (Credentials) — регистрация и вход по email/паролю
- Prisma + PostgreSQL — пользователи, QR-коды, сканирования

## Структура

```
prisma/schema.prisma     — модели User, QrCode, Scan

app/
  page.tsx                — главная страница с конструктором
  layout.tsx              — корневой layout, шрифты, SessionProvider
  providers.tsx           — обёртка SessionProvider
  globals.css             — дизайн-токены и стили

  (auth)/login/           — страница входа
  (auth)/register/        — страница регистрации
  api/auth/[...nextauth]/ — обработчик NextAuth
  api/auth/register/      — регистрация (создание пользователя)

  api/qr/route.ts         — GET список кодов, POST создать динамический код
  api/qr/[id]/route.ts    — GET/PATCH/DELETE конкретного кода

  r/[slug]/route.ts       — редирект по короткой ссылке + лог скана

  dashboard/page.tsx      — список своих кодов
  dashboard/[id]/page.tsx — редактирование адреса + аналитика

components/
  QrBuilder.tsx       — конструктор: статический / динамический режим
  DesignControls.tsx  — настройки внешнего вида QR-кода
  QrPreview.tsx       — рендер QR и кнопки скачивания
  QrCodeEditor.tsx    — редактирование динамического кода + графики
  Nav.tsx             — навигация (вход/выход, ссылка на кабинет)

lib/
  prisma.ts      — клиент Prisma
  auth.ts        — конфигурация NextAuth
  slug.ts        — генерация коротких идентификаторов
  qrGenerator.ts — построение конфигурации qr-code-styling

middleware.ts — защита /dashboard для неавторизованных
```

## Что дальше

- Геолокация по IP в `app/r/[slug]/route.ts` сейчас читает только заголовок
  `x-vercel-ip-country` (доступен при деплое на Vercel) — для других
  хостингов нужен сервис геолокации по IP.
- Массовое создание кодов, экспорт списка в CSV.
- Публичный API с API-ключами для внешних интеграций.
