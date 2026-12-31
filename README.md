<div align="center">

<img src="./client/public/logo.svg" width="72" alt="Логотип Nonsense" />

# NONSENSE

**Канбан, в котором процесс можно нарисовать**

Этапы идут сверху вниз, стрелки показывают, куда задача может уйти дальше,<br/>
а вся команда видит изменения в реальном времени.

![React](https://img.shields.io/badge/React_19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Express](https://img.shields.io/badge/Express_5-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socketdotio&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white)

[Возможности](#возможности) · [Скриншоты](#скриншоты) · [Технологии](#технологии) · [Запуск](#запуск) · [API](#api)

<img src="./screenshots/process.png" width="900" alt="Доска проекта: этапы соединены стрелками" />

</div>

## Возможности

| Что | Как работает |
|---|---|
| 🧭 **Доска-процесс** | Этапы на холсте с зумом и мини-картой, стрелки с ветвлениями, возвратами и подписями |
| 🚦 **Переходы по правилам** | Задачу можно перенести только по стрелке, каждый переход проверяет сервер |
| 🔗 **Зависимости** | Граф «кто кого ждёт» с защитой от циклов и подсветкой самой длинной цепочки |
| ⏰ **Сроки** | Дедлайн у задачи, просроченные выделяются красным |
| ✅ **Задачи** | Исполнители, описание и подзадачи любой вложенности |
| ⚡ **Realtime** | Изменения на доске сразу видны всем участникам |
| 👥 **Команда** | Поиск коллег, заявки, приглашения в проект, роли владельца и участника |
| 📊 **Статистика** | Прогресс по этапам и участникам, выполненные задачи за 14 дней |
| 🌗 **Две темы** | Светлая и тёмная, по умолчанию как в системе |
| 🎮 **Демо без регистрации** | Живую доску можно попробовать прямо на главной |

## Скриншоты

<table>
  <tr>
    <td width="50%"><img src="./screenshots/main.png" alt="Главная страница, светлая тема" /></td>
    <td width="50%"><img src="./screenshots/main2.png" alt="Главная страница, тёмная тема" /></td>
  </tr>
  <tr>
    <td align="center">Главная, светлая тема</td>
    <td align="center">Главная, тёмная тема</td>
  </tr>
  <tr>
    <td><img src="./screenshots/dependencies.png" alt="Карта зависимостей" /></td>
    <td><img src="./screenshots/task-modal.png" alt="Окно задачи" /></td>
  </tr>
  <tr>
    <td align="center">Карта зависимостей</td>
    <td align="center">Окно задачи</td>
  </tr>
  <tr>
    <td><img src="./screenshots/projects.png" alt="Список проектов" /></td>
    <td><img src="./screenshots/login.png" alt="Страница входа" /></td>
  </tr>
  <tr>
    <td align="center">Проекты</td>
    <td align="center">Вход</td>
  </tr>
</table>

## Технологии

**Клиент**

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![React Router](https://img.shields.io/badge/React_Router-CA4245?style=flat-square&logo=reactrouter&logoColor=white)
![React Flow](https://img.shields.io/badge/React_Flow-FF0072?style=flat-square)
![dnd kit](https://img.shields.io/badge/dnd_kit-17171A?style=flat-square)
![Axios](https://img.shields.io/badge/Axios-5A29E4?style=flat-square&logo=axios&logoColor=white)

**Сервер**

![Node.js](https://img.shields.io/badge/Node.js-5FA04E?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?style=flat-square&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=flat-square&logo=socketdotio&logoColor=white)
![JWT](https://img.shields.io/badge/JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)

**Инфраструктура**

![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![nginx](https://img.shields.io/badge/nginx-009639?style=flat-square&logo=nginx&logoColor=white)

## Запуск

### Через Docker

Нужен только [Docker](https://www.docker.com/).

```bash
git clone https://github.com/botezgleb/project-management.git
cd project-management
```

Создайте файл `server/.env`:

```env
ACCESS_SECRET_KEY=your_access_secret
REFRESH_SECRET_KEY=your_refresh_secret
```

Запустите проект и откройте http://localhost:8080:

```bash
docker compose up --build
```

Миграции применятся сами. Остановить проект можно командой `docker compose down`, данные при этом сохранятся.

<details>
<summary><b>Без Docker, для разработки</b></summary>

<br/>

Понадобятся Node.js и PostgreSQL.

**1. Файл `server/.env`**

```env
DATABASE_URL=postgresql://user:password@localhost:5432/project-management
ACCESS_SECRET_KEY=your_access_secret
REFRESH_SECRET_KEY=your_refresh_secret
CLIENT_URL=http://localhost:5173
SERVER_PORT=3000
```

**2. Сервер**

```bash
cd server
npm install
npx prisma migrate dev
npm run dev
```

**3. Клиент, в другом терминале**

```bash
cd client
npm install
npm run dev
```

Приложение откроется на http://localhost:5173.

</details>

## Как устроено

```mermaid
flowchart LR
  B[Браузер] --> N[nginx]
  N -->|"статика"| C[React]
  N -->|"/api"| S[Express]
  N <-->|"WebSocket"| S
  S --> P[Prisma] --> D[(PostgreSQL)]
```

```
client/src
├── app/         приложение, роутер, навигация
├── features/    модули: board, auth, projects, stats…
└── shared/      api, хуки, стили, общие компоненты

server/src
├── common/      prisma, middleware, обработка запросов
├── modules/     модули: task, column, transition, friends…
└── socket/      realtime
```

## API

Все адреса начинаются с `/api`. Кроме входа, регистрации и работы с токенами, запросы требуют авторизации.

<details>
<summary><b>Основные запросы</b></summary>

<br/>

| Метод | Адрес | Что делает |
|---|---|---|
| `POST` | `/auth/register` | регистрация |
| `POST` | `/auth/login` | вход |
| `POST` | `/auth/refresh` | обновить токен |
| `POST` | `/auth/logout` | выход |
| `GET` `POST` | `/projects` | список проектов, создать проект |
| `GET` `PATCH` `DELETE` | `/projects/:projectId` | проект |
| `GET` `POST` | `/projects/:projectId/members` | участники |
| `GET` | `/projects/:projectId/stats` | статистика |
| `GET` | `/projects/:projectId/columns` | этапы |
| `POST` | `/projects/:projectId/column` | создать этап |
| `PATCH` `DELETE` | `/projects/:projectId/column/:columnId` | изменить, удалить этап |
| `GET` `POST` | `/projects/:projectId/transitions` | стрелки между этапами |
| `PATCH` `DELETE` | `/projects/:projectId/transitions/:transitionId` | изменить, удалить стрелку |
| `POST` | `/projects/:projectId/column/:columnId` | создать задачу |
| `GET` `PATCH` | `/projects/:projectId/tasks/:taskId` | задача: статус, этап, исполнители, срок |
| `POST` | `/projects/:projectId/tasks/:taskId/subtasks` | добавить подзадачу |
| `POST` | `/projects/:projectId/tasks/:taskId/dependencies` | добавить зависимость |
| `GET` | `/friends` | коллеги |
| `POST` | `/friends/requests` | отправить заявку |
| `GET` `PATCH` | `/users/me` | свой профиль |
| `GET` | `/users/me/tasks` | мои задачи |

</details>

<details>
<summary><b>События Socket.IO</b></summary>

<br/>

| Кому | События |
|---|---|
| Серверу | `authenticate`, `join-project`, `leave-project` |
| Участникам проекта | `task-created`, `tasks-updated`, `task-deleted`, `tasks-reordered`, `subtasks-updated`, `column-created`, `column-updated`, `column-deleted`, `columns-reordered`, `columns-layout`, `transitions-changed`, `members-updated` |
| Одному пользователю | `task:assigned`, `subtask:assigned`, `tasks:assigned-bulk`, `column:responsible`, `project:added`, `project:removed`, `friends:changed` |

</details>

## Планы

- [ ] Диаграмма Ганта и календарь
- [ ] Прогноз сроков и анализ нагрузки команды
- [ ] Рекомендации исполнителей
