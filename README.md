# NONSENSE

<p align="center">
  <img src="./screenshots/main.png" width="800"/>
</p>

NONSENSE — fullstack платформа для управления проектами и задачами с поддержкой Kanban-досок, drag-and-drop, realtime-обновлений и системой командной работы.

## Возможности

### Аутентификация
- Регистрация и вход пользователей
- JWT авторизация
- Access / Refresh токены
- Middleware для защиты API
- Разграничение ролей:
  - USER
  - ADMIN

### Управление проектами
- Создание проектов
- Редактирование проектов
- Удаление проектов
- Описание проекта
- Система участников проекта
- Роли участников:
  - OWNER
  - MEMBER

### Доска-процесс
- Этапы располагаются сверху вниз на холсте с зумом и мини-картой
- Стрелки между этапами: ветвления, слияния, возвраты, подписи
- Автоматическая раскладка схемы («Выровнять») и ручное расположение
- Drag-and-drop задач внутри этапа и между этапами
- Сервер разрешает переносить задачу только по стрелкам (если у этапа нет исходящих стрелок — в любой этап)

### Зависимости задач
- Граф «что кого ждёт» с защитой от циклов
- Подсветка самой длинной цепочки незавершённых задач
- Задачу нельзя завершить, пока не завершены блокирующие её задачи

### Управление задачами
- Создание задач
- Редактирование задач
- Удаление задач
- Поддержка описания задачи
- Модальное окно просмотра задачи
- Назначение исполнителей
- Срок выполнения и подсветка просроченных задач
- Хранение автора задачи
- Работа с позициями внутри колонок

### Оформление
- Светлая и тёмная темы: по умолчанию как в системе, выбор запоминается
- Боковое меню и нейтральный интерфейс: цветом выделены только этапы процесса
- Интерактивная доска на главной: попробовать процесс можно без регистрации

### Realtime-функциональность
- WebSocket соединение через Socket.IO
- Realtime обновление доски
- Синхронизация изменений между пользователями

### Система друзей
- Поиск пользователей по username
- Отправка заявок в друзья
- Принятие и отклонение заявок
- Список друзей
- Приглашение друзей в проекты

### Безопасность
- JWT проверка запросов
- Защита приватных маршрутов
- Хеширование паролей
- CORS настройки
- Проверка прав доступа к проектам

## Технологии

### Backend
- Node.js
- Express
- TypeScript
- Prisma
- PostgreSQL
- JWT
- bcrypt
- Socket.IO

### Frontend
- React
- TypeScript
- Vite
- Axios
- React Router DOM
- DnD Kit
- React Flow (@xyflow/react), dagre
- Socket.IO Client

### База данных
- PostgreSQL
- Prisma ORM

### Инфраструктура
- Docker, Docker Compose
- nginx

---

## Архитектура проекта

### Архитектура сервера

Route → Controller → Service → Repository → Prisma → PostgreSQL

### Используемые middleware
- authMiddleware - для доступа к защищенным эндпоинтам
- projectRoleMiddleware - для использования возможностей, доступных определенным ролям, например, только владелец проекта имеет право изменять название проекта
- projectAccessMiddleware - для доступа к проекту

---

## Установка и запуск

### 1. Клонирование проекта

```bash
git clone https://github.com/botezgleb/project-management.git

cd project-management
```

---

## Быстрый запуск через Docker

Нужен только установленный [Docker](https://www.docker.com/). Node.js и PostgreSQL отдельно ставить не нужно.

1. Создайте файл `server/.env`:

```env
ACCESS_SECRET_KEY=your_access_secret
REFRESH_SECRET_KEY=your_refresh_secret
```

2. Запустите проект из корневой папки:

```bash
docker compose up --build
```

3. Откройте http://localhost:8080

Миграции базы данных применяются автоматически при запуске сервера.

| Контейнер | Назначение |
|---|---|
| `web` | nginx: раздаёт собранный клиент, передаёт `/api` и WebSocket серверу |
| `server` | Express, Prisma и Socket.IO |
| `db` | PostgreSQL, данные хранятся в отдельном томе |

Остановить проект:

```bash
docker compose down
```

Данные при этом сохраняются. Чтобы удалить и их, добавьте флаг `-v`.

---

## Запуск без Docker

## Backend

### 2. Установка зависимостей

```bash
cd server
npm install
```

### 3. Создание `.env`

```env
DATABASE_URL=postgresql://user:password@localhost:5432/project-management
ACCESS_SECRET_KEY=your_access_secret
REFRESH_SECRET_KEY=your_refresh_secret
CLIENT_URL=http://localhost:5173
SERVER_PORT=3000
```

### 4. Prisma

```bash
npx prisma migrate dev

npx prisma generate
```

### 5. Запуск backend

```bash
npm run dev
```

---

## Frontend

### 6. Установка зависимостей

```bash
cd client
npm install
```

### 7. Запуск frontend

```bash
npm run dev
```

---

## Скриншоты

### Главная страница

<p align="center">
  <img src="./screenshots/main.png" width="800"/>
</p>

<p align="center">
  <img src="./screenshots/main2.png" width="800"/>
</p>

### Доска-процесс
<p align="center">
  <img src="./screenshots/process.png" width="800"/>
</p>

### Карта зависимостей
<p align="center">
  <img src="./screenshots/dependencies.png" width="800"/>
</p>

### Авторизация
<p align="center">
  <img src="./screenshots/login.png" width="800"/>
</p>

<p align="center">
  <img src="./screenshots/register.png" width="800"/>
</p>

### Просмотр задачи
<p align="center">
  <img src="./screenshots/task-modal.png" width="800"/>
</p>

### Управление проектами
<p align="center">
  <img src="./screenshots/projects.png" width="800"/>
</p>

---

## API

### Авторизация
- `POST /auth/register`
- `POST /auth/login`
- `POST /auth/refresh`
- `POST /auth/logout`

### Проекты
- `GET /projects`
- `POST /projects`
- `PATCH /projects/:id`
- `DELETE /projects/:id`

### Колонки
- `POST /columns`
- `PATCH /columns/:id`
- `DELETE /columns/:id`

### Схема процесса
- `GET /projects/:id/transitions`
- `POST /projects/:id/transitions`
- `PATCH /projects/:id/transitions/:transitionId`
- `DELETE /projects/:id/transitions/:transitionId`
- `PATCH /projects/:id/columns/layout`

### Задачи
- `POST /tasks`
- `PATCH /tasks/:id`
- `DELETE /tasks/:id`
- `PATCH /tasks/move`

### Друзья
- `POST /friends/request`
- `POST /friends/accept/:requestId`
- `POST /friends/reject/:requestId`
- `GET /friends`
- `GET /friends/incoming`

### Пользователи
- `GET /users/search`

---

## База данных

### Основные сущности
- User
- Project
- ProjectMember
- Column
- Task
- TaskAssignee
- TaskDependency
- Subtask
- ColumnTransition
- FriendRequest
- Friendship
- RefreshToken

### Особенности БД
- Индексация полей
- Уникальные ограничения
- Связи One-to-Many
- Связи Many-to-Many
- Каскадное удаление
- Хранение refresh токенов

---

## Realtime взаимодействие

### Socket.IO события

#### Client → Server
- `join-project`
- `leave-project`

#### Server → Client
- `task-created`
- `task-updated`
- `task-deleted`
- `column-updated`

---

## Поток работы

1. Пользователь регистрируется
2. Создаёт проект
3. Добавляет колонки
4. Создаёт задачи
5. Приглашает участников
6. Команда работает в realtime режиме
7. Изменения синхронизируются через WebSocket

---

## Планируемые улучшения

### Аналитика
- Диаграмма Ганта
- Burndown chart
- Dashboard проекта
- Статистика задач

### AI и автоматизация
- Рекомендации исполнителей
- Прогноз сроков выполнения
- Анализ нагрузки команды

### UX/UI
- Тёмная тема
- Календарный вид
- Мобильная версия
- Настраиваемые dashboard

---

## Тестирование

Проверено:
- JWT авторизация
- Работа middleware
- CRUD операции
- Drag-and-drop
- Realtime обновления
- Работа Prisma
- Socket.IO соединения
- Обработка ошибок API
- Работа ролей и прав доступа