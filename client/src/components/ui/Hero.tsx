import type { CSSProperties, ReactNode } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ArrowRightIcon, CheckIcon, LockIcon, SubtasksIcon } from "./Icons";
import "../../css/Column.css";
import "../../css/TaskCard.css";
import "../../css/Flow.css";

const line = (color: string) => ({ "--line": color }) as CSSProperties;

interface DemoTask {
  title: string;
  meta?: ReactNode;
}

interface DemoStage {
  name: string;
  color: string;
  x: number;
  y: number;
  tasks: DemoTask[];
}

const stages: DemoStage[] = [
  {
    name: "Бэклог",
    color: "var(--line-1)",
    x: 410,
    y: 32,
    tasks: [{ title: "Отзывы пользователей" }, { title: "Экран настроек" }],
  },
  {
    name: "Дизайн",
    color: "var(--line-3)",
    x: 200,
    y: 256,
    tasks: [
      {
        title: "Макет профиля",
        meta: (
          <span className="task-pill">
            <SubtasksIcon /> 2/5
          </span>
        ),
      },
    ],
  },
  {
    name: "Разработка",
    color: "var(--line-2)",
    x: 620,
    y: 256,
    tasks: [
      {
        title: "Вход по почте",
        meta: (
          <span className="task-pill task-pill-blocked">
            <LockIcon /> Ждёт 1
          </span>
        ),
      },
    ],
  },
  {
    name: "Проверка",
    color: "var(--line-4)",
    x: 410,
    y: 452,
    tasks: [{ title: "Поиск по проектам" }, { title: "Уведомления" }],
  },
];

// фрагмент доски для главной: та же разметка, что у настоящих этапов
const BoardDemo = () => (
  <div
    className="demo"
    role="img"
    aria-label="Пример процесса: из бэклога задачи расходятся в дизайн и разработку, затем сходятся в проверке. С проверки задача может вернуться на доработку."
  >
    <div className="demo-board" aria-hidden>
      <svg className="demo-edges" width="1100" height="632">
        <defs>
          {[1, 3, 2, 4].map((n) => (
            <marker
              key={n}
              id={`demo-arrow-${n}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="11"
              markerHeight="11"
              markerUnits="userSpaceOnUse"
              orient="auto-start-reverse"
            >
              <path d="M0 0L10 5L0 10z" fill={`var(--line-${n})`} stroke="none" />
            </marker>
          ))}
        </defs>
        <path stroke="var(--line-1)" markerEnd="url(#demo-arrow-1)" d="M550 175C550 222 340 200 340 252" />
        <path stroke="var(--line-1)" markerEnd="url(#demo-arrow-1)" d="M550 175C550 222 760 200 760 252" />
        <path stroke="var(--line-3)" markerEnd="url(#demo-arrow-3)" d="M340 380C340 424 550 400 550 448" />
        <path stroke="var(--line-2)" markerEnd="url(#demo-arrow-2)" d="M760 380C760 424 550 400 550 448" />
        <path
          stroke="var(--line-4)"
          strokeDasharray="6 5"
          markerEnd="url(#demo-arrow-4)"
          d="M690 530H924Q952 530 952 502V310Q952 282 924 282H904"
        />
      </svg>
      {stages.map(({ name, color, x, y, tasks }) => (
        <div key={name} className="column panel" style={{ ...line(color), left: x, top: y }}>
          <div className="column-header">
            <span className="column-station" />
            <h3>{name}</h3>
            <span className="column-count">{tasks.length}</span>
          </div>
          <div className="tasks">
            {tasks.map((task) => (
              <div key={task.title} className="task-card">
                <span className="task-check">
                  <CheckIcon />
                </span>
                <div className="task-content">
                  <div className="task-title">{task.title}</div>
                  {task.meta && <div className="task-meta">{task.meta}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
      <span className="flow-edge-label demo-label" style={{ left: 952, top: 406 }}>
        на доработку
      </span>
    </div>
  </div>
);

const rules = [
  {
    title: "Ветвления и возвраты",
    text: "Проведите стрелку от этапа к этапу. Один этап может вести в несколько следующих, а с проверки задача возвращается на доработку.",
    color: "var(--line-1)",
    art: (
      <>
        <path d="M160 62C160 92 95 80 95 108M160 62C160 92 225 80 225 108" />
        <rect x="120" y="34" width="80" height="28" rx="8" />
        <rect x="55" y="108" width="80" height="28" rx="8" />
        <rect x="185" y="108" width="80" height="28" rx="8" />
      </>
    ),
  },
  {
    title: "Только по стрелкам",
    text: "Перекинуть задачу мимо процесса нельзя. При перетаскивании видно, какие этапы доступны, а сервер проверяет каждый переход.",
    color: "var(--line-4)",
    art: (
      <>
        <path d="M160 62C160 92 95 80 95 108" />
        <path className="is-muted" strokeDasharray="6 6" d="M160 62C160 92 225 80 225 108" />
        <rect x="120" y="34" width="80" height="28" rx="8" />
        <rect x="55" y="108" width="80" height="28" rx="8" />
        <rect className="is-muted" x="185" y="108" width="80" height="28" rx="8" />
        <path className="is-denied" d="M219 116L231 128M231 116L219 128" />
      </>
    ),
  },
  {
    title: "Кто кого ждёт",
    text: "Отдельная карта зависимостей показывает, какие задачи держат остальные. Самая длинная цепочка выделена: с неё и стоит начинать.",
    color: "var(--line-2)",
    art: (
      <>
        <path className="is-muted" d="M78 128C110 128 100 85 132 85" />
        <path d="M78 58C110 58 100 85 132 85M188 85H242" />
        <rect x="22" y="44" width="56" height="28" rx="8" />
        <rect className="is-muted" x="22" y="114" width="56" height="28" rx="8" />
        <rect x="132" y="71" width="56" height="28" rx="8" />
        <rect x="242" y="71" width="56" height="28" rx="8" />
      </>
    ),
  },
];

const extras = [
  ["Подзадачи", "Вложенность любой глубины, у каждой свой исполнитель"],
  ["Коллеги", "Находите людей по имени и зовите в проект"],
  ["Статистика", "Прогресс по этапам и участникам за две недели"],
  ["Синхронность", "Изменения сразу видны всем, кто открыл доску"],
];

export const Hero = () => {
  const { isAuth } = useAuth();
  const start = isAuth
    ? { to: "/projects", label: "К проектам" }
    : { to: "/register", label: "Создать аккаунт" };

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero-copy">
          <h1>Проложите путь от идеи до релиза</h1>
          <div>
            <p>
              Этапы проекта идут сверху вниз, стрелки показывают, куда задача может уйти дальше.
              Вся команда смотрит на одну схему.
            </p>
            <div className="hero-actions">
              <Link to={start.to} className="btn btn-primary btn-lg">
                {start.label} <ArrowRightIcon />
              </Link>
              {!isAuth && (
                <Link to="/login" className="btn btn-lg">
                  Войти
                </Link>
              )}
            </div>
          </div>
        </div>
        <BoardDemo />
      </section>

      <section className="rules">
        {rules.map((rule) => (
          <article key={rule.title}>
            <svg className="rule-art" style={line(rule.color)} viewBox="0 0 320 170" aria-hidden>
              {rule.art}
            </svg>
            <h2>{rule.title}</h2>
            <p>{rule.text}</p>
          </article>
        ))}
      </section>

      <section className="extras">
        <h2>Что ещё внутри</h2>
        <dl>
          {extras.map(([term, text]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="landing-sign">
        <h2>Нарисуйте свой процесс</h2>
        <Link to={start.to} className="btn btn-lg landing-sign-btn">
          {start.label} <ArrowRightIcon />
        </Link>
      </section>
    </div>
  );
};
