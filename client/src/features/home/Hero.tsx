import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/features/auth/useAuth";
import { DemoBoard } from "@/features/board/components/DemoBoard";
import { ArrowRightIcon } from "@/shared/ui/Icons";
import "./Home.css";

const line = (color: string) => ({ "--line": color }) as CSSProperties;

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
        <DemoBoard />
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
