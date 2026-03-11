/**
 * Анимированный логотип Avangard
 *
 * Интерактивная надпись "AVANGARD" с посимвольной анимацией появления,
 * эффектом свечения при наведении и ripple-эффектом (круги на воде)
 * при клике на любую букву.
 *
 * @module components/animations/AnimatedLogo
 */

import { useState, useCallback, useRef } from "react";

/** Буквы логотипа для посимвольной анимации */
const LETTERS = "AVANGARD".split("");

/** Данные ripple-эффекта */
interface Ripple {
  id: number;
  x: number;
  y: number;
}

/**
 * Анимированный логотип с интерактивными эффектами.
 *
 * Поведение:
 * - При загрузке: каскадное появление букв снизу вверх с blur-эффектом
 * - При наведении на букву: подсветка розовым с увеличением и свечением
 * - При клике: ripple-эффект (расходящиеся круги) от точки клика
 */
export function AnimatedLogo() {
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);
  const rippleIdRef = useRef(0);

  /**
   * Запускает ripple-эффект от точки клика.
   * Создает расходящийся круг, который исчезает через 1 секунду.
   */
  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const id = ++rippleIdRef.current;

      setRipples((prev) => [...prev, { id, x, y }]);

      /** Удаляем ripple после завершения анимации */
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 1000);
    },
    []
  );

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className="relative flex items-center justify-center select-none cursor-pointer overflow-visible py-4"
    >
      {/* Ripple-эффекты (круги на воде) */}
      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="logo-ripple"
          style={{
            left: ripple.x,
            top: ripple.y,
          }}
        />
      ))}

      {/* Буквы логотипа */}
      <div className="flex items-baseline gap-[3px] relative z-10">
        {LETTERS.map((letter, i) => (
          <span
            key={i}
            className="logo-letter"
            style={{ animationDelay: `${i * 80}ms` }}
          >
            {letter}
          </span>
        ))}
      </div>
    </div>
  );
}
