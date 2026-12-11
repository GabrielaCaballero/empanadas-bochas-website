// Christmas decorations shared by the home hero and the shop: falling snow
// and a string of twinkling lights. Pure markup + CSS (see globals.css), so
// they work in server and client components alike. Both sit on top of their
// parent, which needs `relative` and `overflow-hidden`.

// Fixed positions (not random) so the server and browser render the same
// thing. left = % across, size in px, delay/duration in seconds.
const SNOWFLAKES = [
  [4, 6, 0, 9], [11, 4, 3, 11], [18, 8, 1.5, 10], [26, 5, 5, 12],
  [33, 7, 0.5, 9.5], [41, 4, 2.5, 13], [48, 6, 4, 10.5], [56, 9, 1, 11.5],
  [63, 5, 3.5, 9], [70, 7, 0.2, 12.5], [77, 4, 2, 10], [84, 8, 4.5, 11],
  [91, 5, 1.2, 9.8], [97, 6, 3, 12], [8, 3, 6, 14], [37, 3, 7, 13.5],
  [59, 3, 6.5, 14.5], [88, 3, 5.5, 13],
] as const;

const LIGHT_COLORS = ["#e74c3c", "#f1c40f", "#2ecc71", "#eecba5", "#5dade2"];

export function Snow() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      {SNOWFLAKES.map(([left, size, delay, duration], i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${left}%`,
            width: size,
            height: size,
            animationDelay: `${delay}s`,
            animationDuration: `${duration}s`,
          }}
        />
      ))}
    </div>
  );
}

// A string of little bulbs across the top edge of the photo.
export function Lights() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 z-[6] flex justify-between px-2"
    >
      <svg className="absolute inset-x-0 top-0 h-4 w-full" preserveAspectRatio="none" viewBox="0 0 100 4">
        <path d="M0 0 Q 5 4 10 1 T 20 1 T 30 1 T 40 1 T 50 1 T 60 1 T 70 1 T 80 1 T 90 1 T 100 0" fill="none" stroke="#1d3b2a" strokeWidth="0.4" />
      </svg>
      {Array.from({ length: 16 }, (_, i) => (
        <span
          key={i}
          className="twinkle mt-1.5 h-2.5 w-2 rounded-full sm:h-3 sm:w-2.5"
          style={{
            backgroundColor: LIGHT_COLORS[i % LIGHT_COLORS.length],
            color: LIGHT_COLORS[i % LIGHT_COLORS.length],
            animationDelay: `${(i % 5) * 0.35}s`,
          }}
        />
      ))}
    </div>
  );
}
