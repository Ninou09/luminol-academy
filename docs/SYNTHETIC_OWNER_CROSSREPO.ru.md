# Сквозная синтетическая проверка команд владельца CRM → Portal

Проверено 27.12.2026 с фактическим кодом сайта `8398a18d` и CRM `ebeefa2400d337e85579249003294f761edb010d`. Это тест совместимости **двух реализаций**, а не реальный канал передачи. В CRM создаётся отдельная SQLite `:memory:`, в Portal — отдельный пустой локальный PostgreSQL с одной таблицей SyntheticOwnerAccessReceipt. Не запускаются приложения, маршруты, доставка, credentials, реальные регистрации, права, платежи, Zoom или Coins.

## Запуск

Использовать отдельные локальные read-only/sandbox checkouts обоих репозиториев и Node 24 (нужен встроенный `node:sqlite`), pnpm 10.34.5. В Portal установить обычные workspace dependencies с frozen lockfile. Создать новый PostgreSQL cluster с отдельной пустой тестовой БД `luminol_owner_inbox_test` на выделенном loopback TCP-порту, без пароля и без внешнего доступа. Не использовать existing CI или рабочую БД: тест оставляет свои три synthetic rows для проверки и отказывается от любой непустой/несовместимой БД. Никогда не стирать существующие данные для повторного запуска.

Из корня checkout Portal, после создания пустой disposable fixture DB:

```sh
# Только пример изолированного пути; подставить порт и пользователя fixture.
export SYNTHETIC_OWNER_INBOX_TEST_DATABASE_URL=postgresql://fixture@127.0.0.1:55493/luminol_owner_inbox_test
export SYNTHETIC_OWNER_CRM_CHECKOUT=/absolute/path/to/local/crm-checkout
export SYNTHETIC_OWNER_CROSSREPO=1
DATABASE_URL="$SYNTHETIC_OWNER_INBOX_TEST_DATABASE_URL" pnpm --filter @luminol/database exec prisma db execute --file prisma/migrations/20261227050000_synthetic_owner_access_inbox/migration.sql
pnpm exec vitest run packages/database/src/synthetic-owner-crossrepo.integration.test.ts
```

По умолчанию тест пропускается в CI, где нет обоих checkout, Node 24 и отдельной БД. Явное включение без необходимых условий приводит к ошибке. Предыдущее испытание: один integration suite, все assertions прошли на PostgreSQL 17 + Node 24. Строгий TypeScript и formatting также проверены. Для расширенных assertions синтетического ACK требуется отдельный повторный запуск; результат предыдущего испытания их не подтверждает.

## Что доказано

- Реальный synthetic CRM outbox сохраняет три канонические команды GRANT_FREE → GRANT_PAID → REVOKE и их SHA-256; тест-адаптер читает именно сохранённые bytes, передаёт их напрямую в реальный synthetic Portal inbox, сравнивает wire-schema и восстановленные из PostgreSQL канонические bytes. Никакого сетевого отправителя.
- Восемь одновременных попыток одной команды дают одну ACCEPT и семь REPLAY, без лишних записей.
- Изменённый duplicate, gap и повторный grant после terminal revoke отклоняются в обеих реализациях; paid без independent hypothetical evidence отклоняется Portal.
- После коммита ACCEPT и при историческом REPLAY inbox возвращает идентификатор команды, версию и scope контракта, SHA-256 канонической команды и liveApplyEligible=false. CRM проверяет ACK относительно отдельно выбранной неизменяемой команды; неверный digest или идентификатор отклоняются. Исторический точный replay после revoke возвращает тот же digest; три строки остаются byte-equivalent, все CRM outbox rows остаются NOT_SENT.
- PostgreSQL fixture имеет только synthetic receipt table; реальных Enrollment или других рабочих таблиц нет. Тест использует test-only owner/binding/payment facts, не удостоверяет подлинность финансового или владельческого события.

Не расширять синтетическую сверку ACK в настоящий sender/ACK и не отключать SSRF, auth, role checks или production gates. Отдельная регистрация/identity, actual payment evidence, Zoom reports, Coins ledger, staging auth и deployment остаются самостоятельными этапами [приёмки](STUDENT_PORTAL_RELEASE_ACCEPTANCE.ru.md).
